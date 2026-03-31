# AirPDF — Airtable-to-PDF Document Generator

A production-ready SaaS application for generating beautiful, branded PDF documents directly from Airtable records. Connect your Airtable base, build an HTML/CSS template, map fields, and generate pixel-perfect PDFs in seconds.

---

## Architecture Overview

```
Stack:        Next.js 16 (App Router) · TypeScript 5 · Tailwind CSS v4
Database:     Supabase (PostgreSQL) with Row Level Security
Auth:         Supabase Auth (email/password, invitation-only)
PDF Engine:   puppeteer-core + system Chromium (headless Chrome)
Storage:      Supabase Storage (signed URLs, 7-day expiry)
Queue:        Supabase-backed job table (MVP, polling-based)
Templates:    HTML/CSS + custom Mustache-like rendering engine
```

### Why Puppeteer for PDF?

| Approach | Quality | CSS Support | Server Setup | Verdict |
|---|---|---|---|---|
| Puppeteer (headless Chrome) | ★★★★★ | Full | Needs Chrome binary | **Chosen** |
| @react-pdf/renderer | ★★★☆☆ | Limited | None | No arbitrary HTML |
| jsPDF + html2canvas | ★★★☆☆ | Partial | None | Client-side only |
| wkhtmltopdf | ★★★★☆ | Good | Binary needed | Outdated |

Puppeteer gives pixel-perfect output with full CSS support, images, and proper page breaks.

---

## Folder Structure

```
clientportals/
├── app/
│   ├── (auth)/login/               # Login page
│   ├── (internal)/                 # Authenticated app shell
│   │   ├── layout.tsx              # Sidebar + TopBar wrapper
│   │   ├── dashboard/              # Dashboard with stats
│   │   ├── connections/            # Airtable connection management
│   │   ├── templates/              # Document template management
│   │   │   └── [id]/
│   │   │       ├── page.tsx        # HTML/CSS template editor
│   │   │       ├── mapping/        # Field mapping UI
│   │   │       └── generate/       # Generate PDF from record
│   │   ├── documents/              # Generated document library
│   │   └── jobs/                   # Generation job history
│   └── api/
│       ├── airtable/               # Airtable proxy routes (bases/tables/records)
│       ├── connections/            # CRUD for Airtable connections
│       ├── templates/              # CRUD for document templates
│       │   └── [id]/mappings/      # Field mapping CRUD
│       ├── pdf/generate/           # PDF generation endpoint
│       ├── documents/              # Generated document CRUD
│       └── jobs/                   # Job history API
├── components/
│   ├── layout/                     # Sidebar, TopBar
│   ├── ui/                         # Design system primitives
│   ├── connections/                # Connection management components
│   ├── templates/                  # Template editor, field mapper, cards
│   ├── documents/                  # Document card
│   └── jobs/                       # Job row
├── lib/
│   ├── supabase/                   # Server/client Supabase helpers
│   ├── airtable/                   # Airtable REST API client + mock adapter
│   ├── pdf/
│   │   ├── engine.ts               # Puppeteer PDF generation
│   │   ├── renderer.ts             # Template variable engine
│   │   └── templates/              # Starter themes (proposal/invoice/report)
│   ├── jobs/                       # Job processing logic
│   └── types/                      # TypeScript type definitions
└── supabase/
    └── migrations/
        ├── 001_initial_schema.sql  # Base studio schema
        └── 002_pdf_generator_schema.sql  # PDF generator tables
```

---

## Database Schema (PDF Generator)

New tables added by migration `002`:

| Table | Purpose |
|---|---|
| `airtable_connections` | Stores PAT tokens (per company) |
| `airtable_bases` | Cached base metadata |
| `airtable_tables` | Cached table schema + field definitions |
| `document_templates` | HTML/CSS templates with paper settings |
| `field_mappings` | Variable → Airtable field mappings |
| `generation_jobs` | Job tracking (pending/processing/completed/failed) |
| `generated_documents` | Output PDF metadata + storage URLs |
| `branding_themes` | Reusable brand color/font presets |

All tables have Row Level Security scoped to `company_id`.

---

