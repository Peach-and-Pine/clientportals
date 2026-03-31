'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Plug,
  FileText,
  ScrollText,
  Briefcase,
  Settings,
  ChevronRight,
  Zap,
} from 'lucide-react'

const navGroups = [
  {
    label: null,
    items: [
      { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    ],
  },
  {
    label: 'PDF Generator',
    items: [
      { label: 'Connections', href: '/connections', icon: Plug },
      { label: 'Templates', href: '/templates', icon: FileText },
      { label: 'Documents', href: '/documents', icon: ScrollText },
      { label: 'Jobs', href: '/jobs', icon: Zap },
    ],
  },
  {
    label: 'Studio OS',
    items: [
      { label: 'Projects', href: '/projects', icon: Briefcase },
    ],
  },
]

const settingsItems = [
  { label: 'Settings', href: '/settings', icon: Settings },
]

export function Sidebar() {
  const pathname = usePathname()

  function isActive(href: string) {
    if (href === '/dashboard') return pathname === '/dashboard'
    return pathname.startsWith(href)
  }

  return (
    <aside className="w-56 shrink-0 flex flex-col bg-white border-r border-stone-200 min-h-screen">

      {/* Brand */}
      <div className="flex items-center gap-2.5 px-4 h-14 border-b border-stone-200">
        <div className="flex items-center justify-center w-7 h-7 bg-stone-900 rounded-md">
          <span className="text-white font-bold text-xs tracking-wide">AP</span>
        </div>
        <div className="flex flex-col leading-tight">
          <span className="font-semibold text-stone-900 text-sm tracking-tight">AirPDF</span>
          <span className="text-[10px] text-stone-400 tracking-tight">Airtable → PDF</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-2 space-y-4 overflow-y-auto">
        {navGroups.map((group) => (
          <div key={group.label ?? 'root'}>
            {group.label && (
              <p className="px-3 mb-1 text-[10px] font-semibold text-stone-400 uppercase tracking-wider">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon
                const active = isActive(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`
                      flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                      ${active
                        ? 'bg-stone-100 text-stone-900'
                        : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'
                      }
                    `}
                  >
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={active ? 2 : 1.5} />
                    {item.label}
                  </Link>
                )
              })}
            </div>
          </div>
        ))}

        {/* Scaffolded future items */}
        <div>
          <p className="px-3 mb-1 text-[10px] font-semibold text-stone-300 uppercase tracking-wider">
            Coming soon
          </p>
          {['Batch Jobs', 'Webhooks', 'API Keys'].map((label) => (
            <div
              key={label}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-stone-300 cursor-not-allowed select-none"
            >
              <ChevronRight className="w-3 h-3" />
              {label}
            </div>
          ))}
        </div>
      </nav>

      {/* Settings */}
      <div className="p-2 border-t border-stone-200">
        {settingsItems.map((item) => {
          const Icon = item.icon
          const active = isActive(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`
                flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                ${active
                  ? 'bg-stone-100 text-stone-900'
                  : 'text-stone-600 hover:bg-stone-50 hover:text-stone-900'
                }
              `}
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={active ? 2 : 1.5} />
              {item.label}
            </Link>
          )
        })}
      </div>

    </aside>
  )
}
