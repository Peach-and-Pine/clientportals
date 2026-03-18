import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { FolderOpen, Store, Settings, ArrowRight } from 'lucide-react'

export const metadata = {
  title: 'Dashboard — Studio OS',
}

const quickLinks = [
  {
    label: 'Projects',
    description: 'View and manage all active projects.',
    href: '/projects',
    icon: FolderOpen,
  },
  {
    label: 'Vendors',
    description: 'Manage your vendor contacts and catalog.',
    href: '/vendors',
    icon: Store,
  },
  {
    label: 'Settings',
    description: 'Shipping presets, company settings, and more.',
    href: '/settings',
    icon: Settings,
  },
]

export default async function DashboardPage() {
  const supabase = await createClient()

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .single()

  const firstName = (profile as { full_name: string | null } | null)?.full_name?.split(' ')[0] ?? 'there'

  return (
    <div className="p-8 max-w-4xl">

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-stone-900 tracking-tight">
          Good morning, {firstName}
        </h1>
        <p className="text-stone-500 mt-1 text-sm">
          Welcome to Studio OS — your internal operations hub.
        </p>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {quickLinks.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group flex flex-col gap-3 bg-white rounded-xl border border-stone-200 p-5 hover:border-stone-300 hover:shadow-sm transition"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center justify-center w-9 h-9 bg-stone-100 rounded-lg">
                  <Icon className="w-4 h-4 text-stone-700" strokeWidth={1.5} />
                </div>
                <ArrowRight
                  className="w-4 h-4 text-stone-300 group-hover:text-stone-500 group-hover:translate-x-0.5 transition-transform"
                />
              </div>
              <div>
                <p className="text-sm font-medium text-stone-900">{item.label}</p>
                <p className="text-xs text-stone-500 mt-0.5 leading-relaxed">{item.description}</p>
              </div>
            </Link>
          )
        })}
      </div>

      {/* Coming soon section */}
      <div className="mt-8 rounded-xl border border-dashed border-stone-200 p-6">
        <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider mb-3">
          Coming in future builds
        </p>
        <div className="flex flex-wrap gap-2">
          {['Proposals', 'Purchase Orders', 'Financials', 'Client Portal', 'Contractor Portal'].map(
            (label) => (
              <span
                key={label}
                className="inline-flex items-center px-2.5 py-1 rounded-md bg-stone-50 border border-stone-200 text-xs text-stone-400"
              >
                {label}
              </span>
            )
          )}
        </div>
      </div>

    </div>
  )
}
