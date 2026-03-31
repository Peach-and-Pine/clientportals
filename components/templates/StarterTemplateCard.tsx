'use client'

import { FileText, CheckCircle2 } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'

interface StarterTemplate {
  id: string
  name: string
  description: string
  category: string
}

interface StarterTemplateCardProps {
  template: StarterTemplate
  isSelected?: boolean
  onClick?: () => void
}

const categoryVariantMap: Record<string, 'info' | 'success' | 'warning' | 'default' | 'muted'> = {
  Invoice: 'success',
  Contract: 'info',
  Report: 'warning',
  Proposal: 'default',
  Receipt: 'success',
  Letter: 'muted',
  Quote: 'warning',
}

function StarterTemplateCard({ template, isSelected = false, onClick }: StarterTemplateCardProps) {
  const categoryVariant = categoryVariantMap[template.category] ?? 'default'

  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'w-full text-left rounded-xl border p-4 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:ring-offset-2',
        isSelected
          ? 'border-stone-900 bg-stone-900 shadow-sm'
          : 'border-stone-200 bg-white hover:border-stone-300 hover:shadow-sm',
      ].join(' ')}
    >
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div
          className={[
            'flex items-center justify-center w-9 h-9 rounded-lg shrink-0',
            isSelected ? 'bg-white/10' : 'bg-stone-100',
          ].join(' ')}
        >
          <FileText
            size={16}
            className={isSelected ? 'text-white' : 'text-stone-600'}
          />
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 mb-1">
            <p
              className={[
                'text-sm font-semibold truncate',
                isSelected ? 'text-white' : 'text-stone-900',
              ].join(' ')}
            >
              {template.name}
            </p>
            {isSelected && (
              <CheckCircle2 size={15} className="text-white shrink-0" />
            )}
          </div>

          <Badge variant={isSelected ? 'default' : categoryVariant} className={isSelected ? 'bg-white/15 text-white ring-white/20' : ''}>
            {template.category}
          </Badge>

          <p
            className={[
              'text-xs mt-2 leading-relaxed line-clamp-2',
              isSelected ? 'text-stone-300' : 'text-stone-500',
            ].join(' ')}
          >
            {template.description}
          </p>
        </div>
      </div>
    </button>
  )
}

export { StarterTemplateCard }
export type { StarterTemplate, StarterTemplateCardProps }
