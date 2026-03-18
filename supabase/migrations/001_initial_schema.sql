-- ============================================================
-- Studio OS — Initial Schema
-- Migration 001
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE user_role AS ENUM (
  'admin',
  'team_member',
  'client',       -- stubbed for future client portal
  'contractor'    -- stubbed for future contractor portal
);

CREATE TYPE project_status AS ENUM (
  'active',
  'on_hold',
  'completed',
  'cancelled',
  'archived'
);

CREATE TYPE record_type AS ENUM (
  'standard_item',
  'com_child_item',
  'freight_item',
  'service_item',
  'installation_item',
  'procurement_only_item'
);

CREATE TYPE approval_status AS ENUM (
  'draft',
  'proposed',
  'approved',
  'revision_requested',
  'rejected'
);

CREATE TYPE financial_status AS ENUM (
  'not_invoiced',
  'invoiced',
  'deposit_paid',
  'partially_paid',
  'paid',
  'refunded',
  'closed'
);

CREATE TYPE fulfillment_status AS ENUM (
  'not_ready',
  'awaiting_order',
  'ordered',
  'in_production',
  'shipped',
  'at_warehouse',
  'at_office',
  'delivered_on_site',
  'installed',
  'closed'
);

CREATE TYPE ship_to_type AS ENUM (
  'client_site',
  'warehouse',
  'office',
  'other'
);

-- ============================================================
-- COMPANIES
-- Top-level tenant. Every record is scoped to one company.
-- ============================================================

