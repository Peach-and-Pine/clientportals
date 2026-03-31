'use client'

import { useState } from 'react'
import { Download, Trash2, FileText, CheckCircle2, AlertTriangle, Calendar, Layers } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

interface DocumentTemplate {
  name: string
}

interface Document {
  id: string
  airtable_record_name: string | null
  file_name: string
  public_url: string | null
  file_size_bytes: number | null
  page_count: number | null
  written_back_to_airtable: boolean
  created_at: string
  template: DocumentTemplate
}

interface DocumentCardProps {
  document: Document
  onDelete?: () => void
}

function formatFileSize(bytes: number | null): string {
  if (bytes === null) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function DocumentCard({ document, onDelete }: DocumentCardProps) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleDelete() {
    if (!confirming) {
      setConfirming(true)
      return
    }

    setDeleting(true)
    setError(null)

    try {
      const res = await fetch(`/api/documents/${document.id}`, { method: 'DELETE' })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error ?? `Failed to delete (${res.status})`)
      }
      onDelete?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed')
      setDeleting(false)
      setConfirming(false)
    }
  }

  return (
    <Card className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-stone-100 shrink-0 mt-0.5">
          <FileText size={16} className="text-stone-600" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-stone-900 truncate">
            {document.airtable_record_name}
          </p>
          <p className="text-xs text-stone-500 truncate mt-0.5">{document.template.name}</p>
        </div>
        {document.written_back_to_airtable && (
          <div
            title="Written back to Airtable"
            className="flex items-center gap-1 text-xs text-green-600 shrink-0"
          >
            <CheckCircle2 size={14} />
            <span className="hidden sm:inline">Synced</span>
          </div>
        )}
      </div>

      {/* Meta */}
      <div className="flex items-center gap-4 flex-wrap">
        <span className="flex items-center gap-1 text-xs text-stone-500">
          <Layers size={11} />
          {document.page_count !== null
            ? `${document.page_count} page${document.page_count !== 1 ? 's' : ''}`
            : '—'}
        </span>
        <span className="text-xs text-stone-500">{formatFileSize(document.file_size_bytes)}</span>
        <span className="flex items-center gap-1 text-xs text-stone-500">
          <Calendar size={11} />
          {formatDate(document.created_at)}
        </span>
      </div>

      {/* File name */}
      <p className="text-xs text-stone-400 font-mono truncate -mt-1">{document.file_name}</p>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
          <AlertTriangle size={12} className="shrink-0" />
          {error}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1 border-t border-stone-100">
        <a
          href={document.public_url ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1"
        >
          <Button variant="secondary" size="sm" className="w-full">
            <Download size={13} />
            Download
          </Button>
        </a>

        {confirming ? (
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setConfirming(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button variant="danger" size="sm" loading={deleting} onClick={handleDelete}>
              Confirm
            </Button>
          </div>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDelete}
            className="text-stone-500 hover:text-red-600 hover:bg-red-50"
          >
            <Trash2 size={13} />
          </Button>
        )}
      </div>
    </Card>
  )
}

export { DocumentCard }
export type { Document, DocumentCardProps }
