import { useState } from 'react'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { ChevronDown, ChevronUp } from 'lucide-react'

interface JobTemplate {
  name: string
}

interface Job {
  id: string
  airtable_record_name: string | null
  status: string
  created_at: string
  started_at: string | null
  completed_at: string | null
  error_message: string | null
  retry_count: number
  template: JobTemplate
}

interface JobRowProps {
  job: Job
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatDuration(startedAt: string | null, completedAt: string | null): string {
  if (!startedAt || !completedAt) return '—'
  const ms = new Date(completedAt).getTime() - new Date(startedAt).getTime()
  if (ms < 0) return '—'
  const seconds = ms / 1000
  if (seconds < 60) return `${seconds.toFixed(1)}s`
  const minutes = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${minutes}m ${secs}s`
}

function JobRow({ job }: JobRowProps) {
  const [errorExpanded, setErrorExpanded] = useState(false)
  const hasError = Boolean(job.error_message)
  const errorTruncated =
    job.error_message && job.error_message.length > 50
      ? job.error_message.slice(0, 50) + '…'
      : job.error_message

  return (
    <tr className="group border-b border-stone-100 hover:bg-stone-50 transition-colors">
      {/* Record Name */}
      <td className="px-4 py-3">
        <span className="text-sm font-medium text-stone-900 block truncate max-w-[200px]">
          {job.airtable_record_name || <span className="text-stone-400 italic">Untitled</span>}
        </span>
        {job.retry_count > 0 && (
          <span className="text-xs text-amber-600 mt-0.5 block">
            {job.retry_count} retr{job.retry_count === 1 ? 'y' : 'ies'}
          </span>
        )}
      </td>

      {/* Template */}
      <td className="px-4 py-3">
        <span className="text-sm text-stone-700 truncate block max-w-[160px]">
          {job.template.name}
        </span>
      </td>

      {/* Status */}
      <td className="px-4 py-3">
        <StatusBadge status={job.status} />
      </td>

      {/* Duration */}
      <td className="px-4 py-3">
        <span className="text-sm text-stone-500 tabular-nums">
          {formatDuration(job.started_at, job.completed_at)}
        </span>
      </td>

      {/* Created */}
      <td className="px-4 py-3">
        <span className="text-xs text-stone-500 whitespace-nowrap">
          {formatDate(job.created_at)}
        </span>
      </td>

      {/* Error */}
      <td className="px-4 py-3 max-w-[240px]">
        {hasError ? (
          <div>
            <div className="flex items-start gap-1.5">
              <span
                className="text-xs text-red-600 leading-relaxed"
                title={job.error_message ?? undefined}
              >
                {errorExpanded ? job.error_message : errorTruncated}
              </span>
              {job.error_message && job.error_message.length > 50 && (
                <button
                  type="button"
                  onClick={() => setErrorExpanded((v) => !v)}
                  className="shrink-0 text-stone-400 hover:text-stone-600 transition-colors mt-0.5"
                  aria-label={errorExpanded ? 'Collapse error' : 'Expand error'}
                >
                  {errorExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>
              )}
            </div>
          </div>
        ) : (
          <span className="text-xs text-stone-300">—</span>
        )}
      </td>
    </tr>
  )
}

export { JobRow }
export type { Job, JobRowProps }
