import type {
  AirtableBase,
  AirtableTable,
  AirtableRecord,
  AirtableFieldValue,
  AirtableField,
  AirtableAttachment,
  AirtableCollaborator,
  AirtableSelectOption,
  FieldFormatRule,
  ListBasesResponse,
  GetBaseSchemaResponse,
  ListRecordsResponse,
} from '@/lib/types/airtable'

const AIRTABLE_API_BASE = 'https://api.airtable.com'

// ---------------------------------------------------------------------------
// Internal fetch helper
// ---------------------------------------------------------------------------

async function airtableFetch<T>(
  token: string,
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${AIRTABLE_API_BASE}${path}`
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers ?? {}),
    },
  })

  if (!res.ok) {
    let detail = ''
    try {
      const body = (await res.json()) as { error?: { message?: string; type?: string } }
      detail = body?.error?.message ?? body?.error?.type ?? ''
    } catch {
      // ignore parse errors
    }
    throw new Error(
      `Airtable API error ${res.status} on ${options.method ?? 'GET'} ${path}${detail ? `: ${detail}` : ''}`
    )
  }

  return res.json() as Promise<T>
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * List all bases the token has access to. Handles pagination automatically.
 */
export async function listBases(token: string): Promise<AirtableBase[]> {
  const bases: AirtableBase[] = []
  let offset: string | undefined

  do {
    const params = new URLSearchParams()
    if (offset) params.set('offset', offset)
    const qs = params.toString() ? `?${params.toString()}` : ''
    const data = await airtableFetch<ListBasesResponse>(token, `/v0/meta/bases${qs}`)
    bases.push(...data.bases)
    offset = data.offset
  } while (offset)

  return bases
}

/**
 * Fetch full schema (tables, fields, views) for a base.
 */
export async function getBaseSchema(
  token: string,
  baseId: string
): Promise<AirtableTable[]> {
  const data = await airtableFetch<GetBaseSchemaResponse>(
    token,
    `/v0/meta/bases/${baseId}/tables`
  )
  return data.tables
}

/**
 * List records from a table. Handles pagination automatically.
 */
export async function listRecords(
  token: string,
  baseId: string,
  tableId: string,
  options?: {
    viewId?: string
    maxRecords?: number
    filterByFormula?: string
  }
): Promise<AirtableRecord[]> {
  const records: AirtableRecord[] = []
  let offset: string | undefined

  do {
    const params = new URLSearchParams()
    if (options?.viewId) params.set('view', options.viewId)
    if (options?.filterByFormula) params.set('filterByFormula', options.filterByFormula)
    if (offset) params.set('offset', offset)
    // Airtable max per page is 100; we respect caller's maxRecords
    const remaining = options?.maxRecords ? options.maxRecords - records.length : undefined
    if (remaining !== undefined) {
      params.set('pageSize', String(Math.min(remaining, 100)))
    } else {
      params.set('pageSize', '100')
    }

    const qs = params.toString() ? `?${params.toString()}` : ''
    const data = await airtableFetch<ListRecordsResponse>(
      token,
      `/v0/${baseId}/${tableId}${qs}`
    )
    records.push(...data.records)
    offset = data.offset

    if (options?.maxRecords && records.length >= options.maxRecords) break
  } while (offset)

  return options?.maxRecords ? records.slice(0, options.maxRecords) : records
}

/**
 * Fetch a single record by ID.
 */
export async function getRecord(
  token: string,
  baseId: string,
  tableId: string,
  recordId: string
): Promise<AirtableRecord> {
  return airtableFetch<AirtableRecord>(token, `/v0/${baseId}/${tableId}/${recordId}`)
}

/**
 * Update fields on a record (PATCH — only specified fields are changed).
 */
export async function updateRecord(
  token: string,
  baseId: string,
  tableId: string,
  recordId: string,
  fields: Record<string, AirtableFieldValue>
): Promise<AirtableRecord> {
  return airtableFetch<AirtableRecord>(token, `/v0/${baseId}/${tableId}/${recordId}`, {
    method: 'PATCH',
    body: JSON.stringify({ fields }),
  })
}

// ---------------------------------------------------------------------------
// Field value formatter
// ---------------------------------------------------------------------------

/**
 * Convert an Airtable field value to a human-readable string suitable for
 * injection into a PDF template. An optional FieldFormatRule lets callers
 * override how the value is rendered.
 */
export function formatFieldValue(
  value: AirtableFieldValue,
  field: AirtableField,
  rule?: FieldFormatRule
): string {
  if (value === null || value === undefined) return ''

  // Determine effective type
  const ruleType = rule?.type

  // ── Boolean / Checkbox ──────────────────────────────────────────────────
  if (typeof value === 'boolean' || ruleType === 'boolean') {
    const boolVal = typeof value === 'boolean' ? value : Boolean(value)
    return boolVal ? (rule?.trueLabel ?? 'Yes') : (rule?.falseLabel ?? 'No')
  }

  // ── Number variants ─────────────────────────────────────────────────────
  if (typeof value === 'number') {
    if (ruleType === 'currency') {
      return formatAsCurrency(value, rule?.currency ?? 'USD', rule?.decimalPlaces ?? 2)
    }
    if (ruleType === 'percent' || field.type === 'percent') {
      const decimals = rule?.decimalPlaces ?? 1
      return `${(value * 100).toFixed(decimals)}%`
    }
    if (ruleType === 'number' || ruleType === undefined) {
      const decimals = rule?.decimalPlaces
      return decimals !== undefined ? value.toFixed(decimals) : String(value)
    }
    return String(value)
  }

  // ── String ──────────────────────────────────────────────────────────────
  if (typeof value === 'string') {
    if (ruleType === 'date' || field.type === 'date') {
      return formatDate(value, rule?.dateFormat ?? 'MM/DD/YYYY')
    }
    if (ruleType === 'datetime' || field.type === 'dateTime') {
      return formatDate(value, rule?.dateFormat ?? 'MM/DD/YYYY h:mm A')
    }
    return value
  }

  // ── Arrays ──────────────────────────────────────────────────────────────
  if (Array.isArray(value)) {
    if (value.length === 0) return ''

    const first = value[0]

    // multipleAttachments → return filename(s) or first URL
    if (isAttachment(first)) {
      const attachments = value as AirtableAttachment[]
      return attachments.map((a) => a.filename).join(rule?.separator ?? ', ')
    }

    // multipleCollaborators
    if (isCollaborator(first)) {
      const collabs = value as AirtableCollaborator[]
      return collabs.map((c) => c.name).join(rule?.separator ?? ', ')
    }

    // multipleSelects (array of option objects)
    if (isSelectOption(first)) {
      const options = value as AirtableSelectOption[]
      return options.map((o) => o.name).join(rule?.separator ?? ', ')
    }

    // string[] (linked record IDs or multipleLookupValues)
    if (typeof first === 'string') {
      return (value as string[]).join(rule?.separator ?? ', ')
    }

    return String(value)
  }

  // ── Collaborator object ─────────────────────────────────────────────────
  if (isCollaborator(value)) {
    return (value as AirtableCollaborator).name
  }

  // ── Select option object ────────────────────────────────────────────────
  if (isSelectOption(value)) {
    return (value as AirtableSelectOption).name
  }

  // ── Formula / rollup special values ─────────────────────────────────────
  if (typeof value === 'object' && value !== null) {
    const obj = value as { specialValue?: string; value?: string | number }
    if (obj.specialValue !== undefined) return obj.specialValue
    if (obj.value !== undefined) return String(obj.value)
  }

  return String(value)
}

// ---------------------------------------------------------------------------
// Internal formatting helpers
// ---------------------------------------------------------------------------

function formatAsCurrency(amount: number, currency: string, decimals: number): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(amount)
  } catch {
    return `${currency} ${amount.toFixed(decimals)}`
  }
}

function formatDate(isoString: string, format: string): string {
  try {
    const d = new Date(isoString)
    if (isNaN(d.getTime())) return isoString

    const pad = (n: number) => String(n).padStart(2, '0')
    const month = pad(d.getMonth() + 1)
    const day = pad(d.getDate())
    const year = String(d.getFullYear())
    const hours24 = d.getHours()
    const hours12 = hours24 % 12 || 12
    const minutes = pad(d.getMinutes())
    const ampm = hours24 < 12 ? 'AM' : 'PM'

    return format
      .replace('MM', month)
      .replace('DD', day)
      .replace('YYYY', year)
      .replace('YY', year.slice(-2))
      .replace('hh', pad(hours12))
      .replace('HH', pad(hours24))
      .replace('h', String(hours12))
      .replace('mm', minutes)
      .replace('A', ampm)
  } catch {
    return isoString
  }
}

function isAttachment(val: unknown): val is AirtableAttachment {
  return (
    typeof val === 'object' &&
    val !== null &&
    'url' in val &&
    'filename' in val &&
    'size' in val
  )
}

function isCollaborator(val: unknown): val is AirtableCollaborator {
  return (
    typeof val === 'object' &&
    val !== null &&
    'email' in val &&
    'name' in val &&
    !('url' in val)
  )
}

function isSelectOption(val: unknown): val is AirtableSelectOption {
  return (
    typeof val === 'object' &&
    val !== null &&
    'name' in val &&
    !('email' in val) &&
    !('url' in val)
  )
}
