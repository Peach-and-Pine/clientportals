import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/supabase/helpers'
import { ScrollText } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState } from '@/components/ui/EmptyState'
import { DocumentCard } from '@/components/documents/DocumentCard'

export const metadata = { title: 'Documents — AirPDF' }

type DocumentRow = {
  id: string
  airtable_record_name: string | null
  file_name: string
  public_url: string | null
  file_size_bytes: number | null
  page_count: number | null
  written_back_to_airtable: boolean
  created_at: string
  document_templates: { name: string } | null
}

function formatBytes(bytes: number | null): string {
  if (!bytes) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getThisWeekStart(): string {
  const d = new Date()
  d.setDate(d.getDate() - d.getDay())
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

export default async function DocumentsPage() {
  const supabase = await createClient()
  const auth = await getAuthContext(supabase)
  if (!auth) redirect('/login')

  const { data } = await supabase
    .from('generated_documents')
    .select('id, airtable_record_name, file_name, public_url, file_size_bytes, page_count, written_back_to_airtable, created_at, document_templates(name)')
    .eq('company_id', auth.companyId)
    .order('created_at', { ascending: false })
    .limit(100)

  const documents = (data ?? []) as unknown as DocumentRow[]

  const totalCount = documents.length
  const weekStart = getThisWeekStart()
  const thisWeekCount = documents.filter((d) => d.created_at > weekStart).length
  const totalBytes = documents.reduce((sum, d) => sum + (d.file_size_bytes ?? 0), 0)

  return (
    <div className="p-8 max-w-5xl">
      <PageHeader
        title="Generated Documents"
        description="All PDFs generated from your Airtable records."
      />

      {totalCount > 0 && (
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Total Documents', value: totalCount.toString() },
            { label: 'This Week', value: thisWeekCount.toString() },
            { label: 'Total Size', value: formatBytes(totalBytes) },
          ].map((stat) => (
            <div key={stat.label} className="bg-white rounded-xl border border-stone-200 px-5 py-4">
              <p className="text-2xl font-semibold text-stone-900 tracking-tight">{stat.value}</p>
              <p className="text-xs text-stone-500 mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>
      )}

      {documents.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No documents yet"
          description="Generate your first PDF from a template to see it here."
          action={{ label: 'View Templates', href: '/templates' }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {documents.map((doc) => {
            const templateName = Array.isArray(doc.document_templates)
              ? (doc.document_templates[0] as { name: string } | undefined)?.name
              : doc.document_templates?.name

            return (
              <DocumentCard
                key={doc.id}
                document={{
                  id: doc.id,
                  airtable_record_name: doc.airtable_record_name,
                  file_name: doc.file_name,
                  public_url: doc.public_url,
                  file_size_bytes: doc.file_size_bytes,
                  page_count: doc.page_count,
                  written_back_to_airtable: doc.written_back_to_airtable,
                  created_at: doc.created_at,
                  template: { name: templateName ?? 'Template' },
                }}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
