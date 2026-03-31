'use client'

import { useState } from 'react'
import { Plus, Trash2, Save, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Select'
import type { AirtableField } from '@/lib/types/airtable'

interface FieldMapping {
  id?: string
  variable_name: string
  airtable_field_id: string | null
  airtable_field_name: string | null
  format_type: FormatType
  is_line_item: boolean
}

type FormatType = 'text' | 'currency' | 'date' | 'datetime' | 'number' | 'percent' | 'boolean' | 'list'

interface MappingRow {
  variable_name: string
  airtable_field_id: string | null
  format_type: FormatType
  is_line_item: boolean
}

interface FieldMapperProps {
  templateId: string
  availableFields: AirtableField[]
  existingMappings: FieldMapping[]
  templateVariables: string[]
  onSave: (mappings: MappingRow[]) => Promise<void>
}

const FORMAT_OPTIONS: { value: FormatType; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'currency', label: 'Currency' },
  { value: 'date', label: 'Date' },
  { value: 'datetime', label: 'Date & Time' },
  { value: 'percent', label: 'Percent' },
  { value: 'boolean', label: 'Boolean (Yes/No)' },
  { value: 'list', label: 'List' },
]

function inferFormat(field: AirtableField | undefined): FormatType {
  if (!field) return 'text'
  switch (field.type) {
    case 'number':
    case 'rating':
    case 'count':
    case 'autoNumber':
      return 'number'
    case 'currency':
      return 'currency'
    case 'percent':
      return 'percent'
    case 'date':
      return 'date'
    case 'dateTime':
    case 'createdTime':
    case 'lastModifiedTime':
      return 'datetime'
    case 'checkbox':
      return 'boolean'
    case 'multipleSelects':
    case 'multipleRecordLinks':
    case 'multipleLookupValues':
      return 'list'
    default:
      return 'text'
  }
}

function buildInitialRows(
  templateVariables: string[],
  existingMappings: FieldMapping[],
): MappingRow[] {
  const mappingMap = new Map(existingMappings.map((m) => [m.variable_name, m]))

  const rows: MappingRow[] = templateVariables.map((variable) => {
    const existing = mappingMap.get(variable)
    return {
      variable_name: variable,
      airtable_field_id: existing?.airtable_field_id ?? null,
      format_type: existing?.format_type ?? 'text',
      is_line_item: existing?.is_line_item ?? false,
    }
  })

  // Add existing mappings not in templateVariables
  existingMappings.forEach((m) => {
    if (!templateVariables.includes(m.variable_name)) {
      rows.push({
        variable_name: m.variable_name,
        airtable_field_id: m.airtable_field_id ?? null,
        format_type: m.format_type ?? 'text',
        is_line_item: m.is_line_item ?? false,
      })
    }
  })

  return rows
}

