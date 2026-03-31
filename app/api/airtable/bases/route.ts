import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { listBases } from '@/lib/airtable/client'

// ---------------------------------------------------------------------------
// Helper: resolve the authenticated user's company_id
// ---------------------------------------------------------------------------
async function getAuthContext(supabase: Awaited<ReturnType<typeof createClient>>) {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) return null

  const { data } = await supabase
    .from('profiles')
    .select('company_id')
    .eq('id', user.id)
    .single()

  const profile = data as { company_id: string } | null
  if (!profile) return null
  return { userId: user.id, companyId: profile.company_id }
}

// ---------------------------------------------------------------------------
// Helper: load & ownership-check a connection row
// ---------------------------------------------------------------------------
async function getConnection(
  supabase: Awaited<ReturnType<typeof createClient>>,
  connectionId: string,
  companyId: string,
) {
  const { data, error } = await supabase
    .from('airtable_connections')
    .select('id, access_token, company_id, is_active')
    .eq('id', connectionId)
    .eq('company_id', companyId)
    .single()

  if (error || !data) return null
  return data as { id: string; access_token: string; company_id: string; is_active: boolean }
}

// ---------------------------------------------------------------------------
// Helper: fetch bases from Airtable and upsert into airtable_bases
// ---------------------------------------------------------------------------
async function syncBases(
  supabase: Awaited<ReturnType<typeof createClient>>,
  connectionId: string,
  accessToken: string,
) {
  // listBases returns AirtableBase[] directly
  const bases = await listBases(accessToken)

  if (bases.length > 0) {
    const rows = bases.map((b) => ({
      connection_id: connectionId,
      airtable_base_id: b.id,
      name: b.name,
      permission_level: b.permissionLevel,
      cached_at: new Date().toISOString(),
    }))

    const { error: upsertError } = await supabase
      .from('airtable_bases')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .upsert(rows as any, { onConflict: 'connection_id,airtable_base_id' })

    if (upsertError) {
      throw new Error(`Failed to upsert bases: ${upsertError.message}`)
    }
  }

  // Update last_synced_at on the connection
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (supabase.from('airtable_connections') as any)
    .update({ last_synced_at: new Date().toISOString() })
    .eq('id', connectionId)

  return bases
}

// ---------------------------------------------------------------------------
// GET /api/airtable/bases?connectionId={id}
//
// Returns cached bases from airtable_bases. If no cache exists yet, fetches
// live from Airtable, upserts, and returns the result.
// ---------------------------------------------------------------------------
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const auth = await getAuthContext(supabase)
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const connectionId = request.nextUrl.searchParams.get('connectionId')
    if (!connectionId) {
      return NextResponse.json(
        { error: 'connectionId query parameter is required' },
        { status: 400 },
      )
    }

    const connection = await getConnection(supabase, connectionId, auth.companyId)
    if (!connection) {
      return NextResponse.json({ error: 'Connection not found' }, { status: 404 })
    }

    // Return cached bases if available
    const { data: cached, error: cacheError } = await supabase
      .from('airtable_bases')
      .select('*')
      .eq('connection_id', connectionId)
      .order('name')

    if (cacheError) {
      throw new Error(cacheError.message)
    }

    if (cached && cached.length > 0) {
      return NextResponse.json({ bases: cached, fromCache: true })
    }

    // Nothing cached — fetch fresh and store
    const bases = await syncBases(supabase, connectionId, connection.access_token)
    return NextResponse.json({ bases, fromCache: false })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// ---------------------------------------------------------------------------
// POST /api/airtable/bases
//
// Force re-sync: always fetches fresh bases from Airtable regardless of cache.
// This also serves as the /api/airtable/bases/sync endpoint for callers that
// POST to this route.
//
// Body: { connectionId: string }   OR   query param ?connectionId={id}
// ---------------------------------------------------------------------------
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const auth = await getAuthContext(supabase)
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    let connectionId: string | null = null
    try {
      const body = await request.json()
      connectionId = (body?.connectionId as string) ?? null
    } catch {
      // Body missing or not JSON — fall back to query param
      connectionId = request.nextUrl.searchParams.get('connectionId')
    }

    if (!connectionId) {
      return NextResponse.json(
        { error: 'connectionId is required in request body or query string' },
        { status: 400 },
      )
    }

    const connection = await getConnection(supabase, connectionId, auth.companyId)
    if (!connection) {
      return NextResponse.json({ error: 'Connection not found' }, { status: 404 })
    }

    const bases = await syncBases(supabase, connectionId, connection.access_token)
    return NextResponse.json({ bases, synced: true, fromCache: false })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
