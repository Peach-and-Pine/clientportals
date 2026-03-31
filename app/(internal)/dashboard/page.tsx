import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/supabase/helpers'
import {
  Plug,
  FileText,
  ScrollText,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Plus,
} from 'lucide-react'

export const metadata = { title: 'Dashboard — AirPDF' }

function greeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

type RecentDoc = {
  id: string
  file_name: string
  airtable_record_name: string | null
  created_at: string
  document_templates: { name: string } | null
}

function StatCard({
  label, value, href, icon: Icon, danger,
}: {
  label: string; value: number | string; href: string; icon: React.ElementType; danger?: boolean
}) {
  return (
    <Link
      href={href}
      className="group bg-white rounded-xl border border-stone-200 p-5 hover:border-stone-300 hover:shadow-sm transition flex flex-col gap-3"
    >
      <div className="flex items-center justify-between">
        <div className={`flex items-center justify-center w-9 h-9 rounded-lg ${danger ? 'bg-red-50' : 'bg-stone-100'}`}>
          <Icon className={`w-4 h-4 ${danger ? 'text-red-500' : 'text-stone-700'}`} strokeWidth={1.5} />
        </div>
        <ArrowRight className="w-4 h-4 text-stone-300 group-hover:text-stone-500 group-hover:translate-x-0.5 transition-transform" />
      </div>
      <div>
        <p className={`text-2xl font-semibold tracking-tight ${danger && Number(value) > 0 ? 'text-red-600' : 'text-stone-900'}`}>
          {value}
        </p>
        <p className="text-xs text-stone-500 mt-0.5">{label}</p>
      </div>
    </Link>
  )
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const auth = await getAuthContext(supabase)
  if (!auth) redirect('/login')

  const firstName = auth.profile.full_name?.split(' ')[0] ?? 'there'

  const [
    { count: connectionCount },
    { count: templateCount },
    { count: documentCount },
    { count: failedJobCount },
    { data: recentData },
  ] = await Promise.all([
    supabase.from('airtable_connections').select('id', { count: 'exact', head: true }).eq('company_id', auth.companyId),
    supabase.from('document_templates').select('id', { count: 'exact', head: true }).eq('company_id', auth.companyId),
    supabase.from('generated_documents').select('id', { count: 'exact', head: true }).eq('company_id', auth.companyId),
    supabase.from('generation_jobs').select('id', { count: 'exact', head: true }).eq('company_id', auth.companyId).eq('status', 'failed'),
    supabase.from('generated_documents')
      .select('id, file_name, airtable_record_name, created_at, document_templates(name)')
      .eq('company_id', auth.companyId)
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  const recentDocuments = (recentData ?? []) as unknown as RecentDoc[]
  const hasConnection = (connectionCount ?? 0) > 0
  const hasTemplate = (templateCount ?? 0) > 0
  const hasDocument = (documentCount ?? 0) > 0

  const checklistItems = [
    { label: 'Account created', done: true },
    { label: 'Add an Airtable connection', done: hasConnection, href: '/connections/new' },
    { label: 'Create a document template', done: hasTemplate, href: hasConnection ? '/templates/new' : '/connections/new' },
    { label: 'Generate your first PDF', done: hasDocument, href: hasTemplate ? '/templates' : '/templates/new' },
  ]

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-stone-900 tracking-tight">
          {greeting()}, {firstName}
        </h1>
        <p className="text-stone-500 mt-1 text-sm">AirPDF — Airtable-to-PDF document generation.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <StatCard label="Connections" value={connectionCount ?? 0} href="/connections" icon={Plug} />
        <StatCard label="Templates" value={templateCount ?? 0} href="/templates" icon={FileText} />
        <StatCard label="Documents" value={documentCount ?? 0} href="/documents" icon={ScrollText} />
        <StatCard label="Failed Jobs" value={failedJobCount ?? 0} href="/jobs" icon={AlertCircle} danger />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-stone-200 p-5">
          <h2 className="text-sm font-semibold text-stone-900 mb-4">Getting started</h2>
          <ol className="space-y-3">
            {checklistItems.map((item) => (
              <li key={item.label} className="flex items-center gap-3">
                {item.done
                  ? <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  : <Circle className="w-4 h-4 text-stone-300 shrink-0" />
                }
                {item.done || !item.href
                  ? <span className={`text-sm ${item.done ? 'text-stone-400 line-through' : 'text-stone-700'}`}>{item.label}</span>
                  : <Link href={item.href} className="text-sm text-stone-700 hover:text-stone-900 underline underline-offset-2 decoration-stone-300">{item.label}</Link>
                }
              </li>
            ))}
          </ol>
        </div>

        <div className="bg-white rounded-xl border border-stone-200 p-5">
          <h2 className="text-sm font-semibold text-stone-900 mb-4">Quick actions</h2>
          <div className="space-y-2">
            {[
              { label: 'Add Airtable connection', href: '/connections/new', icon: Plug },
              { label: 'New template', href: '/templates/new', icon: FileText },
              { label: 'View documents', href: '/documents', icon: ScrollText },
            ].map((action) => {
              const Icon = action.icon
              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg border border-stone-200 hover:border-stone-300 hover:bg-stone-50 transition group text-sm text-stone-700"
                >
                  <Icon className="w-4 h-4 text-stone-500" strokeWidth={1.5} />
                  {action.label}
                  <Plus className="w-3.5 h-3.5 ml-auto text-stone-400 group-hover:text-stone-600" />
                </Link>
              )
            })}
          </div>
        </div>
      </div>

      {recentDocuments.length > 0 && (
        <div className="mt-6 bg-white rounded-xl border border-stone-200 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100">
            <h2 className="text-sm font-semibold text-stone-900">Recent documents</h2>
            <Link href="/documents" className="text-xs text-stone-500 hover:text-stone-700 transition-colors">View all →</Link>
          </div>
          <div className="divide-y divide-stone-100">
            {recentDocuments.map((doc) => {
              const templateName = Array.isArray(doc.document_templates)
                ? (doc.document_templates[0] as { name: string } | undefined)?.name
                : doc.document_templates?.name
              return (
                <div key={doc.id} className="flex items-center gap-3 px-5 py-3">
                  <ScrollText className="w-4 h-4 text-stone-400 shrink-0" strokeWidth={1.5} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-stone-900 truncate">{doc.airtable_record_name ?? doc.file_name}</p>
                    <p className="text-xs text-stone-500">{templateName ?? 'Template'}</p>
                  </div>
                  <span className="text-xs text-stone-400 shrink-0">{new Date(doc.created_at).toLocaleDateString()}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
