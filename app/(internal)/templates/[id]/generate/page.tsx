'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import {
  ChevronLeft,
  Play,
  Download,
  CheckCircle,
  AlertTriangle,
  Loader2,
  ExternalLink,
} from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Select'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Template {
  id: string
  name: string
  connection_id: string | null
  airtable_base_id: string | null
  airtable_table_id: string | null
}

interface AirtableRecord {
  id: string
  fields: Record<string, unknown>
  _displayName?: string
}

interface GenerateResult {
  documentId: string
  publicUrl: string
  fileName: string
}

// ─── Tab bar ──────────────────────────────────────────────────────────────────

function TabBar({ templateId }: { templateId: string }) {
  const tabs = [
    { key: 'editor', label: 'Editor', href: `/templates/${templateId}` },
    { key: 'mapping', label: 'Field Mapping', href: `/templates/${templateId}/mapping` },
    { key: 'generate', label: 'Generate PDF', href: `/templates/${templateId}/generate` },
  ]

  return (
    <div className="flex items-center border-b border-stone-200 mb-6 gap-1">
      {tabs.map((tab) => {
        const isActive = tab.key === 'generate'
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

// ─── Main page ────────────────────────────────────────────────────────────────

export default function GeneratePdfPage() {
  const params = useParams()
  const templateId = params.id as string

  const [template, setTemplate] = useState<Template | null>(null)
  const [records, setRecords] = useState<AirtableRecord[]>([])
  const [selectedRecordId, setSelectedRecordId] = useState('')
  const [loadingTemplate, setLoadingTemplate] = useState(true)
  const [loadingRecords, setLoadingRecords] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [result, setResult] = useState<GenerateResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Load template
  const loadTemplate = useCallback(async () => {
    try {
      const res = await fetch(`/api/templates/${templateId}`)
      if (!res.ok) throw new Error('Failed to load template')
      const data = await res.json()
      setTemplate(data.template ?? data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load template')
    } finally {
      setLoadingTemplate(false)
    }
  }, [templateId])

  // Load records when template is ready
  const loadRecords = useCallback(async (tpl: Template) => {
    if (!tpl.connection_id || !tpl.airtable_base_id || !tpl.airtable_table_id) return
    setLoadingRecords(true)
    setError(null)
    try {
      const url = new URL('/api/airtable/records', window.location.origin)
      url.searchParams.set('connectionId', tpl.connection_id)
      url.searchParams.set('baseId', tpl.airtable_base_id)
      url.searchParams.set('tableId', tpl.airtable_table_id)
      const res = await fetch(url.toString())
      if (!res.ok) throw new Error('Failed to load records')
      const data = await res.json()
      const rawRecords: AirtableRecord[] = data.records ?? data ?? []
      // Try to get a display name from the first field value
      const withNames = rawRecords.map((r) => ({
        ...r,
        _displayName:
          String(Object.values(r.fields)[0] ?? '') || r.id,
      }))
      setRecords(withNames)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load records')
    } finally {
      setLoadingRecords(false)
    }
  }, [])

  useEffect(() => {
    loadTemplate()
  }, [loadTemplate])

  useEffect(() => {
    if (template) {
      loadRecords(template)
    }
  }, [template, loadRecords])

  async function handleGenerate() {
    if (!selectedRecordId || !template) return
    setGenerating(true)
    setResult(null)
    setError(null)

    const selectedRecord = records.find((r) => r.id === selectedRecordId)
    const recordName = selectedRecord?._displayName ?? selectedRecordId

    try {
      const res = await fetch('/api/pdf/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          templateId,
          recordId: selectedRecordId,
          recordName,
        }),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error ?? `Generation failed (${res.status})`)
      }

      const data = await res.json()
      setResult({
        documentId: data.documentId,
        publicUrl: data.publicUrl,
        fileName: data.fileName,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed')
    } finally {
      setGenerating(false)
    }
  }

  if (loadingTemplate) {
    return (
      <div className="p-8 flex items-center gap-2 text-stone-500 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" />
        Loading…
      </div>
    )
  }

  const notConfigured = !template?.connection_id || !template?.airtable_table_id

  return (
    <div className="p-6 max-w-2xl">
      <Link
        href="/templates"
        className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-700 transition-colors mb-4"
      >
        <ChevronLeft size={15} />
        Templates
      </Link>

      <PageHeader
        title={template?.name ?? 'Generate PDF'}
        description="Select an Airtable record to generate a PDF from."
      />

      <TabBar templateId={templateId} />

      {/* Not configured warning */}
      {notConfigured && (
        <div className="mb-6 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            This template is not linked to an Airtable table.{' '}
            <Link
              href={`/templates/${templateId}/mapping`}
              className="font-medium underline underline-offset-2"
            >
              Configure field mapping first
            </Link>
            .
          </span>
        </div>
      )}

      {/* Record selection */}
      {!notConfigured && (
        <div className="bg-white rounded-xl border border-stone-200 p-6 space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-stone-900 mb-0.5">Select a Record</h2>
            <p className="text-xs text-stone-500">
              Choose the Airtable record you want to generate a PDF for.
            </p>
          </div>

          {loadingRecords ? (
            <div className="flex items-center gap-2 text-sm text-stone-500 py-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading records…
            </div>
          ) : records.length === 0 ? (
            <p className="text-sm text-stone-500">No records found in this table.</p>
          ) : (
            <Select
              label="Airtable Record"
              value={selectedRecordId}
              onChange={(e) => {
                setSelectedRecordId(e.target.value)
                setResult(null)
                setError(null)
              }}
              options={[
                { value: '', label: 'Select a record…' },
                ...records.map((r) => ({ value: r.id, label: r._displayName ?? r.id })),
              ]}
            />
          )}

          {/* Error */}
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
              <AlertTriangle size={13} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Success */}
          {result && (
            <div className="rounded-lg border border-green-200 bg-green-50 p-4">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle className="w-4 h-4 text-green-600" />
                <span className="text-sm font-semibold text-green-800">PDF generated!</span>
              </div>
              <p className="text-xs text-green-700 mb-3 font-mono truncate">{result.fileName}</p>
              <div className="flex items-center gap-2">
                <a href={result.publicUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="primary" size="sm">
                    <Download className="w-3.5 h-3.5" />
                    Download PDF
                  </Button>
                </a>
                <Link href="/documents">
                  <Button variant="secondary" size="sm">
                    <ExternalLink className="w-3.5 h-3.5" />
                    View Library
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {/* Generate button */}
          {!result && (
            <Button
              variant="primary"
              loading={generating}
              disabled={!selectedRecordId || generating}
              onClick={handleGenerate}
            >
              <Play className="w-3.5 h-3.5" />
              {generating ? 'Generating…' : 'Generate PDF'}
            </Button>
          )}

          {result && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setResult(null)
                setSelectedRecordId('')
              }}
            >
              Generate another
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
