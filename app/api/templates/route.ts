import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

// ---------------------------------------------------------------------------
// Validation schema for POST
// ---------------------------------------------------------------------------
const CreateTemplateSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  description: z.string().max(1000).optional().nullable(),
  connectionId: z.string().uuid().optional().nullable(),
  // Accept both naming conventions (airtableBaseId or baseId) for flexibility
  airtableBaseId: z.string().optional().nullable(),
  baseId: z.string().optional().nullable(),
  airtableTableId: z.string().optional().nullable(),
  tableId: z.string().optional().nullable(),
  airtableViewId: z.string().optional().nullable(),
  // starterTemplateId: pre-populate HTML/CSS from a bundled starter
  starterTemplateId: z.string().optional().nullable(),
  htmlContent: z.string().optional().nullable(),
  cssContent: z.string().optional().nullable(),
  paperSize: z.enum(['A4', 'Letter', 'Legal', 'A3']).optional().default('Letter'),
  orientation: z.enum(['portrait', 'landscape']).optional().default('portrait'),
  marginTop: z.number().min(0).optional().default(20),
  marginRight: z.number().min(0).optional().default(20),
  marginBottom: z.number().min(0).optional().default(25),
  marginLeft: z.number().min(0).optional().default(20),
  headerHtml: z.string().optional().nullable(),
  footerHtml: z.string().optional().nullable(),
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
// GET /api/templates
// List all templates for the user's company.
// ---------------------------------------------------------------------------
export async function GET(_request: NextRequest) {
  try {
    const supabase = await createClient()
    const auth = await getAuthContext(supabase)
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data, error } = await supabase
      .from('document_templates')
      .select(
        `id, company_id, connection_id, airtable_base_id, airtable_table_id, airtable_view_id,
         name, description, template_type, paper_size, orientation,
         margin_top, margin_right, margin_bottom, margin_left,
         writeback_enabled, is_active, created_by, created_at, updated_at`,
      )
      .eq('company_id', auth.companyId)
      .order('created_at', { ascending: false })

    if (error) {
      throw new Error(error.message)
    }

    return NextResponse.json({ templates: data ?? [] })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// ---------------------------------------------------------------------------
// POST /api/templates
// Create a new document template.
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

    const parsed = CreateTemplateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 },
      )
    }

    const d = parsed.data

    // Resolve aliases: baseId → airtableBaseId, tableId → airtableTableId
    const resolvedBaseId = d.airtableBaseId ?? d.baseId ?? null
    const resolvedTableId = d.airtableTableId ?? d.tableId ?? null

    // If a connectionId is provided, verify it belongs to the company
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

    // Pre-populate HTML/CSS from starter templates if requested
    let htmlContent = d.htmlContent ?? ''
    let cssContent = d.cssContent ?? ''
    if (d.starterTemplateId && d.starterTemplateId !== 'blank') {
      const { starterTemplates } = await import('@/lib/pdf/templates/index')
      const starter = starterTemplates.find((t) => t.id === `starter-${d.starterTemplateId}`)
      if (starter) {
        htmlContent = starter.htmlContent
        cssContent = starter.cssContent
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: newTemplate, error: insertError } = await (supabase.from('document_templates') as any)
      .insert({
        company_id: auth.companyId,
        connection_id: d.connectionId ?? null,
        airtable_base_id: resolvedBaseId,
        airtable_table_id: resolvedTableId,
        airtable_view_id: d.airtableViewId ?? null,
        name: d.name,
        description: d.description ?? null,
        html_content: htmlContent,
        css_content: cssContent,
        paper_size: d.paperSize,
        orientation: d.orientation,
        margin_top: d.marginTop,
        margin_right: d.marginRight,
        margin_bottom: d.marginBottom,
        margin_left: d.marginLeft,
        header_html: d.headerHtml ?? null,
        footer_html: d.footerHtml ?? null,
        is_active: true,
        created_by: auth.userId,
      })
      .select()
      .single()

    if (insertError || !newTemplate) {
      throw new Error(insertError?.message ?? 'Failed to create template')
    }

    return NextResponse.json({ template: newTemplate }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
