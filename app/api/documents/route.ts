import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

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
// GET /api/documents
//   ?templateId={uuid}    — optional: filter by template
//   &limit={number}       — default 50, max 200
//   &offset={number}      — default 0
//
// Returns a paginated list of generated_documents for the user's company,
// joined with the parent template's name for display purposes.
// ---------------------------------------------------------------------------
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const auth = await getAuthContext(supabase)
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = request.nextUrl
    const templateId = searchParams.get('templateId') ?? undefined

    const rawLimit = parseInt(searchParams.get('limit') ?? '50', 10)
    const rawOffset = parseInt(searchParams.get('offset') ?? '0', 10)

    const limit = isNaN(rawLimit) || rawLimit < 1 ? 50 : Math.min(rawLimit, 200)
    const offset = isNaN(rawOffset) || rawOffset < 0 ? 0 : rawOffset

    // Build query — join document_templates for the template name
    let query = supabase
      .from('generated_documents')
      .select(
        `id,
         company_id,
         job_id,
         template_id,
         airtable_record_id,
         airtable_record_name,
         file_name,
         storage_path,
         storage_url,
         public_url,
         file_size_bytes,
         page_count,
         written_back_to_airtable,
         writeback_at,
         created_by,
         created_at,
         document_templates ( id, name )`,
        { count: 'exact' },
      )
      .eq('company_id', auth.companyId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (templateId) {
      query = query.eq('template_id', templateId)
    }

    const { data, error, count } = await query

    if (error) {
      throw new Error(error.message)
    }

    return NextResponse.json({
      documents: data ?? [],
      total: count ?? 0,
      limit,
      offset,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