function FieldMapper({
  templateId: _templateId,
  availableFields,
  existingMappings,
  templateVariables,
  onSave,
}: FieldMapperProps) {
  const [rows, setRows] = useState<MappingRow[]>(() =>
    buildInitialRows(templateVariables, existingMappings),
  )
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [savedOk, setSavedOk] = useState(false)

  const fieldOptions = [
    { value: '', label: '— Not mapped —' },
    ...availableFields.map((f) => ({ value: f.id, label: f.name })),
  ]

  function updateRow(index: number, patch: Partial<MappingRow>) {
    setRows((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], ...patch }
      return next
    })
    setSavedOk(false)
  }

  function handleFieldChange(index: number, fieldId: string) {
    const field = availableFields.find((f) => f.id === fieldId) ?? undefined
    const inferredFormat = inferFormat(field)
    updateRow(index, {
      airtable_field_id: fieldId || null,
      format_type: inferredFormat,
    })
  }

  function addRow() {
    setRows((prev) => [
      ...prev,
      { variable_name: '', airtable_field_id: null, format_type: 'text', is_line_item: false },
    ])
    setSavedOk(false)
  }

  function removeRow(index: number) {
    setRows((prev) => prev.filter((_, i) => i !== index))
    setSavedOk(false)
  }

  async function handleSave() {
    setSaving(true)
    setSaveError(null)
    setSavedOk(false)
    try {
      await onSave(rows)
      setSavedOk(true)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const getFieldType = (fieldId: string | null): string => {
    if (!fieldId) return '—'
    const field = availableFields.find((f) => f.id === fieldId)
    return field?.type ?? '—'
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Header row */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs text-stone-500 mt-0.5">
            {rows.length} variable{rows.length !== 1 ? 's' : ''} &middot;{' '}
            {rows.filter((r) => r.airtable_field_id).length} mapped
          </p>
        </div>
        <div className="flex items-center gap-2">
          {savedOk && (
            <span className="flex items-center gap-1 text-xs text-green-600">
              <CheckCircle2 size={13} />
              Saved
            </span>
          )}
          {saveError && (
            <span className="flex items-center gap-1 text-xs text-red-600">
              <AlertTriangle size={13} />
              {saveError}
            </span>
          )}
          <Button variant="secondary" size="sm" onClick={addRow}>
            <Plus size={13} />
            Add Variable
          </Button>
          <Button variant="primary" size="sm" loading={saving} onClick={handleSave}>
            <Save size={13} />
            Save Mappings
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="w-full overflow-x-auto rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-stone-200 bg-stone-50">
              <th className="text-left text-xs font-medium text-stone-500 px-4 py-3 w-[200px]">
                Variable
              </th>
              <th className="text-left text-xs font-medium text-stone-500 px-4 py-3">
                Airtable Field
              </th>
              <th className="text-left text-xs font-medium text-stone-500 px-4 py-3 w-[120px]">
                Field Type
              </th>
              <th className="text-left text-xs font-medium text-stone-500 px-4 py-3 w-[160px]">
                Format
              </th>
              <th className="text-left text-xs font-medium text-stone-500 px-4 py-3 w-[100px]">
                Line Item
              </th>
              <th className="px-4 py-3 w-[48px]" />
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center text-sm text-stone-400 py-12">
                  No variables yet.{' '}
                  <button
                    type="button"
                    onClick={addRow}
                    className="text-stone-600 underline underline-offset-2 hover:text-stone-900"
                  >
                    Add one
                  </button>
                </td>
              </tr>
            )}
            {rows.map((row, index) => (
              <tr key={index} className="group hover:bg-stone-50 transition-colors">
                {/* Variable name */}
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-1">
                    <span className="text-stone-400 font-mono text-xs select-none">{'{{'}</span>
                    <input
                      type="text"
                      value={row.variable_name}
                      onChange={(e) =>
                        updateRow(index, { variable_name: e.target.value.replace(/\s+/g, '_') })
                      }
                      placeholder="variable_name"
                      className={[
                        'flex-1 min-w-0 font-mono text-xs text-stone-900 bg-transparent',
                        'border-0 focus:outline-none focus:ring-0 p-0',
                        'placeholder:text-stone-300',
                        templateVariables.includes(row.variable_name)
                          ? ''
                          : 'text-amber-700',
                      ].join(' ')}
                    />
                    <span className="text-stone-400 font-mono text-xs select-none">{'}}'}</span>
                  </div>
                </td>

                {/* Airtable field */}
                <td className="px-4 py-2.5">
                  <Select
                    options={fieldOptions}
                    value={row.airtable_field_id ?? ''}
                    onChange={(e) => handleFieldChange(index, e.target.value)}
                    className="text-xs h-8"
                  />
                </td>

                {/* Field type */}
                <td className="px-4 py-2.5">
                  <span className="font-mono text-xs text-stone-400">
                    {getFieldType(row.airtable_field_id)}
                  </span>
                </td>

                {/* Format */}
                <td className="px-4 py-2.5">
                  <Select
                    options={FORMAT_OPTIONS}
                    value={row.format_type}
                    onChange={(e) => updateRow(index, { format_type: e.target.value as FormatType })}
                    className="text-xs h-8"
                  />
                </td>

                {/* Line item toggle */}
                <td className="px-4 py-2.5">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <div className="relative">
                      <input
                        type="checkbox"
                        checked={row.is_line_item}
                        onChange={(e) => updateRow(index, { is_line_item: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-8 h-4 rounded-full bg-stone-200 peer-checked:bg-stone-900 transition-colors" />
                      <div className="absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
                    </div>
                  </label>
                </td>

                {/* Delete */}
                <td className="px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => removeRow(index)}
                    className="text-stone-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                    aria-label="Remove row"
                  >
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <p className="text-xs text-stone-400">
        Variables highlighted in amber are custom (not auto-detected from template HTML).
      </p>
    </div>
  )
}

export { FieldMapper }
export type { FieldMapperProps, FieldMapping, MappingRow, FormatType }
