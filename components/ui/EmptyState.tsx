import { ComponentType } from 'react'
import Link from 'next/link'
import { Button } from './Button'

interface EmptyStateAction {
  label: string
  href?: string
  onClick?: () => void
}

interface EmptyStateProps {
  icon: ComponentType<{ size?: number; className?: string }>
  title: string
  description: string
  action?: EmptyStateAction
}

function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6">
      <div className="flex items-center justify-center w-14 h-14 rounded-xl bg-stone-100 mb-4">
        <Icon size={24} className="text-stone-400" />
      </div>
      <h3 className="text-sm font-semibold text-stone-900 mb-1">{title}</h3>
      <p className="text-sm text-stone-500 max-w-xs leading-relaxed mb-6">{description}</p>
      {action && (
        <>
          {action.href ? (
            <Link href={action.href}>
              <Button variant="primary" size="sm">
                {action.label}
              </Button>
            </Link>
          ) : (
            <Button variant="primary" size="sm" onClick={action.onClick}>
              {action.label}
            </Button>
          )}
        </>
      )}
    </div>
  )
}

export { EmptyState }
export type { EmptyStateProps, EmptyStateAction }