## Template Engine Syntax

```html
<!-- Simple field substitution -->
<h1>{{client_name}}</h1>

<!-- Unescaped HTML (for rich text fields) -->
<div>{{{rich_text_body}}}</div>

<!-- Line item loops -->
<table>
  {{#each lineItems}}
  <tr>
    <td>{{item.description}}</td>
    <td>{{item.quantity}}</td>
    <td>{{item.unit_price}}</td>
  </tr>
  {{/each}}
</table>

<!-- Conditionals -->
{{#if discount}}
<p>Discount: {{discount}}</p>
{{/if}}

<!-- Built-in helpers -->
<span>{{formatCurrency total_amount}}</span>
<span>{{formatDate invoice_date "MM/DD/YYYY"}}</span>
```

---

## Getting Started

### 1. Prerequisites

- Node.js 18+
- A Supabase project
- Chromium or Google Chrome installed locally

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.local.example .env.local
```

Fill in:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CHROMIUM_EXECUTABLE_PATH`

**Installing Chromium (Ubuntu/Debian):**
```bash
sudo apt-get update && sudo apt-get install -y chromium-browser
# CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium-browser
```

**macOS (Chrome installed):**
```
CHROMIUM_EXECUTABLE_PATH=/Applications/Google Chrome.app/Contents/MacOS/Google Chrome
```

### 4. Run database migrations

In your Supabase SQL Editor, run in order:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_pdf_generator_schema.sql`

### 5. Create a Supabase Storage bucket

Supabase dashboard → Storage → Create bucket:
- **Name:** `documents`
- **Public:** No (private, signed URLs)

### 6. Invite the first user

Supabase → Authentication → Users → Invite user, then run:

```sql
-- After the user signs up, set their company and role
UPDATE profiles
SET role = 'admin', full_name = 'Your Name'
WHERE id = 'your-auth-user-uuid';
```

### 7. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Connecting Airtable

1. **Connections** → **Add Connection**
2. Create a PAT at [airtable.com/account](https://airtable.com/account)
   Required scopes: `schema.bases:read`, `data.records:read`, `data.records:write`
3. Paste token and save

---

## Generating Your First PDF

1. Add an Airtable connection
2. **Templates** → **New Template** → 4-step wizard (connection → base → table → name)
3. **Editor** tab → customise the HTML/CSS template
4. **Field Mapping** tab → map `{{variable_name}}` to Airtable fields
5. **Generate PDF** tab → pick a record → Generate

---

## Starter Templates

Three production-quality starters are included:

| Template | Use Case |
|---|---|
| **Client Proposal** | Branded proposal with cover, scope, pricing table, signature block |
| **Invoice** | Clean invoice with line items, totals, payment terms |
| **Report / Summary** | Data report with KPI stats, data table, findings |

---

## Deployment

### Docker (Recommended for production)

```dockerfile
FROM node:20-alpine
RUN apk add --no-cache chromium
ENV CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium-browser
WORKDIR /app
COPY . .
RUN npm ci && npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

### Vercel / Serverless

Replace `puppeteer-core` with `@sparticuz/chromium-min` for serverless Chromium:

```bash
npm install @sparticuz/chromium-min
```

Update `lib/pdf/engine.ts` to use its `executablePath()` API. See the
[@sparticuz/chromium docs](https://github.com/Sparticuz/chromium) for details.

### Railway / Render

Use the Docker approach — these platforms support persistent containers.

---

## Roadmap

Scaffolded but not yet implemented:

- Drag-and-drop visual template builder
- Batch generation (entire view)
- Linked-record line items from related tables
- Conditional logic UI
- Email delivery of generated PDFs
- Google Drive / Dropbox integration
- Webhook endpoints (Zapier/Make triggers)
- Public REST API with API key auth
- E-signature integration
- Template versioning
- Usage limits / billing

---

## Security

- PAT tokens stored in DB — consider encrypting with `pgcrypto` in production
- All API routes enforce auth + company ownership checks
- RLS enabled on all tables
- Tokens never logged or returned to client
- Signed download URLs expire after 7 days

---

## License

Private — all rights reserved.
