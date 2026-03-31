/**
 * PDF Generation Job Processor
 *
 * Manages the full lifecycle of a document generation job:
 *   1. Create a pending job row in the database
 *   2. Fetch the Airtable record + apply field mappings
 *   3. Render the HTML template
 *   4. Generate the PDF via Puppeteer
 *   5. Upload to Supabase Storage ('documents' bucket)
 *   6. Create a generated_documents row
 *   7. Optionally write back to Airtable
 *   8. Update job status to completed / failed
 */

import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import * as realAirtableClient from '@/lib/airtable/client'
import * as mockAirtableClient from '@/lib/airtable/mock'
import { renderTemplate } from '@/lib/pdf/renderer'
import { generatePdf } from '@/lib/pdf/engine'
import type { AirtableField, AirtableRecord, FieldFormatRule } from '@/lib/types/airtable'
import type { DocumentTemplate, PdfGenerationOptions, TemplateRenderContext } from '@/lib/types/pdf'

// ---------------------------------------------------------------------------
// Airtable client selector (mock or real)
// ---------------------------------------------------------------------------

const airtable =
  process.env.NEXT_PUBLIC_USE_MOCK_AIRTABLE === 'true'
    ? mockAirtableClient
    : realAirtableClient

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface CreateJobParams {
  companyId: string
  templateId: string
  airtableRecordId: string
  airtableRecordName?: string
  createdBy?: string
}

// ---------------------------------------------------------------------------
// Internal DB row shapes
// (These mirror what's expected in the Supabase schema.
//  Adjust field names if the migration differs.)
// ---------------------------------------------------------------------------

interface GenerationJobRow {
  id: string
  company_id: string
  template_id: string
  airtable_record_id: string
  airtable_record_name: string | null
  status: 'pending' | 'processing' | 'completed' | 'failed'
  error_message: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

interface TemplateRow {
  id: string
  company_id: string
  name: string
  html_content: string
  css_content: string
  header_html: string | null
  footer_html: string | null
  airtable_base_id: string
  airtable_table_id: string
  airtable_token_encrypted: string   // decrypted before use; named for clarity
  writeback_enabled: boolean
  writeback_field_name: string | null
  pdf_options: PdfGenerationOptions | null
  field_mappings: FieldMappingRow[]
}

interface FieldMappingRow {
  id: string
  template_id: string
  airtable_field_id: string
  airtable_field_name: string
  variable_name: string
  format_rule: FieldFormatRule | null
  is_line_item: boolean
  line_item_table_id: string | null
  line_item_filter_field: string | null
}

interface GeneratedDocumentRow {
  id: string
  company_id: string
  template_id: string
  job_id: string
  airtable_record_id: string
  airtable_record_name: string | null
  storage_path: string
  file_name: string
  signed_url: string | null
  signed_url_expires_at: string | null
  created_at: string
}

export type GenerationJob = GenerationJobRow

// ---------------------------------------------------------------------------
// Default PDF options
// ---------------------------------------------------------------------------

const DEFAULT_PDF_OPTIONS: PdfGenerationOptions = {
  paperSize: 'Letter',
  orientation: 'portrait',
  marginTop: 0,
  marginRight: 0,
  marginBottom: 0,
  marginLeft: 0,
  displayHeaderFooter: false,
}

// ---------------------------------------------------------------------------
// createJob
// ---------------------------------------------------------------------------

/**
 * Insert a new generation job row in 'generation_jobs' with status 'pending'.
 * Returns the created row.
 */
export async function createJob(params: CreateJobParams): Promise<GenerationJob> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables.'
    )
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey)

  const { data, error } = await supabase
    .from('generation_jobs')
    .insert({
      company_id: params.companyId,
      template_id: params.templateId,
      airtable_record_id: params.airtableRecordId,
      airtable_record_name: params.airtableRecordName ?? null,
      status: 'pending',
      created_by: params.createdBy ?? null,
    })
    .select()
    .single()

  if (error) {
    throw new Error(`Failed to create generation job: ${error.message}`)
  }

  return data as GenerationJob
}

// ---------------------------------------------------------------------------
// processJob
// ---------------------------------------------------------------------------

/**
 * Process a generation job end-to-end.
 * Must be called from a trusted server context (API route / background worker)
 * with the Supabase service role key.
 */
