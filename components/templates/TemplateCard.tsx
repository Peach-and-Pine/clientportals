'use client'

import { useState } from 'react'
import Link from 'next/link'
import { FileText, Pencil, GitBranch, Trash2, AlertTriangle, Calendar, FileType } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'

interface Template {
  id: string
  name: string
  description: string | null
  template_type: 'html' | 'visual' | string
  paper_size: string
  created_at: string
  is_active: boolean
}

interface TemplateCardProps {
  template: Template
  onDelete?: () => void
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function TemplateCard({ template, onDelete }: TemplateCardProps) {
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
      const res = await fetch(`/api/templates/${template.id}`, { method: 'DELETE' })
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

  const typeBadge =
    template.template_type === 'html' ? (
      <Badge variant="info">HTML</Badge>
    ) : (
      <Badge variant="default">Visual</Badge>
    )

  return (
    <Card className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-stone-100 shrink-0 mt-0.5">
          <FileText size={16} className="text-stone-600" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-semibold text-stone-900 truncate">{template.name}</p>
            {!template.is_active && (
              <Badge variant="muted">Inactive</Badge>
            )}
          </div>
          {template.description && (
            <p className="text-xs text-stone-500 mt-0.5 line-clamp-2 leading-relaxed">
              {template.description}
            </p>
          )}
        </div>
      </div>

      {/* Meta */}
      <div className="flex items-center gap-3 flex-wrap">
        {typeBadge}
        <span className="flex items-center gap-1 text-xs text-stone-500">
          <FileType size={11} />
          {template.paper_size}
        </span>
        <span className="flex items-center gap-1 text-xs text-stone-500">
          <Calendar size={11} />
          {formatDate(template.created_at)}
        </span>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
          <AlertTriangle size={12} className="shrink-0" />
          {error}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1 border-t border-stone-100">
        <Link href={`/templates/${template.id}`}>
          <Button variant="secondary" size="sm">
            <Pencil size={12} />
            Edit
          </Button>
        </Link>
        <Link href={`/templates/${template.id}/mapping`}>
          <Button variant="secondary" size="sm">
            <GitBranch size={12} />
            Map Fields
          </Button>
        </Link>

        <div className="ml-auto flex items-center gap-1.5">
          {confirming ? (
            <>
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
            </>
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
      </div>
    </Card>
  )
}

export { TemplateCard }
export type { Template, TemplateCardProps }
