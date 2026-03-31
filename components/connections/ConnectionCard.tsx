'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Plug, Clock, Trash2, LayoutTemplate, AlertTriangle } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'

interface Connection {
  id: string
  name: string
  workspace_name: string | null
  is_active: boolean
  last_synced_at: string | null
  created_at: string
}

interface ConnectionCardProps {
  connection: Connection
  onDelete?: () => void
}

function formatRelativeTime(dateStr: string | null): string {
  if (!dateStr) return 'Never'
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return new Date(dateStr).toLocaleDateString()
}

function ConnectionCard({ connection, onDelete }: ConnectionCardProps) {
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
      const res = await fetch(`/api/connections/${connection.id}`, { method: 'DELETE' })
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
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-stone-100 shrink-0">
            <Plug size={16} className="text-stone-600" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-stone-900 truncate">{connection.name}</p>
            <p className="text-xs text-stone-500 truncate">{connection.workspace_name}</p>
          </div>
        </div>
        <Badge variant={connection.is_active ? 'success' : 'muted'} dot className="shrink-0">
          {connection.is_active ? 'Active' : 'Inactive'}
        </Badge>
      </div>

      {/* Meta */}
      <div className="flex items-center gap-1.5 text-xs text-stone-500">
        <Clock size={12} className="shrink-0" />
        <span>Last synced: {formatRelativeTime(connection.last_synced_at)}</span>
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
        <Link href={`/connections/${connection.id}/templates`} className="flex-1">
          <Button variant="secondary" size="sm" className="w-full">
            <LayoutTemplate size={13} />
            View Templates
          </Button>
        </Link>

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
            <Button
              variant="danger"
              size="sm"
              loading={deleting}
              onClick={handleDelete}
            >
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

export { ConnectionCard }
export type { Connection, ConnectionCardProps }
