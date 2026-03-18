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
    }
    Enums: {
      user_role: UserRole
      project_status: ProjectStatus
      record_type: RecordType
      approval_status: ApprovalStatus
      financial_status: FinancialStatus
      fulfillment_status: FulfillmentStatus
      ship_to_type: ShipToType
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
