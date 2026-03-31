import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { listRecords, getRecord } from '@/lib/airtable/client'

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
// GET /api/airtable/records
//   ?connectionId={id}          — required
//   &baseId={airtableBaseId}    — required
//   &tableId={airtableTableId}  — required
//   &viewId={viewId}            — optional: filter by view
//   &recordId={recordId}        — optional: fetch single record
//
// Records are NOT cached in the database — always fetched live from Airtable.
// When recordId is omitted, up to 100 records are returned.
// ---------------------------------------------------------------------------
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const auth = await getAuthContext(supabase)
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = request.nextUrl
    const connectionId = searchParams.get('connectionId')
    const airtableBaseId = searchParams.get('baseId')
    const airtableTableId = searchParams.get('tableId')
    const viewId = searchParams.get('viewId') ?? undefined
    const recordId = searchParams.get('recordId') ?? undefined

    if (!connectionId) {
      return NextResponse.json(
        { error: 'connectionId query parameter is required' },
        { status: 400 },
      )
    }
    if (!airtableBaseId) {
      return NextResponse.json(
        { error: 'baseId query parameter is required' },
        { status: 400 },
      )
    }
    if (!airtableTableId) {
      return NextResponse.json(
        { error: 'tableId query parameter is required' },
        { status: 400 },
      )
    }

    // Verify connection ownership and fetch access_token
    const { data: connData, error: connError } = await supabase
      .from('airtable_connections')
      .select('id, access_token, company_id')
      .eq('id', connectionId)
      .eq('company_id', auth.companyId)
      .single()

    const connection = connData as { id: string; access_token: string; company_id: string } | null
    if (connError || !connection) {
      return NextResponse.json({ error: 'Connection not found' }, { status: 404 })
    }

    // Single record fetch
    if (recordId) {
      const record = await getRecord(
        connection.access_token,
        airtableBaseId,
        airtableTableId,
        recordId,
      )
      return NextResponse.json({ record })
    }

    // List up to 100 records (optionally filtered by view)
    const records = await listRecords(
      connection.access_token,
      airtableBaseId,
      airtableTableId,
      {
        maxRecords: 100,
        viewId,
      },
    )

    return NextResponse.json({ records })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
