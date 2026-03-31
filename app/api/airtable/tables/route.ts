import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getBaseSchema } from '@/lib/airtable/client'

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
// GET /api/airtable/tables?connectionId={id}&baseId={airtableBaseId}
//
// Fetches the full schema (tables, fields, views) for the given Airtable base,
// upserts the results into airtable_tables, and returns the tables array.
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

    // Verify connection ownership — also fetch access_token for Airtable call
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

    // Resolve the internal airtable_bases row for this Airtable base ID.
    // If the base hasn't been synced yet we return a helpful error.
    const { data: baseRowData, error: baseError } = await supabase
      .from('airtable_bases')
      .select('id')
      .eq('connection_id', connectionId)
      .eq('airtable_base_id', airtableBaseId)
      .single()

    const baseRow = baseRowData as { id: string } | null
    if (baseError || !baseRow) {
      return NextResponse.json(
        {
          error:
            'Base not found in local cache. Sync bases first via GET /api/airtable/bases.',
        },
        { status: 404 },
      )
    }

    // Fetch the schema from Airtable.
    // getBaseSchema returns AirtableTable[] directly.
    const tables = await getBaseSchema(connection.access_token, airtableBaseId)

    // Upsert all tables (with their full fields/views) into airtable_tables
    if (tables.length > 0) {
      const rows = tables.map((t) => ({
        base_id: baseRow.id,
        airtable_table_id: t.id,
        name: t.name,
        primary_field_id: t.primaryFieldId,
        fields: t.fields,   // stored as jsonb
        views: t.views,     // stored as jsonb
        cached_at: new Date().toISOString(),
      }))

      const { error: upsertError } = await supabase
        .from('airtable_tables')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .upsert(rows as any, { onConflict: 'base_id,airtable_table_id' })

      if (upsertError) {
        throw new Error(`Failed to upsert tables: ${upsertError.message}`)
      }
    }

    return NextResponse.json({ tables })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
