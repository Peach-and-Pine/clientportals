'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, AlertTriangle, Loader2 } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { FieldMapper } from '@/components/templates/FieldMapper'
import type { AirtableField } from '@/lib/types/airtable'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Template {
  id: string
  name: string
  html_content: string
  connection_id: string | null
  airtable_base_id: string | null
  airtable_table_id: string | null
  airtable_view_id: string | null
}

// Shape that matches FieldMapper's internal FieldMapping interface
interface FieldMapping {
  id?: string
  variable_name: string
  airtable_field_id: string | null
  airtable_field_name: string | null
  format_type: 'text' | 'currency' | 'date' | 'datetime' | 'number' | 'percent' | 'boolean' | 'list'
  is_line_item: boolean
}

// ─── Tab bar ──────────────────────────────────────────────────────────────────

function TabBar({ templateId, active }: { templateId: string; active: string }) {
  const tabs = [
    { key: 'editor', label: 'Editor', href: `/templates/${templateId}` },
    { key: 'mapping', label: 'Field Mapping', href: `/templates/${templateId}/mapping` },
    { key: 'generate', label: 'Generate PDF', href: `/templates/${templateId}/generate` },
  ]

  return (
    <div className="flex items-center border-b border-stone-200 mb-6 gap-1">
      {tabs.map((tab) => {
        const isActive = tab.key === active
        return (
          <Link
            key={tab.key}
            href={tab.href}
            className={[
              'px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
              isActive
                ? 'border-stone-900 text-stone-900'
                : 'border-transparent text-stone-500 hover:text-stone-700 hover:border-stone-300',
            ].join(' ')}
          >
            {tab.label}
          </Link>
        )
      })}
    </div>
  )
}

// ─── Variable extraction ──────────────────────────────────────────────────────

function extractVariables(html: string): string[] {
  // Match {{varName}} but not block helpers like {{#each}}, {{/each}}, {{@index}}
  const VARIABLE_RE = /\{\{(?!#|\/|@)([a-zA-Z_][a-zA-Z0-9_.]*)\}\}/g
  const found = new Set<string>()
  let match
  while ((match = VARIABLE_RE.exec(html)) !== null) {
    const name = match[1].trim()
    // Skip built-in helpers
    if (!['formatCurrency', 'formatDate', 'upper', 'lower', 'item'].some((h) => name.startsWith(h))) {
      found.add(name)
    }
  }
  return Array.from(found).sort()
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function FieldMappingPage() {
  const params = useParams()
  const templateId = params.id as string

  const [template, setTemplate] = useState<Template | null>(null)
  const [mappings, setMappings] = useState<FieldMapping[]>([])
  const [fields, setFields] = useState<AirtableField[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      // Fetch template
      const tplRes = await fetch(`/api/templates/${templateId}`)
      if (!tplRes.ok) throw new Error('Failed to load template')
      const tplData = await tplRes.json()
      const tpl: Template = tplData.template ?? tplData
      setTemplate(tpl)

      // Fetch existing mappings and normalise to FieldMapper's shape
      const mapRes = await fetch(`/api/templates/${templateId}/mappings`)
      if (mapRes.ok) {
        const mapData = await mapRes.json()
        const rawMappings: Array<Record<string, unknown>> = mapData.mappings ?? mapData ?? []
        const normalised: FieldMapping[] = rawMappings.map((m) => ({
          id: m.id as string | undefined,
          variable_name: m.variable_name as string,
          airtable_field_id: (m.airtable_field_id as string | null) ?? null,
          airtable_field_name: (m.airtable_field_name as string | null) ?? null,
          format_type: (m.field_type as FieldMapping['format_type']) ?? 'text',
          is_line_item: Boolean(m.is_line_item),
        }))
        setMappings(normalised)
      }

      // Fetch Airtable fields if table is configured
      if (tpl.connection_id && tpl.airtable_base_id && tpl.airtable_table_id) {
        const tableRes = await fetch(
          `/api/airtable/tables?connectionId=${tpl.connection_id}&baseId=${tpl.airtable_base_id}`
        )
        if (tableRes.ok) {
          const tableData = await tableRes.json()
          const tables: Array<{ id: string; fields: AirtableField[] }> = tableData.tables ?? tableData ?? []
          const matchingTable = tables.find((t) => t.id === tpl.airtable_table_id)
          if (matchingTable) {
            setFields(matchingTable.fields ?? [])
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }, [templateId])

  useEffect(() => {
    load()
  }, [load])

  // Matches FieldMapper's MappingRow type (snake_case, format_type)
  async function handleSaveMappings(
    newMappings: Array<{
      variable_name: string
      airtable_field_id: string | null
      format_type: string
      is_line_item: boolean
    }>
  ) {
    // Find the field name from availableFields for each mapping
    const withFieldNames = newMappings.map((m) => {
      const field = fields.find((f) => f.id === m.airtable_field_id)
      return {
        variableName: m.variable_name,
        airtableFieldId: m.airtable_field_id ?? '',
        airtableFieldName: field?.name ?? m.airtable_field_id ?? '',
        fieldType: m.format_type,
        isLineItem: m.is_line_item,
      }
    })
    const res = await fetch(`/api/templates/${templateId}/mappings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mappings: withFieldNames }),
    })
    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      throw new Error(body.error ?? 'Failed to save mappings')
    }
    const data = await res.json()
    setMappings(data.mappings ?? [])
  }

  if (loading) {
    return (
      <div className="p-8 flex items-center gap-2 text-stone-500 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" />
        Loading…
      </div>
    )
  }

  if (error || !template) {
    return (
      <div className="p-8 max-w-xl">
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error ?? 'Template not found'}</span>
        </div>
      </div>
    )
  }

  const detectedVariables = extractVariables(template.html_content)

  return (
    <div className="p-6 max-w-5xl">
      <Link
        href="/templates"
        className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-700 transition-colors mb-4"
      >
        <ChevronLeft size={15} />
        Templates
      </Link>

      <PageHeader
        title={template.name}
        description="Map each template variable to an Airtable field."
      />

      <TabBar templateId={templateId} active="mapping" />

      {/* No Airtable table warning */}
      {!template.airtable_table_id && (
        <div className="mb-6 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            This template is not linked to an Airtable table yet. Go to{' '}
            <Link
              href={`/templates/${templateId}`}
              className="font-medium underline underline-offset-2"
            >
              Template Settings
            </Link>{' '}
            to configure the Airtable connection.
          </span>
        </div>
      )}

      {detectedVariables.length === 0 && (
        <div className="mb-6 rounded-lg border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-600">
          No template variables detected in your HTML. Add variables using{' '}
          <code className="font-mono text-xs bg-stone-200 px-1 py-0.5 rounded">
            {'{{variable_name}}'}
          </code>{' '}
          syntax in the Editor tab.
        </div>
      )}

      <FieldMapper
        templateId={templateId}
        availableFields={fields}
        existingMappings={mappings}
        templateVariables={detectedVariables}
        onSave={handleSaveMappings}
      />
    </div>
  )
}
