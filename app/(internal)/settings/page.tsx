'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { LogOut, AlertTriangle } from 'lucide-react'

export const metadata = { title: 'Settings — AirPDF' }

export default function SettingsPage() {
  const router = useRouter()
  const [signingOut, setSigningOut] = useState(false)

  async function handleSignOut() {
    setSigningOut(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.refresh()
    router.push('/login')
  }

  return (
    <div className="p-8 max-w-2xl">
      <PageHeader
        title="Settings"
        description="Manage your account and workspace preferences."
      />

      {/* API Keys scaffold */}
      <div className="space-y-6">
        <section className="bg-white rounded-xl border border-stone-200 p-6">
          <h2 className="text-sm font-semibold text-stone-900 mb-1">API &amp; Webhooks</h2>
          <p className="text-xs text-stone-500 mb-4">
            Programmatic access and webhook endpoints — coming in a future release.
          </p>
          <div className="rounded-lg border border-dashed border-stone-200 px-4 py-3 text-xs text-stone-400">
            API key management, webhook configuration, and Zapier/Make integration will be
            available here.
          </div>
        </section>

        <section className="bg-white rounded-xl border border-stone-200 p-6">
          <h2 className="text-sm font-semibold text-stone-900 mb-1">Branding</h2>
          <p className="text-xs text-stone-500 mb-4">
            Default logo and brand colors applied to new templates.
          </p>
          <div className="space-y-4">
            <Input
              label="Company Name"
              placeholder="Acme Corp"
              disabled
            />
            <Input
              label="Logo URL"
              placeholder="https://yourcompany.com/logo.png"
              disabled
            />
            <Input
              label="Primary Color"
              placeholder="#1c1917"
              disabled
            />
            <p className="text-xs text-stone-400">
              Branding configuration will be available in a future release.
            </p>
          </div>
        </section>

        {/* Danger zone */}
        <section className="bg-white rounded-xl border border-stone-200 p-6">
          <h2 className="text-sm font-semibold text-stone-900 mb-4 flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-red-400" />
            Account
          </h2>
          <Button
            variant="danger"
            size="sm"
            loading={signingOut}
            onClick={handleSignOut}
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </Button>
        </section>
      </div>
    </div>
  )
}
