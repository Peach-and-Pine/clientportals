'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  FolderOpen,
  Store,
  Settings,
  ChevronRight,
} from 'lucide-react'

const navItems = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
  },
  {
    label: 'Projects',
    href: '/projects',
    icon: FolderOpen,
  },
  {
    label: 'Vendors',
    href: '/vendors',
    icon: Store,
  },
]

const settingsItems = [
  {
    label: 'Settings',
    href: '/settings',
    icon: Settings,
  },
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
          <span className="text-white font-bold text-xs tracking-wide">SO</span>
        </div>
        <span className="font-semibold text-stone-900 text-sm tracking-tight">Studio OS</span>
      </div>

      {/* Main nav */}
      <nav className="flex-1 p-2 space-y-0.5">
        {navItems.map((item) => {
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
      </nav>

      {/* Future sections placeholder */}
      <div className="px-4 pb-2">
        <p className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider mb-1">
          Coming soon
        </p>
        {['Proposals', 'Purchase Orders', 'Financials'].map((label) => (
          <div
            key={label}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-stone-300 cursor-not-allowed select-none"
          >
            <ChevronRight className="w-3 h-3" />
            {label}
          </div>
        ))}
      </div>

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
