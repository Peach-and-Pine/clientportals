import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Plug } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { getAuthContext } from '@/lib/supabase/helpers'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ConnectionCard } from '@/components/connections/ConnectionCard'
import type { AirtableConnection } from '@/lib/types/database'

export const metadata = { title: 'Connections — AirPDF' }

export default async function ConnectionsPage() {
  const supabase = await createClient()
  const auth = await getAuthContext(supabase)
  if (!auth) redirect('/login')

  const { data } = await supabase
    .from('airtable_connections')
    .select('*')
    .eq('company_id', auth.companyId)
    .order('created_at', { ascending: false })

  const connections = (data ?? []) as AirtableConnection[]

  return (
    <div className="p-8 max-w-5xl">
      <PageHeader
        title="Airtable Connections"
        description="Connect your Airtable workspaces to generate documents."
      >
        <Link href="/connections/new">
          <Button variant="primary" size="sm">
            Add Connection
          </Button>
        </Link>
      </PageHeader>

      {connections.length === 0 ? (
        <EmptyState
          icon={Plug}
          title="No connections yet"
          description="Add your first Airtable personal access token to get started."
          action={{ label: 'Add Connection', href: '/connections/new' }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {connections.map((connection) => (
            <ConnectionCard key={connection.id} connection={connection} />
          ))}
        </div>
      )}
    </div>
  )
}
