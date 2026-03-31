// ============================================================
// Studio OS — Database Types
// Matches the schema in supabase/migrations/001_initial_schema.sql
// ============================================================

// ------ Enums -----------------------------------------------

export type UserRole = 'admin' | 'team_member' | 'client' | 'contractor'
export type ProjectStatus = 'active' | 'on_hold' | 'completed' | 'cancelled' | 'archived'
export type RecordType =
  | 'standard_item'
  | 'com_child_item'
  | 'freight_item'
  | 'service_item'
  | 'installation_item'
  | 'procurement_only_item'
export type ApprovalStatus = 'draft' | 'proposed' | 'approved' | 'revision_requested' | 'rejected'
export type FinancialStatus =
  | 'not_invoiced'
  | 'invoiced'
  | 'deposit_paid'
  | 'partially_paid'
  | 'paid'
  | 'refunded'
  | 'closed'
export type FulfillmentStatus =
  | 'not_ready'
  | 'awaiting_order'
  | 'ordered'
  | 'in_production'
  | 'shipped'
  | 'at_warehouse'
  | 'at_office'
  | 'delivered_on_site'
  | 'installed'
  | 'closed'
export type ShipToType = 'client_site' | 'warehouse' | 'office' | 'other'

// ------ Row types (what the DB returns) ---------------------

export type Company = {
  id: string
  name: string
  slug: string | null
  logo_url: string | null
  website: string | null
  created_at: string
  updated_at: string
}

