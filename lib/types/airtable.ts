// Complete TypeScript types for the Airtable API
// All field types, record shapes, base/table schema, API responses

export type AirtableFieldType =
  | 'singleLineText'
  | 'multilineText'
  | 'richText'
  | 'email'
  | 'url'
  | 'phoneNumber'
  | 'number'
  | 'currency'
  | 'percent'
  | 'rating'
  | 'singleSelect'
  | 'multipleSelects'
  | 'date'
  | 'dateTime'
  | 'checkbox'
  | 'multipleAttachments'
  | 'multipleRecordLinks'
  | 'formula'
  | 'rollup'
  | 'count'
  | 'lookup'
  | 'multipleLookupValues'
  | 'autoNumber'
  | 'barcode'
  | 'button'
  | 'collaborator'
  | 'multipleCollaborators'
  | 'createdBy'
  | 'createdTime'
  | 'lastModifiedBy'
  | 'lastModifiedTime'
  | 'externalSyncSource'
  | 'aiText'

export interface AirtableSelectOption {
  id: string
  name: string
  color?: string
}

export interface AirtableFieldOptions {
  // For singleSelect / multipleSelects
  choices?: AirtableSelectOption[]
  // For number/currency
  precision?: number
  symbol?: string // e.g. "$"
  // For date/dateTime
  dateFormat?: { name: string; format: string }
  timeFormat?: { name: string; format: string }
  timeZone?: string
  // For formula/rollup
  result?: { type: AirtableFieldType; options?: AirtableFieldOptions }
  // For multipleRecordLinks
  linkedTableId?: string
  prefersSingleRecordLink?: boolean
  // For lookup
  recordLinkFieldId?: string
  fieldIdInLinkedTable?: string
}

export interface AirtableField {
  id: string
  name: string
  type: AirtableFieldType
  description?: string
  options?: AirtableFieldOptions
}

export interface AirtableView {
  id: string
  name: string
  type: 'grid' | 'form' | 'calendar' | 'gallery' | 'kanban' | 'gantt' | 'timeline'
}

export interface AirtableTable {
  id: string
  name: string
  primaryFieldId: string
  fields: AirtableField[]
  views: AirtableView[]
}

export interface AirtableBase {
  id: string
  name: string
  permissionLevel: 'none' | 'read' | 'comment' | 'edit' | 'create'
}

// Record field value types
export type AirtableAttachment = {
  id: string
  url: string
  filename: string
  size: number
  type: string
  thumbnails?: {
    small?: { url: string; width: number; height: number }
    large?: { url: string; width: number; height: number }
    full?: { url: string; width: number; height: number }
  }
}

export type AirtableCollaborator = {
  id: string
  email: string
  name: string
}

export type AirtableLinkedRecord = string // record ID

export type AirtableFieldValue =
  | string
  | number
  | boolean
  | null
  | string[]
  | AirtableAttachment[]
  | AirtableCollaborator
  | AirtableCollaborator[]
  | AirtableLinkedRecord[]
  | { specialValue?: string; value?: string | number }
  | AirtableSelectOption
  | AirtableSelectOption[]

export interface AirtableRecord {
  id: string
  createdTime: string
  fields: Record<string, AirtableFieldValue>
}

// API Response shapes
export interface ListBasesResponse {
  bases: AirtableBase[]
  offset?: string
}

export interface GetBaseSchemaResponse {
  tables: AirtableTable[]
}

export interface ListRecordsResponse {
  records: AirtableRecord[]
  offset?: string
}

// Config for PDF template field mapping
export interface FieldFormatRule {
  type: 'text' | 'currency' | 'date' | 'datetime' | 'number' | 'percent' | 'boolean' | 'list'
  currency?: string // e.g. "USD"
  dateFormat?: string // e.g. "MM/DD/YYYY"
  decimalPlaces?: number
  trueLabel?: string // e.g. "Yes"
  falseLabel?: string // e.g. "No"
  separator?: string // for list type: ", "
}
