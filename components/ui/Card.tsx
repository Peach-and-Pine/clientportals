import { HTMLAttributes } from 'react'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  className?: string
  padding?: boolean
  hoverable?: boolean
}

function Card({ children, className = '', padding = true, hoverable = false, ...props }: CardProps) {
  return (
    <div
      className={[
        'bg-white border border-stone-200 rounded-xl',
        padding ? 'p-5' : '',
        hoverable
          ? 'transition-all duration-150 hover:shadow-md hover:border-stone-300 cursor-pointer'
          : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </div>
  )
}

export { Card }
export type { CardProps }
