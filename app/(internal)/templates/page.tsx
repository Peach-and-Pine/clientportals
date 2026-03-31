import { redirect } from 'next/navigation'
import Link from 'next/link'
import { FileText } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/supabase/helpers'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { TemplateCard } from '@/components/templates/TemplateCard'
import type { DocumentTemplate } from '@/lib/types/database'

export const metadata = { title: 'Templates — AirPDF' }

export default async function TemplatesPage() {
  const supabase = await createClient()
  const auth = await getAuthContext(supabase)
  if (!auth) redirect('/login')

  const { data } = await supabase
    .from('document_templates')
    .select('*')
    .eq('company_id', auth.companyId)
    .order('created_at', { ascending: false })

  const templates = (data ?? []) as DocumentTemplate[]

  return (
    <div className="p-8 max-w-5xl">
      <PageHeader
        title="Templates"
        description="Create and manage your document templates."
      >
        <Link href="/templates/new">
          <Button variant="primary" size="sm">
            New Template
          </Button>
        </Link>
      </PageHeader>

      {templates.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No templates yet"
          description="Create your first document template to start generating PDFs."
          action={{ label: 'New Template', href: '/templates/new' }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.map((template) => (
            <TemplateCard key={template.id} template={template} />
          ))}
        </div>
      )}
    </div>
  )
}
