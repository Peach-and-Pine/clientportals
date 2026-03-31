'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ChevronLeft,
  Play,
  Save,
  Settings2,
  AlertTriangle,
  Loader2,
  ExternalLink,
} from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { TemplateEditor } from '@/components/templates/TemplateEditor'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Template {
  id: string
  name: string
  description: string | null
  html_content: string
  css_content: string
  header_html: string | null
  footer_html: string | null
  paper_size: string
  orientation: string
  margin_top: number
  margin_right: number
  margin_bottom: number
  margin_left: number
  connection_id: string | null
  airtable_base_id: string | null
  airtable_table_id: string | null
  writeback_enabled: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

// ─── Tab bar ──────────────────────────────────────────────────────────────────

function TabBar({ templateId, active }: { templateId: string; active: 'editor' | 'mapping' }) {
  const tabs = [
    { key: 'editor', label: 'Editor', href: `/templates/${templateId}` },
    { key: 'mapping', label: 'Field Mapping', href: `/templates/${templateId}/mapping` },
    { key: 'generate', label: 'Generate PDF', href: `/templates/${templateId}/generate` },
  ] as const

  return (
    <div className="flex items-center border-b border-stone-200 mb-6 gap-1">
      {tabs.map((tab) => {
        const isActive = tab.key === active
        return (
          <Link
            key={tab.key}
            href={tab.href}
            className={[
              'px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors',
              isActive
                ? 'border-stone-900 text-stone-900'
                : 'border-transparent text-stone-500 hover:text-stone-700 hover:border-stone-300',
            ].join(' ')}
          >
            {tab.label}
          </Link>
        )
      })}
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function TemplateEditorPage() {
  const params = useParams()
  const router = useRouter()
  const templateId = params.id as string

  const [template, setTemplate] = useState<Template | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)

  const fetchTemplate = useCallback(async () => {
    try {
      const res = await fetch(`/api/templates/${templateId}`)
      if (res.status === 404) {
        router.push('/templates')
        return
      }
      if (!res.ok) throw new Error('Failed to load template')
      const data = await res.json()
      setTemplate(data.template ?? data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load template')
    } finally {
      setLoading(false)
    }
  }, [templateId, router])

  useEffect(() => {
    fetchTemplate()
  }, [fetchTemplate])

  async function handleSave(editorData: {
    htmlContent: string
    cssContent: string
    headerHtml: string
    footerHtml: string
  }) {
    setSaveMessage(null)
    try {
      const res = await fetch(`/api/templates/${templateId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          htmlContent: editorData.htmlContent,
          cssContent: editorData.cssContent,
          headerHtml: editorData.headerHtml || null,
          footerHtml: editorData.footerHtml || null,
        }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error ?? 'Save failed')
      }
      const data = await res.json()
      setTemplate(data.template ?? data)
      setSaveMessage('Saved')
      setTimeout(() => setSaveMessage(null), 2500)
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : 'Save failed')
      throw err  // re-throw so TemplateEditor can show its own error state
    }
  }

  if (loading) {
    return (
      <div className="p-8 flex items-center gap-2 text-stone-500 text-sm">
        <Loader2 className="w-4 h-4 animate-spin" />
        Loading template…
      </div>
    )
  }

  if (error || !template) {
    return (
      <div className="p-8 max-w-xl">
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error ?? 'Template not found'}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Top section */}
      <div className="p-6 pb-0 shrink-0">
        <Link
          href="/templates"
          className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-700 transition-colors mb-4"
        >
          <ChevronLeft size={15} />
          Templates
        </Link>

        <div className="flex items-start justify-between mb-4">
          <PageHeader title={template.name} description={template.description ?? undefined} />
          <div className="flex items-center gap-2 shrink-0 ml-4 mt-1">
            {saveMessage && (
              <span
                className={`text-xs font-medium ${saveMessage === 'Saved' ? 'text-green-600' : 'text-red-600'}`}
              >
                {saveMessage}
              </span>
            )}
            <Link href={`/templates/${templateId}/generate`}>
              <Button variant="secondary" size="sm">
                <Play className="w-3.5 h-3.5" />
                Generate PDF
              </Button>
            </Link>
            <Link href={`/templates/${templateId}/mapping`}>
              <Button variant="ghost" size="sm">
                <Settings2 className="w-3.5 h-3.5" />
                Map Fields
              </Button>
            </Link>
          </div>
        </div>

        {/* Meta pills */}
        <div className="flex items-center gap-2 mb-4">
          <Badge variant="muted">{template.paper_size}</Badge>
          <Badge variant="muted">{template.orientation}</Badge>
          {template.writeback_enabled && <Badge variant="info">Write-back enabled</Badge>}
          {!template.airtable_table_id && (
            <span className="flex items-center gap-1 text-xs text-amber-600">
              <AlertTriangle className="w-3 h-3" />
              No Airtable table linked —{' '}
              <Link
                href={`/templates/${templateId}/mapping`}
                className="underline underline-offset-2"
              >
                configure
              </Link>
            </span>
          )}
        </div>

        <TabBar templateId={templateId} active="editor" />
      </div>

      {/* Editor — takes remaining height */}
      <div className="flex-1 overflow-hidden px-6 pb-6">
        <TemplateEditor
          templateId={templateId}
          initialHtml={template.html_content}
          initialCss={template.css_content}
          initialHeaderHtml={template.header_html ?? ''}
          initialFooterHtml={template.footer_html ?? ''}
          onSave={handleSave}
        />
      </div>
    </div>
  )
}
