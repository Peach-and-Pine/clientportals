-- ============================================================
-- PDF Generator — Schema
-- Migration 002
-- ============================================================

-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE job_status AS ENUM (
  'pending',
  'processing',
  'completed',
  'failed',
  'cancelled'
);

CREATE TYPE template_type AS ENUM (
  'html',
  'drag_drop'   -- scaffolded for future drag-and-drop builder
);

CREATE TYPE paper_size AS ENUM (
  'A4',
  'Letter',
  'Legal',
  'A3'
);

CREATE TYPE page_orientation AS ENUM (
  'portrait',
  'landscape'
);

-- ============================================================
-- AIRTABLE CONNECTIONS
-- Stores PAT tokens (encrypted at the application layer).
-- One company can have multiple Airtable connections.
-- ============================================================

CREATE TABLE airtable_connections (
  id             UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id     UUID        NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name           TEXT        NOT NULL,
  -- Token is stored as-is in the DB; in production encrypt via pgcrypto or Vault.
  -- The application layer NEVER logs this value.
  access_token   TEXT        NOT NULL,
  token_type     TEXT        NOT NULL DEFAULT 'personal_access_token',
  workspace_id   TEXT,
  workspace_name TEXT,
  is_active      BOOLEAN     NOT NULL DEFAULT TRUE,
  last_synced_at TIMESTAMPTZ,
  created_by     UUID        REFERENCES profiles(id) ON DELETE SET NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- AIRTABLE BASES  (local cache of what we fetched from Airtable)
-- ============================================================

CREATE TABLE airtable_bases (
  id                  UUID  PRIMARY KEY DEFAULT uuid_generate_v4(),
  connection_id       UUID  NOT NULL REFERENCES airtable_connections(id) ON DELETE CASCADE,
  airtable_base_id    TEXT  NOT NULL,
  name                TEXT  NOT NULL,
  permission_level    TEXT,
  cached_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(connection_id, airtable_base_id)
);

-- ============================================================
-- AIRTABLE TABLES  (cached schema per base)
-- ============================================================

CREATE TABLE airtable_tables (
  id                   UUID   PRIMARY KEY DEFAULT uuid_generate_v4(),
  base_id              UUID   NOT NULL REFERENCES airtable_bases(id) ON DELETE CASCADE,
  airtable_table_id    TEXT   NOT NULL,
  name                 TEXT   NOT NULL,
  primary_field_id     TEXT,
  fields               JSONB  NOT NULL DEFAULT '[]',
  views                JSONB  NOT NULL DEFAULT '[]',
  cached_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(base_id, airtable_table_id)
);

-- ============================================================
-- BRANDING THEMES
-- Reusable brand configurations applied to templates.
-- ============================================================

CREATE TABLE branding_themes (
  id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id      UUID        NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name            TEXT        NOT NULL,
  primary_color   TEXT        NOT NULL DEFAULT '#1c1917',
  secondary_color TEXT        NOT NULL DEFAULT '#78716c',
  accent_color    TEXT        NOT NULL DEFAULT '#0ea5e9',
  logo_url        TEXT,
  font_family     TEXT        NOT NULL DEFAULT 'Inter, sans-serif',
  font_size_base  INTEGER     NOT NULL DEFAULT 10,
  is_default      BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- DOCUMENT TEMPLATES
-- ============================================================

CREATE TABLE document_templates (
  id               UUID             PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id       UUID             NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  connection_id    UUID             REFERENCES airtable_connections(id) ON DELETE SET NULL,
  -- Denormalised for fast lookups; kept in sync with connection cache
  airtable_base_id   TEXT,
  airtable_table_id  TEXT,
  airtable_view_id   TEXT,
  name             TEXT             NOT NULL,
  description      TEXT,
  template_type    template_type    NOT NULL DEFAULT 'html',
  html_content     TEXT             NOT NULL DEFAULT '',
  css_content      TEXT             NOT NULL DEFAULT '',
  paper_size       paper_size       NOT NULL DEFAULT 'Letter',
  orientation      page_orientation NOT NULL DEFAULT 'portrait',
  margin_top       INTEGER          NOT NULL DEFAULT 20,   -- mm
  margin_right     INTEGER          NOT NULL DEFAULT 20,
  margin_bottom    INTEGER          NOT NULL DEFAULT 25,
  margin_left      INTEGER          NOT NULL DEFAULT 20,
  header_html      TEXT,
  footer_html      TEXT,
  theme_id         UUID             REFERENCES branding_themes(id) ON DELETE SET NULL,
  -- Write-back settings: after generation, write PDF URL + metadata back
  writeback_enabled       BOOLEAN   NOT NULL DEFAULT FALSE,
  writeback_url_field_id  TEXT,     -- Airtable field ID to write PDF URL
  writeback_status_field_id TEXT,   -- Airtable field ID to write status
  writeback_ts_field_id   TEXT,     -- Airtable field ID to write generated timestamp
  is_active        BOOLEAN          NOT NULL DEFAULT TRUE,
  created_by       UUID             REFERENCES profiles(id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

-- ============================================================
-- FIELD MAPPINGS
-- Maps template variable names (e.g. {{client_name}}) to
-- Airtable field IDs for a given template.
-- ============================================================

CREATE TABLE field_mappings (
  id                   UUID  PRIMARY KEY DEFAULT uuid_generate_v4(),
  template_id          UUID  NOT NULL REFERENCES document_templates(id) ON DELETE CASCADE,
  variable_name        TEXT  NOT NULL,          -- e.g. "client_name" → {{client_name}}
  airtable_field_id    TEXT  NOT NULL,
  airtable_field_name  TEXT  NOT NULL,
  field_type           TEXT  NOT NULL DEFAULT 'text',
  format_rule          JSONB,                   -- {"type":"currency","currency":"USD"}
  default_value        TEXT,
  -- For linked-record line item tables
  is_line_item         BOOLEAN NOT NULL DEFAULT FALSE,
  linked_table_id      TEXT,
  sort_order           INTEGER NOT NULL DEFAULT 0,
  UNIQUE(template_id, variable_name)
);

-- ============================================================
-- GENERATION JOBS
-- Each row represents one PDF generation request.
-- ============================================================

CREATE TABLE generation_jobs (
  id                    UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id            UUID        NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  template_id           UUID        NOT NULL REFERENCES document_templates(id) ON DELETE CASCADE,
  status                job_status  NOT NULL DEFAULT 'pending',
  airtable_record_id    TEXT        NOT NULL,
  airtable_record_name  TEXT,
  -- Snapshot of field data at generation time for audit / retry
  record_snapshot       JSONB,
  error_message         TEXT,
  retry_count           INTEGER     NOT NULL DEFAULT 0,
  max_retries           INTEGER     NOT NULL DEFAULT 3,
  started_at            TIMESTAMPTZ,
  completed_at          TIMESTAMPTZ,
  created_by            UUID        REFERENCES profiles(id) ON DELETE SET NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- GENERATED DOCUMENTS
-- One row per successfully generated PDF.
-- ============================================================

CREATE TABLE generated_documents (
  id                          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id                  UUID        NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  job_id                      UUID        REFERENCES generation_jobs(id) ON DELETE SET NULL,
  template_id                 UUID        NOT NULL REFERENCES document_templates(id) ON DELETE CASCADE,
  airtable_record_id          TEXT        NOT NULL,
  airtable_record_name        TEXT,
  file_name                   TEXT        NOT NULL,
  storage_path                TEXT        NOT NULL,   -- path in Supabase Storage
  storage_url                 TEXT,                   -- raw storage URL
  public_url                  TEXT,                   -- signed or public download URL
  file_size_bytes             INTEGER,
  page_count                  INTEGER,
  written_back_to_airtable    BOOLEAN     NOT NULL DEFAULT FALSE,
  writeback_at                TIMESTAMPTZ,
  created_by                  UUID        REFERENCES profiles(id) ON DELETE SET NULL,
  created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_at_connections_company        ON airtable_connections(company_id);
CREATE INDEX idx_at_bases_connection           ON airtable_bases(connection_id);
CREATE INDEX idx_at_tables_base                ON airtable_tables(base_id);
CREATE INDEX idx_branding_themes_company       ON branding_themes(company_id);
CREATE INDEX idx_doc_templates_company         ON document_templates(company_id);
CREATE INDEX idx_doc_templates_connection      ON document_templates(connection_id);
CREATE INDEX idx_field_mappings_template       ON field_mappings(template_id);
CREATE INDEX idx_gen_jobs_company              ON generation_jobs(company_id);
CREATE INDEX idx_gen_jobs_template             ON generation_jobs(template_id);
CREATE INDEX idx_gen_jobs_status               ON generation_jobs(status);
CREATE INDEX idx_gen_docs_company              ON generated_documents(company_id);
CREATE INDEX idx_gen_docs_template             ON generated_documents(template_id);
CREATE INDEX idx_gen_docs_record               ON generated_documents(airtable_record_id);
CREATE INDEX idx_gen_docs_job                  ON generated_documents(job_id);

-- ============================================================
-- UPDATED_AT TRIGGERS
-- ============================================================

CREATE TRIGGER trg_at_connections_updated_at
  BEFORE UPDATE ON airtable_connections FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_branding_themes_updated_at
  BEFORE UPDATE ON branding_themes FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_doc_templates_updated_at
  BEFORE UPDATE ON document_templates FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_gen_jobs_updated_at
  BEFORE UPDATE ON generation_jobs FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_gen_docs_updated_at
  BEFORE UPDATE ON generated_documents FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE airtable_connections  ENABLE ROW LEVEL SECURITY;
ALTER TABLE airtable_bases        ENABLE ROW LEVEL SECURITY;
ALTER TABLE airtable_tables       ENABLE ROW LEVEL SECURITY;
ALTER TABLE branding_themes       ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_templates    ENABLE ROW LEVEL SECURITY;
ALTER TABLE field_mappings        ENABLE ROW LEVEL SECURITY;
ALTER TABLE generation_jobs       ENABLE ROW LEVEL SECURITY;
ALTER TABLE generated_documents   ENABLE ROW LEVEL SECURITY;

-- Airtable connections: scoped to company, token masked for non-admins via view if needed
CREATE POLICY "company_members_read_connections" ON airtable_connections
  FOR SELECT USING (company_id = auth_company_id());

CREATE POLICY "admins_manage_connections" ON airtable_connections
  FOR ALL USING (company_id = auth_company_id() AND auth_is_admin());

CREATE POLICY "members_insert_connections" ON airtable_connections
  FOR INSERT WITH CHECK (company_id = auth_company_id());

-- Airtable bases/tables: readable by all company members
CREATE POLICY "company_members_manage_at_bases" ON airtable_bases
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM airtable_connections c
      WHERE c.id = connection_id AND c.company_id = auth_company_id()
    )
  );

CREATE POLICY "company_members_manage_at_tables" ON airtable_tables
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM airtable_bases b
      JOIN airtable_connections c ON c.id = b.connection_id
      WHERE b.id = base_id AND c.company_id = auth_company_id()
    )
  );

-- Branding themes
CREATE POLICY "company_members_manage_themes" ON branding_themes
  FOR ALL USING (company_id = auth_company_id());

-- Document templates
CREATE POLICY "company_members_manage_templates" ON document_templates
  FOR ALL USING (company_id = auth_company_id());

-- Field mappings: scoped via template ownership
CREATE POLICY "company_members_manage_mappings" ON field_mappings
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM document_templates t
      WHERE t.id = template_id AND t.company_id = auth_company_id()
    )
  );

-- Generation jobs
CREATE POLICY "company_members_manage_jobs" ON generation_jobs
  FOR ALL USING (company_id = auth_company_id());

-- Generated documents
CREATE POLICY "company_members_manage_docs" ON generated_documents
  FOR ALL USING (company_id = auth_company_id());
