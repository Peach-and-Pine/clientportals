'use client'

import { useState } from 'react'
import { Eye, EyeOff, ExternalLink, CheckCircle2, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

interface NewConnectionFormProps {
  onSuccess?: (connection: unknown) => void
  onCancel?: () => void
}

function NewConnectionForm({ onSuccess, onCancel }: NewConnectionFormProps) {
  const [name, setName] = useState('')
  const [accessToken, setAccessToken] = useState('')
  const [showToken, setShowToken] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const [nameError, setNameError] = useState<string | undefined>()
  const [tokenError, setTokenError] = useState<string | undefined>()

  function validate(): boolean {
    let valid = true
    if (!name.trim()) {
      setNameError('Connection name is required')
      valid = false
    } else {
      setNameError(undefined)
    }
    if (!accessToken.trim()) {
      setTokenError('Personal access token is required')
      valid = false
    } else if (!accessToken.startsWith('pat')) {
      setTokenError('Token should start with "pat"')
      valid = false
    } else {
      setTokenError(undefined)
    }
    return valid
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/connections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), accessToken: accessToken.trim() }),
      })

      const data = await res.json().catch(() => ({}))

      if (!res.ok) {
        throw new Error(data.error ?? `Request failed (${res.status})`)
      }

      setSuccess(true)
      onSuccess?.(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center py-10 px-6 text-center gap-3">
        <div className="flex items-center justify-center w-12 h-12 rounded-full bg-green-50">
          <CheckCircle2 size={24} className="text-green-600" />
        </div>
        <div>
          <p className="text-sm font-semibold text-stone-900">Connection created</p>
          <p className="text-xs text-stone-500 mt-1">
            <span className="font-medium text-stone-700">{name}</span> is now connected.
          </p>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {/* Instruction banner */}
      <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
        <p className="text-xs text-blue-800 leading-relaxed">
          Create a Personal Access Token at{' '}
          <a
            href="https://airtable.com/account"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 font-medium underline underline-offset-2 hover:text-blue-900"
          >
            airtable.com/account
            <ExternalLink size={11} className="shrink-0" />
          </a>{' '}
          with the scopes{' '}
          <code className="rounded bg-blue-100 px-1 py-0.5 font-mono text-[11px]">
            schema.bases:read
          </code>{' '}
          and{' '}
          <code className="rounded bg-blue-100 px-1 py-0.5 font-mono text-[11px]">
            data.records:read
          </code>
          .
        </p>
      </div>

      <Input
        label="Connection Name"
        placeholder="e.g. My Airtable Workspace"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={nameError}
        autoFocus
        disabled={loading}
      />

      <div className="w-full">
        <Input
          label="Personal Access Token"
          type={showToken ? 'text' : 'password'}
          placeholder="pat••••••••••••••••"
          value={accessToken}
          onChange={(e) => setAccessToken(e.target.value)}
          error={tokenError}
          disabled={loading}
          rightIcon={
            <button
              type="button"
              onClick={() => setShowToken((v) => !v)}
              className="text-stone-400 hover:text-stone-600 transition-colors"
              tabIndex={-1}
              aria-label={showToken ? 'Hide token' : 'Show token'}
            >
              {showToken ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          }
        />
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">
          <AlertTriangle size={13} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex items-center justify-end gap-2 pt-1">
        {onCancel && (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="primary" size="sm" loading={loading}>
          Connect Airtable
        </Button>
      </div>
    </form>
  )
}

export { NewConnectionForm }
export type { NewConnectionFormProps }