export type Profile = {
  id: string
  company_id: string
  role: UserRole
  full_name: string | null
  avatar_url: string | null
  title: string | null
  phone: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type CompanySettings = {
  id: string
  company_id: string
  default_markup_percent: number | null
  default_ship_to_type: ShipToType | null
  proposal_footer_text: string | null
  invoice_footer_text: string | null
  timezone: string
  currency: string
  created_at: string
  updated_at: string
}

export type Vendor = {
  id: string
  company_id: string
  name: string
  website: string | null
  contact_name: string | null
  contact_email: string | null
  contact_phone: string | null
  notes: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type ShipToPreset = {
  id: string
  company_id: string
  label: string
  ship_to_type: ShipToType
  address_line1: string | null
  address_line2: string | null
  city: string | null
  state: string | null
  zip: string | null
  country: string
  notes: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type Project = {
  id: string
  company_id: string
  project_name: string
  project_number: string | null
  status: ProjectStatus
  client_name: string | null
  client_email: string | null
  client_phone: string | null
  address: string | null
  city: string | null
  state: string | null
  zip: string | null
  description: string | null
  start_date: string | null
  estimated_completion_date: string | null
  actual_completion_date: string | null
  budget: number | null
  notes: string | null
  cover_photo_url: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export type ProjectParticipant = {
  id: string
  project_id: string
  user_id: string
  role: string
  created_at: string
}

export type ProjectItem = {
  id: string
  company_id: string
  project_id: string
  parent_item_id: string | null
  sort_order: number

  // Identity / Classification
  record_type: RecordType
  item_name: string
  item_type: string | null
  category: string | null
  room: string | null
  vendor_id: string | null
  sku: string | null

  // Specs
  description: string | null
  material_finish: string | null
  product_link: string | null
  lead_time: string | null
  install_notes: string | null
  ordering_notes: string | null

  // Media
  primary_photo_url: string | null
  additional_photo_urls: string[]

  // Quantity & Cost
  quantity: number | null
  cogs: number | null
  item_cost: number | null
  shipping_freight: number | null
  client_subtotal: number | null
  markup_percent: number | null

  // Statuses
  approval_status: ApprovalStatus
  financial_status: FinancialStatus
  fulfillment_status: FulfillmentStatus

  // Document Inclusion
  included_in_proposal: boolean
  included_in_invoice: boolean
  included_in_po: boolean
  include_in_fabric_care_guide: boolean
  proposal_version_id: string | null

  // Logistics
  ship_to_preset_id: string | null
  ship_to_type: ShipToType | null
  ship_to_label: string | null
  ship_to_address: string | null
  warehouse_fee_applied: boolean
  auto_freight_applied: boolean
  ready_to_order: boolean

  // Visibility
  visible_to_client: boolean
  visible_to_contractor: boolean
  internal_only: boolean
  hide_pricing_from_client: boolean
  hide_internal_notes: boolean

  // COM Support
  has_com: boolean
  com_auto_generate: boolean
  com_vendor_id: string | null
  com_description: string | null
  com_sku: string | null
  com_link: string | null
  com_quantity_or_yardage: number | null
  com_cost: number | null
  com_notes: string | null
  com_child_item_id: string | null

  // Care Guide
  care_category: string | null
  care_instructions: string | null
  cleaning_code: string | null
  fabric_content: string | null
  manufacturer_care_notes: string | null
  warranty_notes: string | null
  care_guide_photo_override: string | null

  // Audit
  created_by: string | null
  created_at: string
  updated_at: string
}

// ------ Insert types (for creating new records) -------------

export type CompanyInsert = Omit<Company, 'id' | 'created_at' | 'updated_at'>
export type ProfileInsert = Omit<Profile, 'created_at' | 'updated_at'>
export type VendorInsert = Omit<Vendor, 'id' | 'created_at' | 'updated_at'>
export type ShipToPresetInsert = Omit<ShipToPreset, 'id' | 'created_at' | 'updated_at'>
export type ProjectInsert = Omit<Project, 'id' | 'created_at' | 'updated_at'>
export type ProjectItemInsert = Omit<ProjectItem, 'id' | 'created_at' | 'updated_at'>

// ------ Update types (all fields optional) ------------------

export type VendorUpdate = Partial<VendorInsert>
export type ShipToPresetUpdate = Partial<ShipToPresetInsert>
export type ProjectUpdate = Partial<ProjectInsert>
export type ProjectItemUpdate = Partial<ProjectItemInsert>

// ------ PDF Generator row types ---------------------------

export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled'
export type TemplatePaperSize = 'A4' | 'Letter' | 'Legal' | 'A3'
export type TemplateOrientation = 'portrait' | 'landscape'

export type AirtableConnection = {
  id: string
  company_id: string
  name: string
  access_token: string
  token_type: string
  workspace_id: string | null
  workspace_name: string | null
  is_active: boolean
  last_synced_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export type AirtableBase = {
  id: string
  connection_id: string
  airtable_base_id: string
  name: string
  permission_level: string | null
  cached_at: string
}

export type AirtableTableCache = {
  id: string
  base_id: string
  airtable_table_id: string
  name: string
  primary_field_id: string | null
  fields: Record<string, unknown>[]
  views: Record<string, unknown>[]
  cached_at: string
}

export type DocumentTemplate = {
  id: string
  company_id: string
  connection_id: string | null
  airtable_base_id: string | null
  airtable_table_id: string | null
  airtable_view_id: string | null
  name: string
  description: string | null
  template_type: 'html' | 'drag_drop'
  html_content: string
  css_content: string
  paper_size: TemplatePaperSize
  orientation: TemplateOrientation
  margin_top: number
  margin_right: number
  margin_bottom: number
  margin_left: number
  header_html: string | null
  footer_html: string | null
  theme_id: string | null
  writeback_enabled: boolean
  writeback_url_field_id: string | null
  writeback_status_field_id: string | null
  writeback_ts_field_id: string | null
  is_active: boolean
  created_by: string | null
  created_at: string
  updated_at: string
}

export type FieldMapping = {
  id: string
  template_id: string
  variable_name: string
  airtable_field_id: string
  airtable_field_name: string
  field_type: string
  format_rule: Record<string, unknown> | null
  default_value: string | null
  is_line_item: boolean
  linked_table_id: string | null
  sort_order: number
}

export type GenerationJob = {
  id: string
  company_id: string
  template_id: string
  status: JobStatus
  airtable_record_id: string
  airtable_record_name: string | null
  record_snapshot: Record<string, unknown> | null
  error_message: string | null
  retry_count: number
  max_retries: number
  started_at: string | null
  completed_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export type GeneratedDocument = {
  id: string
  company_id: string
  job_id: string | null
  template_id: string
  airtable_record_id: string
  airtable_record_name: string | null
  file_name: string
  storage_path: string
  storage_url: string | null
  public_url: string | null
  file_size_bytes: number | null
  page_count: number | null
  written_back_to_airtable: boolean
  writeback_at: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export type BrandingTheme = {
  id: string
  company_id: string
  name: string
  primary_color: string
  secondary_color: string
  accent_color: string
  logo_url: string | null
  font_family: string
  font_size_base: number
  is_default: boolean
  created_at: string
  updated_at: string
}

// ------ Supabase Database type (used by createClient<Database>) --

export type Database = {
  public: {
    Tables: {
      companies: {
        Row: Company
        Insert: CompanyInsert
        Update: Partial<CompanyInsert>
      }
      profiles: {
        Row: Profile
        Insert: ProfileInsert
        Update: Partial<ProfileInsert>
      }
      company_settings: {
        Row: CompanySettings
        Insert: Omit<CompanySettings, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<CompanySettings, 'id' | 'company_id' | 'created_at' | 'updated_at'>>
      }
      vendors: {
        Row: Vendor
        Insert: VendorInsert
        Update: VendorUpdate
      }
      ship_to_presets: {
        Row: ShipToPreset
        Insert: ShipToPresetInsert
        Update: ShipToPresetUpdate
      }
      projects: {
        Row: Project
        Insert: ProjectInsert
        Update: ProjectUpdate
      }
      project_participants: {
        Row: ProjectParticipant
        Insert: Omit<ProjectParticipant, 'id' | 'created_at'>
        Update: Partial<Omit<ProjectParticipant, 'id' | 'created_at'>>
      }
      project_items: {
        Row: ProjectItem
        Insert: ProjectItemInsert
        Update: ProjectItemUpdate
      }
      airtable_connections: {
        Row: AirtableConnection
        Insert: Omit<AirtableConnection, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<AirtableConnection, 'id' | 'company_id' | 'created_at' | 'updated_at'>>
      }
      airtable_bases: {
        Row: AirtableBase
        Insert: Omit<AirtableBase, 'id'>
        Update: Partial<Omit<AirtableBase, 'id' | 'connection_id'>>
      }
      airtable_tables: {
        Row: AirtableTableCache
        Insert: Omit<AirtableTableCache, 'id'>
        Update: Partial<Omit<AirtableTableCache, 'id' | 'base_id'>>
      }
      document_templates: {
        Row: DocumentTemplate
        Insert: Omit<DocumentTemplate, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<DocumentTemplate, 'id' | 'company_id' | 'created_at' | 'updated_at'>>
      }
      field_mappings: {
        Row: FieldMapping
        Insert: Omit<FieldMapping, 'id'>
        Update: Partial<Omit<FieldMapping, 'id' | 'template_id'>>
      }
      generation_jobs: {
        Row: GenerationJob
        Insert: Omit<GenerationJob, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<GenerationJob, 'id' | 'company_id' | 'created_at' | 'updated_at'>>
      }
      generated_documents: {
        Row: GeneratedDocument
        Insert: Omit<GeneratedDocument, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<GeneratedDocument, 'id' | 'company_id' | 'created_at' | 'updated_at'>>
      }
      branding_themes: {
        Row: BrandingTheme
        Insert: Omit<BrandingTheme, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<BrandingTheme, 'id' | 'company_id' | 'created_at' | 'updated_at'>>
      }
    }
    Enums: {
      user_role: UserRole
      project_status: ProjectStatus
      record_type: RecordType
      approval_status: ApprovalStatus
      financial_status: FinancialStatus
      fulfillment_status: FulfillmentStatus
      ship_to_type: ShipToType
      job_status: JobStatus
    }
  }
}

// ------ Joined/enriched types used in the UI ----------------

export type ProjectItemWithVendor = ProjectItem & {
  vendor: Pick<Vendor, 'id' | 'name'> | null
}

export type ProfileWithCompany = Profile & {
  company: Company
}
