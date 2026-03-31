import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/supabase/helpers'
import { Zap } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState } from '@/components/ui/EmptyState'
import { JobRow } from '@/components/jobs/JobRow'

export const metadata = { title: 'Jobs — AirPDF' }

type JobRowData = {
  id: string
  airtable_record_name: string | null
  status: string
  created_at: string
  started_at: string | null
  completed_at: string | null
  error_message: string | null
  retry_count: number
  document_templates: { name: string } | null
}

export default async function JobsPage() {
  const supabase = await createClient()
  const auth = await getAuthContext(supabase)
  if (!auth) redirect('/login')

  const { data } = await supabase
    .from('generation_jobs')
    .select('id, airtable_record_name, status, created_at, started_at, completed_at, error_message, retry_count, document_templates(name)')
    .eq('company_id', auth.companyId)
    .order('created_at', { ascending: false })
    .limit(100)

  const jobs = (data ?? []) as unknown as JobRowData[]

  const counts = {
    all: jobs.length,
    completed: jobs.filter((j) => j.status === 'completed').length,
    failed: jobs.filter((j) => j.status === 'failed').length,
    pending: jobs.filter((j) => j.status === 'pending' || j.status === 'processing').length,
  }

  return (
    <div className="p-8 max-w-5xl">
      <PageHeader
        title="Generation Jobs"
        description="Track the status of your PDF generation requests."
      />

      {jobs.length > 0 && (
        <div className="flex items-center gap-3 mb-6">
          {[
            { label: 'All', count: counts.all, color: 'text-stone-700 bg-stone-100' },
            { label: 'Completed', count: counts.completed, color: 'text-green-700 bg-green-100' },
            { label: 'Failed', count: counts.failed, color: 'text-red-700 bg-red-100' },
            { label: 'In progress', count: counts.pending, color: 'text-blue-700 bg-blue-100' },
          ].map((s) => (
            <span
              key={s.label}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${s.color}`}
            >
              {s.label}
              <span className="font-bold">{s.count}</span>
            </span>
          ))}
        </div>
      )}

      {jobs.length === 0 ? (
        <EmptyState
          icon={Zap}
          title="No jobs yet"
          description="Generation jobs appear here when you generate PDFs from templates."
          action={{ label: 'View Templates', href: '/templates' }}
        />
      ) : (
        <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
          <div className="grid grid-cols-[2fr_1.5fr_1fr_1fr_1fr] gap-4 px-4 py-3 border-b border-stone-100 bg-stone-50">
            {['Record', 'Template', 'Status', 'Duration', 'Created'].map((h) => (
              <span key={h} className="text-xs font-semibold text-stone-500 uppercase tracking-wide">
                {h}
              </span>
            ))}
          </div>
          <div className="divide-y divide-stone-100">
            {jobs.map((job) => {
              const templateName = Array.isArray(job.document_templates)
                ? (job.document_templates[0] as { name: string } | undefined)?.name
                : job.document_templates?.name

              return (
                <JobRow
                  key={job.id}
                  job={{
                    id: job.id,
                    airtable_record_name: job.airtable_record_name,
                    status: job.status,
                    created_at: job.created_at,
                    started_at: job.started_at,
                    completed_at: job.completed_at,
                    error_message: job.error_message,
                    retry_count: job.retry_count,
                    template: { name: templateName ?? 'Template' },
                  }}
                />
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
