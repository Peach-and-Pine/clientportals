import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

// ---------------------------------------------------------------------------
// Validation schema for PATCH
// ---------------------------------------------------------------------------
const UpdateTemplateSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(1000).nullable().optional(),
  connectionId: z.string().uuid().nullable().optional(),
  airtableBaseId: z.string().nullable().optional(),
  airtableTableId: z.string().nullable().optional(),
  airtableViewId: z.string().nullable().optional(),
  htmlContent: z.string().nullable().optional(),
  cssContent: z.string().nullable().optional(),
  paperSize: z.enum(['A4', 'Letter', 'Legal', 'A3']).optional(),
  orientation: z.enum(['portrait', 'landscape']).optional(),
  marginTop: z.number().min(0).optional(),
  marginRight: z.number().min(0).optional(),
  marginBottom: z.number().min(0).optional(),
  marginLeft: z.number().min(0).optional(),
  headerHtml: z.string().nullable().optional(),
  footerHtml: z.string().nullable().optional(),
  writebackEnabled: z.boolean().optional(),
  writebackUrlFieldId: z.string().nullable().optional(),
  writebackStatusFieldId: z.string().nullable().optional(),
  writebackTsFieldId: z.string().nullable().optional(),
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
// GET /api/templates/{id}
//
// Returns the full template row plus its field_mappings (ordered by sort_order).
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

    const { data: template, error: tplError } = await supabase
      .from('document_templates')
      .select('*')
      .eq('id', id)
      .eq('company_id', auth.companyId)
      .single()

    if (tplError || !template) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 })
    }

    // Fetch associated field mappings ordered by sort_order
    const { data: mappings, error: mapError } = await supabase
      .from('field_mappings')
      .select('*')
      .eq('template_id', id)
      .order('sort_order', { ascending: true })

    if (mapError) {
      throw new Error(mapError.message)
    }

    return NextResponse.json({ template, mappings: mappings ?? [] })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// ---------------------------------------------------------------------------
// PATCH /api/templates/{id}
//
// Partially update a template. Only provided fields are changed.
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

    // Confirm ownership
    const { data: existing, error: findError } = await supabase
      .from('document_templates')
      .select('id, company_id')
      .eq('id', id)
      .eq('company_id', auth.companyId)
      .single()

    if (findError || !existing) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 })
    }

    // Parse & validate body
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    const parsed = UpdateTemplateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 },
      )
    }

    const d = parsed.data

    // If a connectionId is provided, verify it belongs to the same company
    if (d.connectionId) {
      const { data: conn, error: connErr } = await supabase
        .from('airtable_connections')
        .select('id')
        .eq('id', d.connectionId)
        .eq('company_id', auth.companyId)
        .single()

      if (connErr || !conn) {
        return NextResponse.json({ error: 'Connection not found' }, { status: 404 })
      }
    }

    // Build update payload from only the provided fields
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() }

    if (d.name !== undefined) updates.name = d.name
    if (d.description !== undefined) updates.description = d.description
    if (d.connectionId !== undefined) updates.connection_id = d.connectionId
    if (d.airtableBaseId !== undefined) updates.airtable_base_id = d.airtableBaseId
    if (d.airtableTableId !== undefined) updates.airtable_table_id = d.airtableTableId
    if (d.airtableViewId !== undefined) updates.airtable_view_id = d.airtableViewId
    if (d.htmlContent !== undefined) updates.html_content = d.htmlContent
    if (d.cssContent !== undefined) updates.css_content = d.cssContent
    if (d.paperSize !== undefined) updates.paper_size = d.paperSize
    if (d.orientation !== undefined) updates.orientation = d.orientation
    if (d.marginTop !== undefined) updates.margin_top = d.marginTop
    if (d.marginRight !== undefined) updates.margin_right = d.marginRight
    if (d.marginBottom !== undefined) updates.margin_bottom = d.marginBottom
    if (d.marginLeft !== undefined) updates.margin_left = d.marginLeft
    if (d.headerHtml !== undefined) updates.header_html = d.headerHtml
    if (d.footerHtml !== undefined) updates.footer_html = d.footerHtml
    if (d.writebackEnabled !== undefined) updates.writeback_enabled = d.writebackEnabled
    if (d.writebackUrlFieldId !== undefined) updates.writeback_url_field_id = d.writebackUrlFieldId
    if (d.writebackStatusFieldId !== undefined) updates.writeback_status_field_id = d.writebackStatusFieldId
    if (d.writebackTsFieldId !== undefined) updates.writeback_ts_field_id = d.writebackTsFieldId
    if (d.isActive !== undefined) updates.is_active = d.isActive

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: updated, error: updateError } = await (supabase.from('document_templates') as any)
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (updateError || !updated) {
      throw new Error(updateError?.message ?? 'Failed to update template')
    }

    return NextResponse.json({ template: updated })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// ---------------------------------------------------------------------------
// DELETE /api/templates/{id}
//
// Deletes the template and all associated field_mappings (cascade expected at
// DB level, but we also delete explicitly for safety).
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
      .from('document_templates')
      .select('id, company_id')
      .eq('id', id)
      .eq('company_id', auth.companyId)
      .single()

    if (findError || !existing) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 })
    }

    // Delete field_mappings first (in case FK cascade is not set up)
    await supabase.from('field_mappings').delete().eq('template_id', id)

    const { error: deleteError } = await supabase
      .from('document_templates')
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
