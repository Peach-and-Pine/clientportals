import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { listBases } from '@/lib/airtable/client'

// ---------------------------------------------------------------------------
// Validation schema for PATCH
// ---------------------------------------------------------------------------
const UpdateConnectionSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  accessToken: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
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
// GET /api/connections/{id}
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

    const { data, error } = await supabase
      .from('airtable_connections')
      .select(
        'id, company_id, name, workspace_id, workspace_name, is_active, last_synced_at, created_by, created_at, updated_at',
      )
      .eq('id', id)
      .eq('company_id', auth.companyId)
      .single()

    if (error || !data) {
      return NextResponse.json({ error: 'Connection not found' }, { status: 404 })
    }

    return NextResponse.json({ connection: data })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// ---------------------------------------------------------------------------
// PATCH /api/connections/{id}
// ---------------------------------------------------------------------------
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const supabase = await createClient()
    const auth = await getAuthContext(supabase)
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    // Confirm the connection belongs to the user's company
    const { data: existing, error: findError } = await supabase
      .from('airtable_connections')
      .select('id, company_id')
      .eq('id', id)
      .eq('company_id', auth.companyId)
      .single()

    if (findError || !existing) {
      return NextResponse.json({ error: 'Connection not found' }, { status: 404 })
    }

    // Parse & validate body
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    const parsed = UpdateConnectionSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 },
      )
    }

    const { name, accessToken, isActive } = parsed.data

    // If a new token is supplied, validate it against Airtable before saving
    if (accessToken) {
      try {
        await listBases(accessToken)
      } catch {
        return NextResponse.json(
          { error: 'Invalid Airtable access token — could not connect to Airtable API.' },
          { status: 400 },
        )
      }
    }

    // Build update payload
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (name !== undefined) updates.name = name
    if (accessToken !== undefined) updates.access_token = accessToken
    if (isActive !== undefined) updates.is_active = isActive

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: updated, error: updateError } = await (supabase.from('airtable_connections') as any)
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (updateError || !updated) {
      throw new Error(updateError?.message ?? 'Failed to update connection')
    }

    return NextResponse.json({ connection: sanitizeConnection(updated) })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// ---------------------------------------------------------------------------
// DELETE /api/connections/{id}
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

    // Confirm ownership before deleting
    const { data: existing, error: findError } = await supabase
      .from('airtable_connections')
      .select('id, company_id')
      .eq('id', id)
      .eq('company_id', auth.companyId)
      .single()

    if (findError || !existing) {
      return NextResponse.json({ error: 'Connection not found' }, { status: 404 })
    }

    const { error: deleteError } = await supabase
      .from('airtable_connections')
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
