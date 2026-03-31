import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

// ---------------------------------------------------------------------------
// Validation schema for each mapping entry in PUT body
// ---------------------------------------------------------------------------
const MappingEntrySchema = z.object({
  variableName: z.string().min(1, 'variableName is required').max(255),
  airtableFieldId: z.string().min(1, 'airtableFieldId is required'),
  airtableFieldName: z.string().min(1, 'airtableFieldName is required'),
  fieldType: z.string().min(1, 'fieldType is required'),
  formatRule: z.record(z.string(), z.unknown()).nullable().optional(),
  defaultValue: z.string().nullable().optional(),
  isLineItem: z.boolean().optional().default(false),
  linkedTableId: z.string().nullable().optional(),
  sortOrder: z.number().int().min(0).optional().default(0),
})

const PutMappingsSchema = z.array(MappingEntrySchema)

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
// Helper: verify template ownership
// ---------------------------------------------------------------------------
async function verifyTemplateOwnership(
  supabase: Awaited<ReturnType<typeof createClient>>,
  templateId: string,
  companyId: string,
) {
  const { data, error } = await supabase
    .from('document_templates')
    .select('id, company_id')
    .eq('id', templateId)
    .eq('company_id', companyId)
    .single()

  if (error || !data) return false
  return true
}

// ---------------------------------------------------------------------------
// GET /api/templates/{id}/mappings
//
// Returns all field_mappings for the specified template, ordered by sort_order.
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

    const { id: templateId } = await params

    const owns = await verifyTemplateOwnership(supabase, templateId, auth.companyId)
    if (!owns) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 })
    }

    const { data: mappings, error } = await supabase
      .from('field_mappings')
      .select('*')
      .eq('template_id', templateId)
      .order('sort_order', { ascending: true })

    if (error) {
      throw new Error(error.message)
    }

    return NextResponse.json({ mappings: mappings ?? [] })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

// ---------------------------------------------------------------------------
// PUT /api/templates/{id}/mappings
//
// Replaces ALL field_mappings for the template (bulk save).
// Deletes existing mappings, then inserts the new set atomically.
//
// Body: Array of mapping objects (see MappingEntrySchema above).
// An empty array is valid — it clears all mappings.
// ---------------------------------------------------------------------------
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const supabase = await createClient()
    const auth = await getAuthContext(supabase)
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: templateId } = await params

    const owns = await verifyTemplateOwnership(supabase, templateId, auth.companyId)
    if (!owns) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 })
    }

    // Parse & validate body
    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    const parsed = PutMappingsSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 },
      )
    }

    const entries = parsed.data

    // Delete all existing mappings for this template
    const { error: deleteError } = await supabase
      .from('field_mappings')
      .delete()
      .eq('template_id', templateId)

    if (deleteError) {
      throw new Error(`Failed to clear existing mappings: ${deleteError.message}`)
    }

    // Insert new mappings (skip insert if array is empty)
    let mappings: unknown[] = []

    if (entries.length > 0) {
      const rows = entries.map((m, index) => ({
        template_id: templateId,
        variable_name: m.variableName,
        airtable_field_id: m.airtableFieldId,
        airtable_field_name: m.airtableFieldName,
        field_type: m.fieldType,
        format_rule: m.formatRule ?? null,
        default_value: m.defaultValue ?? null,
        is_line_item: m.isLineItem ?? false,
        linked_table_id: m.linkedTableId ?? null,
        sort_order: m.sortOrder ?? index,
      }))

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: inserted, error: insertError } = await (supabase.from('field_mappings') as any)
        .insert(rows)
        .select()

      if (insertError) {
        throw new Error(`Failed to insert mappings: ${insertError.message}`)
      }

      mappings = inserted ?? []
    }

    return NextResponse.json({ mappings, count: mappings.length })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
