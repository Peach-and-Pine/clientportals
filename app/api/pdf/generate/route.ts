/**
 * POST /api/pdf/generate
 *
 * Synchronous PDF generation for MVP.
 *
 * TODO (production): Move heavy work to a background job queue (e.g. Inngest,
 * BullMQ, or Supabase Edge Functions) so this route returns quickly and the
 * client polls /api/jobs/{id} for status. Add per-company rate limiting
 * (e.g. 10 concurrent PDF generations) to avoid Puppeteer resource exhaustion.
 */

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { getRecord, updateRecord } from '@/lib/airtable/client'
import { formatFieldValue } from '@/lib/airtable/client'
import { renderTemplate } from '@/lib/pdf/renderer'
import { generatePdf } from '@/lib/pdf/engine'
import type { TemplateRenderContext, PdfGenerationOptions } from '@/lib/types/pdf'
import type { AirtableFieldValue } from '@/lib/types/airtable'
import type { DocumentTemplate as DocumentTemplateRow, FieldMapping as FieldMappingRow } from '@/lib/types/database'

// ---------------------------------------------------------------------------
// Validation schema
// ---------------------------------------------------------------------------
const GenerateSchema = z.object({
  templateId: z.string().uuid('templateId must be a valid UUID'),
  recordId: z.string().min(1, 'recordId is required'),
  recordName: z.string().optional(),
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
// Helper: create a generation_jobs row
// ---------------------------------------------------------------------------
async function createJobRow(
  supabase: Awaited<ReturnType<typeof createClient>>,
  params: {
    companyId: string
    templateId: string
    status: 'pending' | 'processing' | 'completed' | 'failed'
    recordId: string
    recordName: string
    recordSnapshot: Record<string, unknown>
    errorMessage?: string
    userId: string
  },
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase.from('generation_jobs') as any)
    .insert({
      company_id: params.companyId,
      template_id: params.templateId,
      status: params.status,
      airtable_record_id: params.recordId,
      airtable_record_name: params.recordName,
      record_snapshot: params.recordSnapshot,
      error_message: params.errorMessage ?? null,
      retry_count: 0,
      max_retries: 3,
      started_at: new Date().toISOString(),
      completed_at:
        params.status === 'completed' || params.status === 'failed'
          ? new Date().toISOString()
          : null,
      created_by: params.userId,
    })
    .select('id')
    .single()

  if (error) throw new Error(`Failed to create job row: ${error.message}`)
  return (data as { id: string }).id
}

// ---------------------------------------------------------------------------
// POST /api/pdf/generate
// ---------------------------------------------------------------------------
export async function POST(request: NextRequest) {
  const supabase = await createClient()

  // 1. Auth check
  const auth = await getAuthContext(supabase)
  if (!auth) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // 2. Parse & validate body
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const parsed = GenerateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 },
    )
  }

  const { templateId, recordId, recordName: providedRecordName } = parsed.data

  // We'll fill these once we have the data, used in the error handler below
  let resolvedRecordName = providedRecordName ?? recordId
  let recordSnapshot: Record<string, unknown> = {}

  try {
    // 3. Load template + verify company ownership
    const { data: tplData, error: tplError } = await supabase
      .from('document_templates')
      .select('*')
      .eq('id', templateId)
      .eq('company_id', auth.companyId)
      .single()

    const template = tplData as unknown as DocumentTemplateRow | null
    if (tplError || !template) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 })
    }

    if (!template.html_content) {
      return NextResponse.json(
        { error: 'Template has no HTML content configured' },
        { status: 400 },
      )
    }

    // 4. Load field mappings
    const { data: mappingsData, error: mapError } = await supabase
      .from('field_mappings')
      .select('*')
      .eq('template_id', templateId)
      .order('sort_order', { ascending: true })
    const mappings = mappingsData as unknown as FieldMappingRow[] | null

    if (mapError) {
      throw new Error(`Failed to load field mappings: ${mapError.message}`)
    }

    // 5. Load connection + access_token
    if (!template.connection_id) {
      return NextResponse.json(
        { error: 'Template has no Airtable connection configured' },
        { status: 400 },
      )
    }

    const { data: connData, error: connError } = await supabase
      .from('airtable_connections')
      .select('id, access_token, company_id')
      .eq('id', template.connection_id)
      .eq('company_id', auth.companyId)
      .single()

    const connection = connData as { id: string; access_token: string; company_id: string } | null
    if (connError || !connection) {
      return NextResponse.json(
        { error: 'Airtable connection not found or access denied' },
        { status: 404 },
      )
    }

    if (!template.airtable_base_id || !template.airtable_table_id) {
      return NextResponse.json(
        { error: 'Template is missing Airtable base or table configuration' },
        { status: 400 },
      )
    }

    // 6. Fetch the Airtable record
    const airtableRecord = await getRecord(
      connection.access_token,
      template.airtable_base_id,
      template.airtable_table_id,
      recordId,
    )

    recordSnapshot = airtableRecord.fields as Record<string, unknown>

    // Derive the record name from the first field value if not provided
    const firstFieldValue = Object.values(airtableRecord.fields)[0]
    resolvedRecordName =
      providedRecordName ??
      (typeof firstFieldValue === 'string' ? firstFieldValue : recordId)

    // 7. Build TemplateRenderContext from field mappings and record data
    const fields: Record<string, string> = {}
    const lineItemRows: Record<string, string>[] = []

    for (const mapping of mappings ?? []) {
      const rawValue = (airtableRecord.fields as Record<string, AirtableFieldValue>)[
        mapping.airtable_field_id
      ]

      // Build a minimal AirtableField shape for the formatter
      const fieldShape = {
        id: mapping.airtable_field_id,
        name: mapping.airtable_field_name,
        type: mapping.field_type as import('@/lib/types/airtable').AirtableFieldType,
      }

      const formatted =
        rawValue !== undefined && rawValue !== null
          ? formatFieldValue(rawValue, fieldShape, mapping.format_rule as unknown as import('@/lib/types/airtable').FieldFormatRule ?? undefined)
          : (mapping.default_value ?? '')

      if (mapping.is_line_item) {
        // Line items are handled separately — each mapping becomes a column
        // in the lineItemRows array. For MVP we treat a single record as one
        // line-item row.
        if (lineItemRows.length === 0) lineItemRows.push({})
        lineItemRows[0][mapping.variable_name] = formatted
      } else {
        fields[mapping.variable_name] = formatted
      }
    }

    const context: TemplateRenderContext = {
      fields,
      lineItems: lineItemRows.length > 0 ? lineItemRows : undefined,
      generatedAt: new Date().toISOString(),
      recordName: resolvedRecordName,
    }

    // 8. Render template HTML
    const renderedHtml = renderTemplate(
      {
        htmlContent: template.html_content,
        cssContent: template.css_content ?? '',
        headerHtml: template.header_html ?? undefined,
        footerHtml: template.footer_html ?? undefined,
      },
      context,
    )

    // 9. Generate PDF buffer
    const pdfOptions: PdfGenerationOptions = {
      paperSize: (template.paper_size as PdfGenerationOptions['paperSize']) ?? 'Letter',
      orientation:
        (template.orientation as PdfGenerationOptions['orientation']) ?? 'portrait',
      marginTop: template.margin_top ?? 10,
      marginRight: template.margin_right ?? 10,
      marginBottom: template.margin_bottom ?? 10,
      marginLeft: template.margin_left ?? 10,
      headerHtml: template.header_html ?? undefined,
      footerHtml: template.footer_html ?? undefined,
      displayHeaderFooter: !!(template.header_html || template.footer_html),
    }

    const pdfResult = await generatePdf(renderedHtml, pdfOptions)

    // 10. Upload PDF to Supabase Storage
    const timestamp = Date.now()
    const safeRecordName = resolvedRecordName
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 60)
    const fileName = `${safeRecordName}_${timestamp}.pdf`
    const storagePath = `${auth.companyId}/${templateId}/${recordId}_${timestamp}.pdf`

    const { error: uploadError } = await supabase.storage
      .from('documents')
      .upload(storagePath, pdfResult.buffer, {
        contentType: 'application/pdf',
        upsert: false,
      })

    if (uploadError) {
      throw new Error(`Failed to upload PDF to storage: ${uploadError.message}`)
    }

    // 11. Create a signed URL valid for 7 days
    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from('documents')
      .createSignedUrl(storagePath, 60 * 60 * 24 * 7) // 7 days in seconds

    if (signedUrlError || !signedUrlData) {
      throw new Error(`Failed to create signed URL: ${signedUrlError?.message}`)
    }

    const publicUrl = signedUrlData.signedUrl

    // 12. Create generation_jobs row (completed)
    const jobId = await createJobRow(supabase, {
      companyId: auth.companyId,
      templateId,
      status: 'completed',
      recordId,
      recordName: resolvedRecordName,
      recordSnapshot,
      userId: auth.userId,
    })

    // 13. Insert generated_documents row
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: docRow, error: docError } = await (supabase.from('generated_documents') as any)
      .insert({
        company_id: auth.companyId,
        job_id: jobId,
        template_id: templateId,
        airtable_record_id: recordId,
        airtable_record_name: resolvedRecordName,
        file_name: fileName,
        storage_path: storagePath,
        storage_url: publicUrl,
        public_url: publicUrl,
        file_size_bytes: pdfResult.buffer.length,
        page_count: pdfResult.pageCount ?? null,
        written_back_to_airtable: false,
        writeback_at: null,
        created_by: auth.userId,
      })
      .select('id')
      .single()

    if (docError || !docRow) {
      throw new Error(`Failed to insert document record: ${docError?.message}`)
    }
    const insertedDoc = docRow as { id: string }

    // 14. Writeback to Airtable if enabled
    if (template.writeback_enabled && template.writeback_url_field_id) {
      try {
        const writebackFields: Record<string, AirtableFieldValue> = {}

        if (template.writeback_url_field_id) {
          writebackFields[template.writeback_url_field_id] = publicUrl
        }
        if (template.writeback_status_field_id) {
          writebackFields[template.writeback_status_field_id] = 'Generated'
        }
        if (template.writeback_ts_field_id) {
          writebackFields[template.writeback_ts_field_id] = new Date().toISOString()
        }

        await updateRecord(
          connection.access_token,
          template.airtable_base_id,
          template.airtable_table_id,
          recordId,
          writebackFields,
        )

        // Mark written_back_to_airtable on the document row
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabase.from('generated_documents') as any)
          .update({
            written_back_to_airtable: true,
            writeback_at: new Date().toISOString(),
          })
          .eq('id', insertedDoc.id)
      } catch (writebackErr) {
        // Writeback failure is non-fatal — log it but still return success
        console.error('Airtable writeback failed:', writebackErr)
      }
    }

    // 15. Return success response
    return NextResponse.json(
      {
        documentId: insertedDoc.id,
        jobId,
        publicUrl,
        fileName,
        fileSizeBytes: pdfResult.buffer.length,
        pageCount: pdfResult.pageCount ?? null,
      },
      { status: 201 },
    )
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    console.error('[pdf/generate] Error:', err)

    // Create a failed job row so the user can see what went wrong
    try {
      await createJobRow(supabase, {
        companyId: auth.companyId,
        templateId,
        status: 'failed',
        recordId,
        recordName: resolvedRecordName,
        recordSnapshot,
        errorMessage: message,
        userId: auth.userId,
      })
    } catch (jobErr) {
      console.error('[pdf/generate] Failed to create error job row:', jobErr)
    }

    return NextResponse.json({ error: message }, { status: 500 })
  }
}