CREATE TABLE companies (
  id           UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  name         TEXT        NOT NULL,
  slug         TEXT        UNIQUE,
  logo_url     TEXT,
  website      TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- PROFILES
-- Extends auth.users. One row per user.
-- ============================================================

CREATE TABLE profiles (
  id           UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id   UUID        NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  role         user_role   NOT NULL DEFAULT 'team_member',
  full_name    TEXT,
  avatar_url   TEXT,
  title        TEXT,
  phone        TEXT,
  is_active    BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- COMPANY SETTINGS
-- One row per company.
-- ============================================================

CREATE TABLE company_settings (
  id                        UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id                UUID        NOT NULL UNIQUE REFERENCES companies(id) ON DELETE CASCADE,
  default_markup_percent    NUMERIC(5,2) DEFAULT 35.00,
  default_ship_to_type      ship_to_type DEFAULT 'client_site',
  proposal_footer_text      TEXT,
  invoice_footer_text       TEXT,
  timezone                  TEXT        DEFAULT 'America/New_York',
  currency                  TEXT        DEFAULT 'USD',
  created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- VENDORS
-- ============================================================

CREATE TABLE vendors (
  id             UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id     UUID        NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name           TEXT        NOT NULL,
  website        TEXT,
  contact_name   TEXT,
  contact_email  TEXT,
  contact_phone  TEXT,
  notes          TEXT,
  is_active      BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- SHIP-TO PRESETS
-- Reusable shipping addresses per company.
-- ============================================================

CREATE TABLE ship_to_presets (
  id             UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id     UUID         NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  label          TEXT         NOT NULL,
  ship_to_type   ship_to_type NOT NULL DEFAULT 'client_site',
  address_line1  TEXT,
  address_line2  TEXT,
  city           TEXT,
  state          TEXT,
  zip            TEXT,
  country        TEXT         DEFAULT 'US',
  notes          TEXT,
  is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================
-- PROJECTS
-- ============================================================

CREATE TABLE projects (
  id                         UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id                 UUID           NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_name               TEXT           NOT NULL,
  project_number             TEXT,
  status                     project_status NOT NULL DEFAULT 'active',
  client_name                TEXT,
  client_email               TEXT,
  client_phone               TEXT,
  address                    TEXT,
  city                       TEXT,
  state                      TEXT,
  zip                        TEXT,
  description                TEXT,
  start_date                 DATE,
  estimated_completion_date  DATE,
  actual_completion_date     DATE,
  budget                     NUMERIC(12,2),
  notes                      TEXT,
  cover_photo_url            TEXT,
  created_by                 UUID           REFERENCES profiles(id),
  created_at                 TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at                 TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- ============================================================
-- PROJECT PARTICIPANTS
-- Which internal users are assigned to which projects.
-- ============================================================

CREATE TABLE project_participants (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id  UUID        NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id     UUID        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role        TEXT        NOT NULL DEFAULT 'team_member',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(project_id, user_id)
);

-- ============================================================
-- PROJECT ITEMS
-- The core engine of Studio OS.
-- ============================================================

CREATE TABLE project_items (
  id                UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id        UUID        NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  project_id        UUID        NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  parent_item_id    UUID        REFERENCES project_items(id) ON DELETE SET NULL,
  sort_order        INTEGER     NOT NULL DEFAULT 0,

  -- Identity / Classification
  record_type       record_type     NOT NULL DEFAULT 'standard_item',
  item_name         TEXT            NOT NULL,
  item_type         TEXT,
  category          TEXT,
  room              TEXT,
  vendor_id         UUID            REFERENCES vendors(id) ON DELETE SET NULL,
  sku               TEXT,

  -- Specs
  description       TEXT,
  material_finish   TEXT,
  product_link      TEXT,
  lead_time         TEXT,
  install_notes     TEXT,
  ordering_notes    TEXT,

  -- Media
  primary_photo_url       TEXT,
  additional_photo_urls   TEXT[]      NOT NULL DEFAULT '{}',

  -- Quantity & Cost
  quantity          NUMERIC(10,3)  DEFAULT 1,
  cogs              NUMERIC(12,2),
  item_cost         NUMERIC(12,2),
  shipping_freight  NUMERIC(12,2),
  client_subtotal   NUMERIC(12,2),   -- app should update: quantity * item_cost
  markup_percent    NUMERIC(5,2),

  -- Statuses
  approval_status     approval_status    NOT NULL DEFAULT 'draft',
  financial_status    financial_status   NOT NULL DEFAULT 'not_invoiced',
  fulfillment_status  fulfillment_status NOT NULL DEFAULT 'not_ready',

  -- Document Inclusion Flags
  included_in_proposal         BOOLEAN NOT NULL DEFAULT FALSE,
  included_in_invoice          BOOLEAN NOT NULL DEFAULT FALSE,
  included_in_po               BOOLEAN NOT NULL DEFAULT FALSE,
  include_in_fabric_care_guide BOOLEAN NOT NULL DEFAULT FALSE,
  proposal_version_id          UUID,   -- placeholder for future proposals feature

  -- Logistics
  ship_to_preset_id    UUID          REFERENCES ship_to_presets(id) ON DELETE SET NULL,
  ship_to_type         ship_to_type,
  ship_to_label        TEXT,
  ship_to_address      TEXT,
  warehouse_fee_applied BOOLEAN      NOT NULL DEFAULT FALSE,
  auto_freight_applied  BOOLEAN      NOT NULL DEFAULT FALSE,
  ready_to_order        BOOLEAN      NOT NULL DEFAULT FALSE,

  -- Visibility
  visible_to_client        BOOLEAN NOT NULL DEFAULT FALSE,
  visible_to_contractor    BOOLEAN NOT NULL DEFAULT FALSE,
  internal_only            BOOLEAN NOT NULL DEFAULT FALSE,
  hide_pricing_from_client BOOLEAN NOT NULL DEFAULT FALSE,
  hide_internal_notes      BOOLEAN NOT NULL DEFAULT FALSE,

  -- COM (Customer's Own Material) Support
  has_com                  BOOLEAN NOT NULL DEFAULT FALSE,
  com_auto_generate        BOOLEAN NOT NULL DEFAULT FALSE,
  com_vendor_id            UUID    REFERENCES vendors(id) ON DELETE SET NULL,
  com_description          TEXT,
  com_sku                  TEXT,
  com_link                 TEXT,
  com_quantity_or_yardage  NUMERIC(10,3),
  com_cost                 NUMERIC(12,2),
  com_notes                TEXT,
  com_child_item_id        UUID    REFERENCES project_items(id) ON DELETE SET NULL,

  -- Care Guide Support
  care_category            TEXT,
  care_instructions        TEXT,
  cleaning_code            TEXT,
  fabric_content           TEXT,
  manufacturer_care_notes  TEXT,
  warranty_notes           TEXT,
  care_guide_photo_override TEXT,

  -- Audit
  created_by   UUID        REFERENCES profiles(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_profiles_company_id            ON profiles(company_id);
CREATE INDEX idx_vendors_company_id             ON vendors(company_id);
CREATE INDEX idx_ship_to_presets_company_id     ON ship_to_presets(company_id);
CREATE INDEX idx_projects_company_id            ON projects(company_id);
CREATE INDEX idx_projects_status               ON projects(status);
CREATE INDEX idx_project_participants_project   ON project_participants(project_id);
CREATE INDEX idx_project_participants_user      ON project_participants(user_id);
CREATE INDEX idx_items_project_id              ON project_items(project_id);
CREATE INDEX idx_items_company_id              ON project_items(company_id);
CREATE INDEX idx_items_vendor_id               ON project_items(vendor_id);
CREATE INDEX idx_items_approval_status         ON project_items(approval_status);
CREATE INDEX idx_items_financial_status        ON project_items(financial_status);
CREATE INDEX idx_items_fulfillment_status      ON project_items(fulfillment_status);
CREATE INDEX idx_items_room                    ON project_items(room);
CREATE INDEX idx_items_record_type             ON project_items(record_type);
CREATE INDEX idx_items_ready_to_order          ON project_items(ready_to_order);
CREATE INDEX idx_items_parent_item_id          ON project_items(parent_item_id);

-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_companies_updated_at
  BEFORE UPDATE ON companies FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_company_settings_updated_at
  BEFORE UPDATE ON company_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_vendors_updated_at
  BEFORE UPDATE ON vendors FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_ship_to_presets_updated_at
  BEFORE UPDATE ON ship_to_presets FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_project_items_updated_at
  BEFORE UPDATE ON project_items FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- AUTO-CREATE PROFILE ON SIGN-UP
-- When Supabase creates a new auth user, this trigger inserts
-- a matching profile row using metadata set by the admin.
-- ============================================================

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.raw_user_meta_data->>'company_id' IS NOT NULL THEN
    INSERT INTO public.profiles (id, company_id, role, full_name)
    VALUES (
      NEW.id,
      (NEW.raw_user_meta_data->>'company_id')::UUID,
      COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'team_member'),
      COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email)
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE companies         ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_settings  ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendors            ENABLE ROW LEVEL SECURITY;
ALTER TABLE ship_to_presets   ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects          ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_items     ENABLE ROW LEVEL SECURITY;

-- Helper: get current user's company_id
CREATE OR REPLACE FUNCTION auth_company_id()
RETURNS UUID AS $$
  SELECT company_id FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper: is current user an admin?
CREATE OR REPLACE FUNCTION auth_is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- COMPANIES
CREATE POLICY "company_members_read_own_company" ON companies
  FOR SELECT USING (id = auth_company_id());

CREATE POLICY "admins_update_company" ON companies
  FOR UPDATE USING (id = auth_company_id() AND auth_is_admin());

-- PROFILES
CREATE POLICY "company_members_read_profiles" ON profiles
  FOR SELECT USING (company_id = auth_company_id());

CREATE POLICY "users_update_own_profile" ON profiles
  FOR UPDATE USING (id = auth.uid());

CREATE POLICY "admins_insert_profiles" ON profiles
  FOR INSERT WITH CHECK (company_id = auth_company_id() AND auth_is_admin());

CREATE POLICY "admins_delete_profiles" ON profiles
  FOR DELETE USING (company_id = auth_company_id() AND auth_is_admin());

-- COMPANY SETTINGS
CREATE POLICY "company_members_read_settings" ON company_settings
  FOR SELECT USING (company_id = auth_company_id());

CREATE POLICY "admins_manage_settings" ON company_settings
  FOR ALL USING (company_id = auth_company_id() AND auth_is_admin());

-- VENDORS
CREATE POLICY "company_members_manage_vendors" ON vendors
  FOR ALL USING (company_id = auth_company_id());

-- SHIP-TO PRESETS
CREATE POLICY "company_members_manage_ship_to" ON ship_to_presets
  FOR ALL USING (company_id = auth_company_id());

-- PROJECTS
CREATE POLICY "company_members_manage_projects" ON projects
  FOR ALL USING (company_id = auth_company_id());

-- PROJECT PARTICIPANTS
CREATE POLICY "company_members_read_participants" ON project_participants
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = project_id AND p.company_id = auth_company_id()
    )
  );

CREATE POLICY "admins_manage_participants" ON project_participants
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM projects p
      WHERE p.id = project_id AND p.company_id = auth_company_id()
    )
    AND auth_is_admin()
  );

-- PROJECT ITEMS
CREATE POLICY "company_members_manage_items" ON project_items
  FOR ALL USING (company_id = auth_company_id());
