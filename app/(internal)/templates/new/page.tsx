'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, AlertTriangle, Loader2 } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { StarterTemplateCard } from '@/components/templates/StarterTemplateCard'

// ─── Local types ─────────────────────────────────────────────────────────────

interface Connection {
  id: string
  name: string
  workspace_name: string
}

interface AirtableBase {
  id: string
  name: string
}

interface AirtableTable {
  id: string
  name: string
}

const starters = [
  {
    id: 'proposal',
    name: 'Client Proposal',
    description: 'Professional proposal with cover, scope, and pricing',
    category: 'Proposal',
  },
  {
    id: 'invoice',
    name: 'Invoice',
    description: 'Clean invoice with line items and payment terms',
    category: 'Invoice',
  },
  {
    id: 'report',
    name: 'Report / Summary',
    description: 'Data summary report with key metrics and tables',
    category: 'Report',
  },
  {
    id: 'blank',
    name: 'Blank Template',
    description: 'Start from scratch with an empty HTML template',
    category: 'Letter',
  },
]

const TOTAL_STEPS = 4

// ─── Step progress indicator ─────────────────────────────────────────────────

function StepIndicator({ current }: { current: number }) {
  const steps = ['Connection', 'Base', 'Table', 'Template']
  return (
    <div className="flex items-center gap-0 mb-8">
      {steps.map((label, i) => {
        const step = i + 1
        const isActive = step === current
        const isDone = step < current
        return (
          <div key={step} className="flex items-center">
            <div className="flex flex-col items-center gap-1">
              <div
                className={[
                  'w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold border-2 transition-all',
                  isActive
                    ? 'border-stone-900 bg-stone-900 text-white'
                    : isDone
                    ? 'border-stone-900 bg-stone-900 text-white'
                    : 'border-stone-300 bg-white text-stone-400',
                ].join(' ')}
              >
                {isDone ? (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path
                      d="M2 6l3 3 5-5"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  step
                )}
              </div>
              <span
                className={[
                  'text-xs font-medium whitespace-nowrap',
                  isActive ? 'text-stone-900' : isDone ? 'text-stone-600' : 'text-stone-400',
                ].join(' ')}
              >
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                className={[
                  'h-0.5 w-12 mx-1 mb-4 transition-all',
                  isDone ? 'bg-stone-900' : 'bg-stone-200',
                ].join(' ')}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function NewTemplatePage() {
  const router = useRouter()

  const [step, setStep] = useState(1)

  // Step 1: Connection
  const [connections, setConnections] = useState<Connection[]>([])
  const [connectionsLoading, setConnectionsLoading] = useState(true)
  const [selectedConnectionId, setSelectedConnectionId] = useState('')

  // Step 2: Base
  const [bases, setBases] = useState<AirtableBase[]>([])
  const [basesLoading, setBasesLoading] = useState(false)
  const [selectedBaseId, setSelectedBaseId] = useState('')

  // Step 3: Table
  const [tables, setTables] = useState<AirtableTable[]>([])
  const [tablesLoading, setTablesLoading] = useState(false)
  const [selectedTableId, setSelectedTableId] = useState('')

  // Step 4: Template
  const [templateName, setTemplateName] = useState('')
  const [selectedStarterId, setSelectedStarterId] = useState('blank')

  // Shared
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Load connections on mount
  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/connections')
        if (!res.ok) throw new Error('Failed to load connections')
        const data = await res.json()
        setConnections(data.connections ?? data ?? [])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load connections')
      } finally {
        setConnectionsLoading(false)
      }
    }
    load()
  }, [])

  // Load bases when connection selected
  useEffect(() => {
    if (!selectedConnectionId) return
    setSelectedBaseId('')
    setBases([])
    setBasesLoading(true)
    setError(null)

    async function load() {
      try {
        const res = await fetch(`/api/airtable/bases?connectionId=${selectedConnectionId}`)
        if (!res.ok) throw new Error('Failed to load bases')
        const data = await res.json()
        setBases(data.bases ?? data ?? [])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load bases')
      } finally {
        setBasesLoading(false)
      }
    }
    load()
  }, [selectedConnectionId])

  // Load tables when base selected
  useEffect(() => {
    if (!selectedConnectionId || !selectedBaseId) return
    setSelectedTableId('')
    setTables([])
    setTablesLoading(true)
    setError(null)

    async function load() {
      try {
        const res = await fetch(
          `/api/airtable/tables?connectionId=${selectedConnectionId}&baseId=${selectedBaseId}`
        )
        if (!res.ok) throw new Error('Failed to load tables')
        const data = await res.json()
        setTables(data.tables ?? data ?? [])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load tables')
      } finally {
        setTablesLoading(false)
      }
    }
    load()
  }, [selectedConnectionId, selectedBaseId])

  function canAdvance() {
    if (step === 1) return !!selectedConnectionId
    if (step === 2) return !!selectedBaseId
    if (step === 3) return !!selectedTableId
    if (step === 4) return templateName.trim().length > 0
    return false
  }

  async function handleSubmit() {
    if (!canAdvance()) return
    setSubmitting(true)
    setError(null)

    try {
      const res = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: templateName.trim(),
          connectionId: selectedConnectionId,
          baseId: selectedBaseId,
          tableId: selectedTableId,
          starterTemplateId: selectedStarterId === 'blank' ? null : selectedStarterId,
          htmlContent: selectedStarterId === 'blank' ? '' : undefined,
          cssContent: selectedStarterId === 'blank' ? '' : undefined,
        }),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error ?? `Request failed (${res.status})`)
      }

      const data = await res.json()
      const newId = data.template?.id ?? data.id
      router.push(`/templates/${newId}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create template')
      setSubmitting(false)
    }
  }

  return (
    <div className="p-8 max-w-2xl">
      <Link
        href="/templates"
        className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-700 transition-colors mb-6"
      >
        <ChevronLeft size={15} />
        Back to Templates
      </Link>

      <PageHeader
        title="New Template"
        description="Connect an Airtable table and choose a starting layout."
      />

      <StepIndicator current={step} />

      <div className="bg-white rounded-xl border border-stone-200 p-6">
        {/* ── Step 1: Connection ── */}
        {step === 1 && (
          <div className="flex flex-col gap-5">
            <div>
              <h2 className="text-sm font-semibold text-stone-900 mb-0.5">Choose a Connection</h2>
              <p className="text-xs text-stone-500">Select the Airtable workspace to pull records from.</p>
            </div>

            {connectionsLoading ? (
              <div className="flex items-center gap-2 text-sm text-stone-500 py-4">
                <Loader2 size={15} className="animate-spin" />
                Loading connections…
              </div>
            ) : connections.length === 0 ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                No connections found.{' '}
                <Link href="/connections/new" className="font-medium underline underline-offset-2">
                  Add one first
                </Link>
                .
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {connections.map((conn) => (
                  <label
                    key={conn.id}
                    className={[
                      'flex items-center gap-3 rounded-lg border px-4 py-3 cursor-pointer transition-all',
                      selectedConnectionId === conn.id
                        ? 'border-stone-900 bg-stone-50'
                        : 'border-stone-200 bg-white hover:border-stone-300',
                    ].join(' ')}
                  >
                    <input
                      type="radio"
                      name="connection"
                      value={conn.id}
                      checked={selectedConnectionId === conn.id}
                      onChange={() => setSelectedConnectionId(conn.id)}
                      className="accent-stone-900"
                    />
                    <div>
                      <p className="text-sm font-medium text-stone-900">{conn.name}</p>
                      <p className="text-xs text-stone-500">{conn.workspace_name}</p>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Step 2: Base ── */}
        {step === 2 && (
          <div className="flex flex-col gap-5">
            <div>
              <h2 className="text-sm font-semibold text-stone-900 mb-0.5">Choose a Base</h2>
              <p className="text-xs text-stone-500">Select the Airtable base that contains your data.</p>
            </div>

            {basesLoading ? (
              <div className="flex items-center gap-2 text-sm text-stone-500 py-4">
                <Loader2 size={15} className="animate-spin" />
                Loading bases…
              </div>
            ) : (
              <Select
                label="Airtable Base"
                value={selectedBaseId}
                onChange={(e) => setSelectedBaseId(e.target.value)}
                options={[
                  { value: '', label: 'Select a base…' },
                  ...bases.map((b) => ({ value: b.id, label: b.name })),
                ]}
              />
            )}
          </div>
        )}

        {/* ── Step 3: Table ── */}
        {step === 3 && (
          <div className="flex flex-col gap-5">
            <div>
              <h2 className="text-sm font-semibold text-stone-900 mb-0.5">Choose a Table</h2>
              <p className="text-xs text-stone-500">Select the table whose records you will use to generate PDFs.</p>
            </div>

            {tablesLoading ? (
              <div className="flex items-center gap-2 text-sm text-stone-500 py-4">
                <Loader2 size={15} className="animate-spin" />
                Loading tables…
              </div>
            ) : (
              <Select
                label="Airtable Table"
                value={selectedTableId}
                onChange={(e) => setSelectedTableId(e.target.value)}
                options={[
                  { value: '', label: 'Select a table…' },
                  ...tables.map((t) => ({ value: t.id, label: t.name })),
                ]}
              />
            )}
          </div>
        )}

        {/* ── Step 4: Name + Starter ── */}
        {step === 4 && (
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="text-sm font-semibold text-stone-900 mb-0.5">Name & Starting Layout</h2>
              <p className="text-xs text-stone-500">Give your template a name and pick a layout to start from.</p>
            </div>

            <Input
              label="Template Name"
              placeholder="e.g. Client Invoice 2025"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              autoFocus
            />

            <div>
              <p className="text-xs font-medium text-stone-700 mb-2">Starting Layout</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {starters.map((starter) => (
                  <StarterTemplateCard
                    key={starter.id}
                    template={starter}
                    isSelected={selectedStarterId === starter.id}
                    onClick={() => setSelectedStarterId(starter.id)}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700 mt-4">
            <AlertTriangle size={13} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between mt-6 pt-5 border-t border-stone-100">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setError(null)
              setStep((s) => s - 1)
            }}
            disabled={step === 1}
          >
            <ChevronLeft size={14} />
            Back
          </Button>

          {step < TOTAL_STEPS ? (
            <Button
              variant="primary"
              size="sm"
              disabled={!canAdvance()}
              onClick={() => {
                setError(null)
                setStep((s) => s + 1)
              }}
            >
              Next
              <ChevronRight size={14} />
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              disabled={!canAdvance()}
              loading={submitting}
              onClick={handleSubmit}
            >
              Create Template
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
