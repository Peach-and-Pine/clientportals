import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { NewConnectionForm } from '@/components/connections/NewConnectionForm'

export const metadata = { title: 'New Connection — AirPDF' }

export default function NewConnectionPage() {
  return (
    <div className="p-8 max-w-xl">
      {/* Back link */}
      <Link
        href="/connections"
        className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-700 transition-colors mb-6"
      >
        <ChevronLeft size={15} />
        Back to Connections
      </Link>

      <PageHeader
        title="New Connection"
        description="Connect an Airtable workspace using a Personal Access Token."
      />

      <Card>
        <NewConnectionForm />
      </Card>
    </div>
  )
}
