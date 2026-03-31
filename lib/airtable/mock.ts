/**
 * Mock Airtable adapter for local development.
 * Activated when NEXT_PUBLIC_USE_MOCK_AIRTABLE=true.
 *
 * Exports the same function signatures as the real client so the two are
 * fully interchangeable at the call-site.
 */

import type {
  AirtableBase,
  AirtableTable,
  AirtableRecord,
  AirtableFieldValue,
  AirtableField,
  FieldFormatRule,
} from '@/lib/types/airtable'
import { formatFieldValue as realFormatFieldValue } from './client'

// ---------------------------------------------------------------------------
// Mock data definitions
// ---------------------------------------------------------------------------

const MOCK_BASE: AirtableBase = {
  id: 'appMockBase123',
  name: 'Client Projects',
  permissionLevel: 'create',
}

const PROJECTS_TABLE: AirtableTable = {
  id: 'tblProjects001',
  name: 'Projects',
  primaryFieldId: 'fldProjectName',
  fields: [
    { id: 'fldProjectName', name: 'Project Name', type: 'singleLineText' },
    { id: 'fldClientName', name: 'Client Name', type: 'singleLineText' },
    { id: 'fldClientEmail', name: 'Client Email', type: 'email' },
    {
      id: 'fldTotalAmount',
      name: 'Total Amount',
      type: 'currency',
      options: { symbol: '$', precision: 2 },
    },
    {
      id: 'fldStatus',
      name: 'Status',
      type: 'singleSelect',
      options: {
        choices: [
          { id: 'optDraft', name: 'Draft', color: 'grayLight2' },
          { id: 'optSent', name: 'Sent', color: 'blueLight2' },
          { id: 'optApproved', name: 'Approved', color: 'greenLight2' },
        ],
      },
    },
    {
      id: 'fldStartDate',
      name: 'Start Date',
      type: 'date',
      options: { dateFormat: { name: 'local', format: 'M/D/YYYY' } },
    },
    { id: 'fldNotes', name: 'Notes', type: 'multilineText' },
    { id: 'fldLogo', name: 'Logo', type: 'multipleAttachments' },
  ],
  views: [
    { id: 'viwGrid001', name: 'Grid view', type: 'grid' },
    { id: 'viwKanban001', name: 'By Status', type: 'kanban' },
  ],
}

const LINE_ITEMS_TABLE: AirtableTable = {
  id: 'tblLineItems001',
  name: 'Line Items',
  primaryFieldId: 'fldItemName',
  fields: [
    { id: 'fldItemName', name: 'Item Name', type: 'singleLineText' },
    { id: 'fldItemDesc', name: 'Description', type: 'multilineText' },
    { id: 'fldQuantity', name: 'Quantity', type: 'number', options: { precision: 0 } },
    {
      id: 'fldUnitPrice',
      name: 'Unit Price',
      type: 'currency',
      options: { symbol: '$', precision: 2 },
    },
    {
      id: 'fldAmount',
      name: 'Amount',
      type: 'formula',
      options: {
        result: { type: 'currency', options: { symbol: '$', precision: 2 } },
      },
    },
    {
      id: 'fldProject',
      name: 'Project',
      type: 'multipleRecordLinks',
      options: { linkedTableId: 'tblProjects001' },
    },
  ],
  views: [{ id: 'viwGrid002', name: 'Grid view', type: 'grid' }],
}

const MOCK_TABLES = [PROJECTS_TABLE, LINE_ITEMS_TABLE]

// ---------------------------------------------------------------------------
// Mock record data
// ---------------------------------------------------------------------------

const MOCK_PROJECT_RECORDS: AirtableRecord[] = [
  {
    id: 'recProject001',
    createdTime: '2026-01-10T09:00:00.000Z',
    fields: {
      'Project Name': 'Acme Corp Website Redesign',
      'Client Name': 'Sarah Mitchell',
      'Client Email': 'sarah@acmecorp.com',
      'Total Amount': 18500,
      Status: { id: 'optSent', name: 'Sent', color: 'blueLight2' },
      'Start Date': '2026-02-01',
      Notes:
        'Full rebrand including new design system, responsive implementation, and CMS migration. Client prefers modern, minimal aesthetic.',
      Logo: [
        {
          id: 'attLogo001',
          url: 'https://placehold.co/200x80/1a1a2e/ffffff?text=ACME',
          filename: 'acme_logo.png',
          size: 12480,
          type: 'image/png',
          thumbnails: {
            small: {
              url: 'https://placehold.co/100x40/1a1a2e/ffffff?text=ACME',
              width: 100,
              height: 40,
            },
          },
        },
      ],
    },
  },
  {
    id: 'recProject002',
    createdTime: '2026-01-15T14:30:00.000Z',
    fields: {
      'Project Name': 'TechStart Mobile App MVP',
      'Client Name': 'James Rivera',
      'Client Email': 'james@techstart.io',
      'Total Amount': 42000,
      Status: { id: 'optApproved', name: 'Approved', color: 'greenLight2' },
      'Start Date': '2026-02-15',
      Notes:
        'iOS and Android MVP. Focus on onboarding flow, core feature set, and app store submission.',
    },
  },
  {
    id: 'recProject003',
    createdTime: '2026-01-22T11:00:00.000Z',
    fields: {
      'Project Name': 'Bloom & Co Brand Identity',
      'Client Name': 'Emma Chen',
      'Client Email': 'emma@bloomco.com',
      'Total Amount': 8750,
      Status: { id: 'optDraft', name: 'Draft', color: 'grayLight2' },
      'Start Date': '2026-03-01',
      Notes: 'Logo, brand guidelines, color palette, typography system, and stationery.',
    },
  },
]

