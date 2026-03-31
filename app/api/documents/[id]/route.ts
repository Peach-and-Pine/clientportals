import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// How many seconds before expiry we consider a signed URL "stale" and refresh it.
// Signed URLs are created with a 7-day TTL; we refresh if < 1 day remains.
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24 * 7 // 7 days
const SIGNED_URL_REFRESH_THRESHOLD_SECONDS = 60 * 60 * 24 // 1 day

// ---------------------------------------------------------------------------
// Helper: resolve the authenticated user's company_id
// ---------------------------------------------------------------------------
async function getAuthContext(supabase: Awaited<ReturnType<typeof createClient>>) {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) return null

  const { data: profileData } = await supabase
    .from('profiles')
    .select('company_id')
    .eq('id', user.id)
    .single()

  const profile = profileData as { company_id: string } | null
  if (!profile) return null
  return { userId: user.id, companyId: profile.company_id }
}

// ---------------------------------------------------------------------------
// Helper: parse the expiry timestamp out of a Supabase Storage signed URL.
// Supabase signed URLs embed a JWT token with an `exp` claim in the query
// string (?token=...). We decode it (no signature check needed here — we
// just need the expiry for a refresh heuristic).
// ---------------------------------------------------------------------------
function getSignedUrlExpirySeconds(signedUrl: string): number | null {
  try {
    const url = new URL(signedUrl)
    const token = url.searchParams.get('token')
    if (!token) return null

    // JWT payload is the second base64url segment
    const parts = token.split('.')
    if (parts.length < 2) return null

    const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf-8')
    const payload = JSON.parse(payloadJson) as { exp?: number }
    return typeof payload.exp === 'number' ? payload.exp : null
  } catch {
    return null
  }
}

// ---------------------------------------------------------------------------
// Helper: determine whether the signed URL needs to be refreshed.
// Returns true if the URL will expire within SIGNED_URL_REFRESH_THRESHOLD.
// ---------------------------------------------------------------------------
function needsRefresh(signedUrl: string | null): boolean {
  if (!signedUrl) return true

  // Heuristic: if the URL was created more than (TTL - threshold) seconds ago
  // based on the document's created_at, refresh it. We also try to parse the
  // JWT expiry for accuracy.
  const expSeconds = getSignedUrlExpirySeconds(signedUrl)
  if (expSeconds !== null) {
    const nowSeconds = Math.floor(Date.now() / 1000)
    return expSeconds - nowSeconds < SIGNED_URL_REFRESH_THRESHOLD_SECONDS
  }

  // Cannot parse expiry — conservatively say it does not need refresh
  return false
}

// ---------------------------------------------------------------------------
// GET /api/documents/{id}
//
// Returns a single generated_documents row. If the signed URL is close to
// expiry (< 1 day remaining of the 7-day window), a fresh URL is generated
// and the row is updated before returning.
// ---------------------------------------------------------------------------
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const supabase = await createClient()
    const auth = await getAuthContext(supabase)
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    type DocRow = {
      id: string
      company_id: string
      storage_path: string
      public_url: string | null
      storage_url: string | null
      document_templates: { id: string; name: string } | null
      [key: string]: unknown
    }

    const { data: docData, error: docError } = await supabase
      .from('generated_documents')
      .select(
        `*,
         document_templates ( id, name )`,
      )
      .eq('id', id)
      .eq('company_id', auth.companyId)
      .single()

    const doc = docData as unknown as DocRow | null
    if (docError || !doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 })
    }

    // Refresh signed URL if needed
    if (needsRefresh(doc.public_url)) {
      const { data: freshUrlData, error: urlError } = await supabase.storage
        .from('documents')
        .createSignedUrl(doc.storage_path, SIGNED_URL_TTL_SECONDS)

      if (!urlError && freshUrlData?.signedUrl) {
        const freshUrl = freshUrlData.signedUrl

        // Update the DB row with the new URL (best-effort — don't fail on error)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabase.from('generated_documents') as any)
          .update({ public_url: freshUrl, storage_url: freshUrl })
          .eq('id', id)

        // Return the updated doc with the fresh URL
        return NextResponse.json({
          document: {
            ...doc,
            public_url: freshUrl,
            storage_url: freshUrl,
          },
        })
      }
      // If refresh fails, return the existing URL — caller can still try
    }

    return NextResponse.json({ document: doc })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// ---------------------------------------------------------------------------
// DELETE /api/documents/{id}
//
// Deletes the generated_documents row AND the underlying file from Supabase
// Storage. The associated generation_jobs row is left intact for audit trail.
// ---------------------------------------------------------------------------
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const supabase = await createClient()
    const auth = await getAuthContext(supabase)
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    // Fetch the document to get storage_path and verify ownership
    const { data: deleteDocData, error: docError } = await supabase
      .from('generated_documents')
      .select('id, company_id, storage_path')
      .eq('id', id)
      .eq('company_id', auth.companyId)
      .single()

    const doc = deleteDocData as { id: string; company_id: string; storage_path: string } | null
    if (docError || !doc) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 })
    }

    // Delete the storage file (best-effort — don't fail the whole request if
    // the file is already gone)
    if (doc.storage_path) {
      const { error: storageError } = await supabase.storage
        .from('documents')
        .remove([doc.storage_path])

      if (storageError) {
        console.warn(
          `[documents/delete] Storage removal failed for ${doc.storage_path}:`,
          storageError.message,
        )
      }
    }

    // Delete the DB row
    const { error: deleteError } = await supabase
      .from('generated_documents')
      .delete()
      .eq('id', id)

    if (deleteError) {
      throw new Error(deleteError.message)
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
