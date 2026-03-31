import { Badge, BadgeVariant } from './Badge'

type JobStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled' | string

interface StatusBadgeProps {
  status: JobStatus
}

const statusConfig: Record<string, { variant: BadgeVariant; label: string }> = {
  pending: { variant: 'info', label: 'Pending' },
  processing: { variant: 'warning', label: 'Processing' },
  completed: { variant: 'success', label: 'Completed' },
  failed: { variant: 'error', label: 'Failed' },
  cancelled: { variant: 'muted', label: 'Cancelled' },
}

function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status.toLowerCase()] ?? {
    variant: 'muted' as BadgeVariant,
    label: status,
  }

  return (
    <Badge variant={config.variant} dot>
      {config.label}
    </Badge>
  )
}

export { StatusBadge }
export type { StatusBadgeProps }