const MOCK_LINE_ITEM_RECORDS: AirtableRecord[] = [
  {
    id: 'recLineItem001',
    createdTime: '2026-01-10T09:05:00.000Z',
    fields: {
      'Item Name': 'Discovery & Strategy',
      Description:
        'Stakeholder interviews, competitive analysis, user research, and project roadmap.',
      Quantity: 1,
      'Unit Price': 3500,
      Amount: 3500,
      Project: ['recProject001'],
    },
  },
  {
    id: 'recLineItem002',
    createdTime: '2026-01-10T09:06:00.000Z',
    fields: {
      'Item Name': 'UX Design & Prototyping',
      Description:
        'Wireframes, interactive prototype, usability testing, and design system documentation.',
      Quantity: 1,
      'Unit Price': 6500,
      Amount: 6500,
      Project: ['recProject001'],
    },
  },
  {
    id: 'recLineItem003',
    createdTime: '2026-01-10T09:07:00.000Z',
    fields: {
      'Item Name': 'Frontend Development',
      Description:
        'Responsive implementation using Next.js, CMS integration, performance optimization, and QA.',
      Quantity: 1,
      'Unit Price': 8500,
      Amount: 8500,
      Project: ['recProject001'],
    },
  },
]

// ---------------------------------------------------------------------------
// Mock delay helper (simulates network latency)
// ---------------------------------------------------------------------------

function mockDelay(ms = 120): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// ---------------------------------------------------------------------------
// Mock implementations — same signatures as real client
// ---------------------------------------------------------------------------

export async function listBases(_token: string): Promise<AirtableBase[]> {
  await mockDelay()
  return [MOCK_BASE]
}

export async function getBaseSchema(
  _token: string,
  baseId: string
): Promise<AirtableTable[]> {
  await mockDelay()
  if (baseId !== MOCK_BASE.id) {
    throw new Error(`Mock: base "${baseId}" not found`)
  }
  return MOCK_TABLES
}

export async function listRecords(
  _token: string,
  _baseId: string,
  tableId: string,
  options?: {
    viewId?: string
    maxRecords?: number
    filterByFormula?: string
  }
): Promise<AirtableRecord[]> {
  await mockDelay()

  let records: AirtableRecord[]

  if (tableId === 'tblProjects001') {
    records = MOCK_PROJECT_RECORDS
  } else if (tableId === 'tblLineItems001') {
    records = MOCK_LINE_ITEM_RECORDS
  } else {
    throw new Error(`Mock: table "${tableId}" not found`)
  }

  // Rudimentary formula support: filter records that contain a linked record ID
  if (options?.filterByFormula) {
    const match = options.filterByFormula.match(/SEARCH\("([^"]+)"/)
    if (match) {
      const needle = match[1]
      records = records.filter((r) => {
        const project = r.fields['Project']
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return Array.isArray(project) && (project as any[]).includes(needle)
      })
    }
  }

  const result = options?.maxRecords ? records.slice(0, options.maxRecords) : records
  return result
}

export async function getRecord(
  _token: string,
  _baseId: string,
  tableId: string,
  recordId: string
): Promise<AirtableRecord> {
  await mockDelay()

  const all =
    tableId === 'tblProjects001'
      ? MOCK_PROJECT_RECORDS
      : tableId === 'tblLineItems001'
        ? MOCK_LINE_ITEM_RECORDS
        : []

  const record = all.find((r) => r.id === recordId)
  if (!record) throw new Error(`Mock: record "${recordId}" not found in table "${tableId}"`)
  return record
}

export async function updateRecord(
  _token: string,
  _baseId: string,
  tableId: string,
  recordId: string,
  fields: Record<string, AirtableFieldValue>
): Promise<AirtableRecord> {
  await mockDelay()

  const all =
    tableId === 'tblProjects001'
      ? MOCK_PROJECT_RECORDS
      : tableId === 'tblLineItems001'
        ? MOCK_LINE_ITEM_RECORDS
        : []

  const record = all.find((r) => r.id === recordId)
  if (!record) throw new Error(`Mock: record "${recordId}" not found in table "${tableId}"`)

  // Return a merged copy (we don't mutate mock data)
  return {
    ...record,
    fields: { ...record.fields, ...fields },
  }
}

// Re-export the real formatFieldValue — no mock needed
export function formatFieldValue(
  value: AirtableFieldValue,
  field: AirtableField,
  rule?: FieldFormatRule
): string {
  return realFormatFieldValue(value, field, rule)
}
