import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { listBases } from '@/lib/airtable/client'

// ---------------------------------------------------------------------------
// Validation schema
// ---------------------------------------------------------------------------
const CreateConnectionSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  accessToken: z.string().min(1, 'Access token is required'),
})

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
// Strip access_token before returning to client
// ---------------------------------------------------------------------------
function sanitizeConnection(conn: Record<string, unknown>) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { access_token, ...safe } = conn
  return safe
}

// ---------------------------------------------------------------------------
// GET /api/connections
// List all connections for the current user's company (tokens omitted).
// ---------------------------------------------------------------------------
export async function GET(_request: NextRequest) {
  try {
    const supabase = await createClient()
    const auth = await getAuthContext(supabase)
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data, error } = await supabase
      .from('airtable_connections')
      .select(
        'id, company_id, name, workspace_id, workspace_name, is_active, last_synced_at, created_by, created_at, updated_at',
      )
      .eq('company_id', auth.companyId)
      .order('created_at', { ascending: false })

    if (error) {
      throw new Error(error.message)
    }

    return NextResponse.json({ connections: data ?? [] })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// ---------------------------------------------------------------------------
// POST /api/connections
// Create a new Airtable connection after validating the token.
// ---------------------------------------------------------------------------
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const auth = await getAuthContext(supabase)
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Parse & validate body
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    const parsed = CreateConnectionSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 },
      )
    }

    const { name, accessToken } = parsed.data

    // Test the token — listBases will throw if it's invalid
    let workspaceInfo: { id?: string; name?: string } = {}
    try {
      const basesResult = await listBases(accessToken)
      // Airtable tokens are scoped to a workspace; we can derive workspace details
      // from the response if the API exposes them, otherwise leave blank.
      // AirtableBase[] doesn't have workspace fields — workspace info
      // would require a separate /meta/workspaces API call (not needed for MVP)
      void basesResult
    } catch {
      return NextResponse.json(
        { error: 'Invalid Airtable access token — could not connect to Airtable API.' },
        { status: 400 },
      )
    }

    // Insert connection row
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: newConn, error: insertError } = await (supabase.from('airtable_connections') as any)
      .insert({
        company_id: auth.companyId,
        name,
        access_token: accessToken,
        workspace_id: workspaceInfo.id ?? null,
        workspace_name: workspaceInfo.name ?? null,
        is_active: true,
        created_by: auth.userId,
      })
      .select()
      .single()

    if (insertError || !newConn) {
      throw new Error(insertError?.message ?? 'Failed to create connection')
    }

    return NextResponse.json({ connection: sanitizeConnection(newConn) }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