export async function processJob(
  jobId: string,
  supabaseServiceKey: string
): Promise<void> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!supabaseUrl) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL environment variable.')
  }

  // Use service role client so we can bypass RLS for storage + job updates
  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false },
  })

  // ── Step 0: Mark job as processing ──────────────────────────────
  await setJobStatus(supabase, jobId, 'processing')

  try {
    // ── Step 1: Fetch job row ──────────────────────────────────────
    const job = await fetchJobRow(supabase, jobId)

    // ── Step 2: Fetch template + field mappings ────────────────────
    const template = await fetchTemplateWithMappings(supabase, job.template_id)

    // ── Step 3: Fetch Airtable record ─────────────────────────────
    // The token is stored in the DB; in production it should be decrypted here.
    const airtableToken = template.airtable_token_encrypted
    const record = await airtable.getRecord(
      airtableToken,
      template.airtable_base_id,
      template.airtable_table_id,
      job.airtable_record_id
    )

    // ── Step 4: Fetch table schema (for field type info) ──────────
    const tables = await airtable.getBaseSchema(airtableToken, template.airtable_base_id)
    const targetTable = tables.find((t) => t.id === template.airtable_table_id)
    const fieldMap = new Map<string, AirtableField>(
      (targetTable?.fields ?? []).map((f) => [f.id, f])
    )

    // ── Step 5: Separate top-level vs. line-item mappings ─────────
    const topLevelMappings = template.field_mappings.filter((m) => !m.is_line_item)
    const lineItemMappings = template.field_mappings.filter((m) => m.is_line_item)

    // ── Step 6: Build top-level field values ──────────────────────
    const fields: Record<string, string> = {}
    for (const mapping of topLevelMappings) {
      const rawValue = record.fields[mapping.airtable_field_name] ?? null
      const field = fieldMap.get(mapping.airtable_field_id) ?? {
        id: mapping.airtable_field_id,
        name: mapping.airtable_field_name,
        type: 'singleLineText' as const,
      }
      fields[mapping.variable_name] = airtable.formatFieldValue(
        rawValue,
        field,
        mapping.format_rule ?? undefined
      )
    }

    // ── Step 7: Fetch & build line items ──────────────────────────
    let lineItems: Record<string, string>[] | undefined

    if (lineItemMappings.length > 0) {
      const lineItemTableId = lineItemMappings[0].line_item_table_id
      const filterField = lineItemMappings[0].line_item_filter_field

      if (lineItemTableId) {
        const filterFormula = filterField
          ? `SEARCH("${job.airtable_record_id}", ARRAYJOIN({${filterField}}))`
          : undefined

        const lineItemRecords = await airtable.listRecords(
          airtableToken,
          template.airtable_base_id,
          lineItemTableId,
          { filterByFormula: filterFormula }
        )

        // Fetch line item table schema
        const lineItemTable = tables.find((t) => t.id === lineItemTableId)
        const lineItemFieldMap = new Map<string, AirtableField>(
          (lineItemTable?.fields ?? []).map((f) => [f.id, f])
        )

        lineItems = lineItemRecords.map((liRecord: AirtableRecord) => {
          const itemFields: Record<string, string> = {}
          for (const mapping of lineItemMappings) {
            const rawValue = liRecord.fields[mapping.airtable_field_name] ?? null
            const liField = lineItemFieldMap.get(mapping.airtable_field_id) ?? {
              id: mapping.airtable_field_id,
              name: mapping.airtable_field_name,
              type: 'singleLineText' as const,
            }
            itemFields[mapping.variable_name] = airtable.formatFieldValue(
              rawValue,
              liField,
              mapping.format_rule ?? undefined
            )
          }
          return itemFields
        })
      }
    }

    // ── Step 8: Build render context ──────────────────────────────
    const recordName =
      job.airtable_record_name ??
      String(record.fields[targetTable?.primaryFieldId ?? ''] ?? job.airtable_record_id)

    const context: TemplateRenderContext = {
      fields,
      lineItems,
      generatedAt: new Date().toLocaleString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      recordName,
    }

    // ── Step 9: Render HTML ───────────────────────────────────────
    const docTemplate: DocumentTemplate = {
      htmlContent: template.html_content,
      cssContent: template.css_content,
      headerHtml: template.header_html ?? undefined,
      footerHtml: template.footer_html ?? undefined,
    }

    const html = renderTemplate(docTemplate, context)

    // ── Step 10: Generate PDF ─────────────────────────────────────
    const pdfOptions: PdfGenerationOptions = template.pdf_options ?? DEFAULT_PDF_OPTIONS
    const pdfResult = await generatePdf(html, pdfOptions)

    // ── Step 11: Upload to Supabase Storage ───────────────────────
    const timestamp = Date.now()
    const safeRecordName = recordName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60)
    const fileName = `${safeRecordName}_${timestamp}.pdf`
    const storagePath = `${job.company_id}/${job.template_id}/${job.airtable_record_id}_${timestamp}.pdf`

    const { error: uploadError } = await supabase.storage
      .from('documents')
      .upload(storagePath, pdfResult.buffer, {
        contentType: 'application/pdf',
        upsert: false,
      })

    if (uploadError) {
      throw new Error(`Storage upload failed: ${uploadError.message}`)
    }

    // ── Step 12: Create signed URL (valid 7 days) ─────────────────
    const SEVEN_DAYS_SECONDS = 60 * 60 * 24 * 7
    const { data: signedData, error: signedError } = await supabase.storage
      .from('documents')
      .createSignedUrl(storagePath, SEVEN_DAYS_SECONDS)

    if (signedError) {
      // Non-fatal: we still have the storage path
      console.warn(`Failed to create signed URL for ${storagePath}: ${signedError.message}`)
    }

    const signedUrl = signedData?.signedUrl ?? null
    const signedUrlExpiresAt = signedUrl
      ? new Date(Date.now() + SEVEN_DAYS_SECONDS * 1000).toISOString()
      : null

    // ── Step 13: Create generated_documents row ───────────────────
    const { data: docRow, error: docError } = await supabase
      .from('generated_documents')
      .insert({
        company_id: job.company_id,
        template_id: job.template_id,
        job_id: jobId,
        airtable_record_id: job.airtable_record_id,
        airtable_record_name: recordName,
        storage_path: storagePath,
        file_name: fileName,
        signed_url: signedUrl,
        signed_url_expires_at: signedUrlExpiresAt,
      })
      .select()
      .single()

    if (docError) {
      throw new Error(`Failed to create generated_documents row: ${docError.message}`)
    }

    const generatedDoc = docRow as GeneratedDocumentRow

    // ── Step 14: Optional Airtable writeback ──────────────────────
    if (template.writeback_enabled && template.writeback_field_name && signedUrl) {
      try {
        await airtable.updateRecord(
          airtableToken,
          template.airtable_base_id,
          template.airtable_table_id,
          job.airtable_record_id,
          { [template.writeback_field_name]: signedUrl }
        )
      } catch (writebackErr) {
        // Writeback failure is non-fatal; log but don't fail the job
        console.warn(
          `Airtable writeback failed for record ${job.airtable_record_id}: ` +
            String(writebackErr)
        )
      }
    }

    // ── Step 15: Mark job completed ───────────────────────────────
    await supabase
      .from('generation_jobs')
      .update({
        status: 'completed',
        generated_document_id: generatedDoc.id,
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', jobId)
  } catch (err) {
    // ── On error: mark job failed ──────────────────────────────────
    const message = err instanceof Error ? err.message : String(err)
    await setJobStatus(supabase, jobId, 'failed', message)
    throw err
  }
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

async function setJobStatus(
  supabase: SupabaseClient,
  jobId: string,
  status: 'pending' | 'processing' | 'completed' | 'failed',
  errorMessage?: string
): Promise<void> {
  await supabase
    .from('generation_jobs')
    .update({
      status,
      error_message: errorMessage ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', jobId)
}

async function fetchJobRow(
  supabase: SupabaseClient,
  jobId: string
): Promise<GenerationJobRow> {
  const { data, error } = await supabase
    .from('generation_jobs')
    .select('*')
    .eq('id', jobId)
    .single()

  if (error || !data) {
    throw new Error(`Job ${jobId} not found: ${error?.message ?? 'no data'}`)
  }

  return data as GenerationJobRow
}

async function fetchTemplateWithMappings(
  supabase: SupabaseClient,
  templateId: string
): Promise<TemplateRow> {
  // Fetch template row
  const { data: templateData, error: templateError } = await supabase
    .from('document_templates')
    .select('*')
    .eq('id', templateId)
    .single()

  if (templateError || !templateData) {
    throw new Error(
      `Template ${templateId} not found: ${templateError?.message ?? 'no data'}`
    )
  }

  // Fetch associated field mappings
  const { data: mappingsData, error: mappingsError } = await supabase
    .from('template_field_mappings')
    .select('*')
    .eq('template_id', templateId)
    .order('is_line_item', { ascending: true })

  if (mappingsError) {
    throw new Error(
      `Failed to fetch field mappings for template ${templateId}: ${mappingsError.message}`
    )
  }

  return {
    ...(templateData as Omit<TemplateRow, 'field_mappings'>),
    field_mappings: (mappingsData ?? []) as FieldMappingRow[],
  }
}
