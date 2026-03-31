import type { StarterTemplate } from '@/lib/types/pdf'

export const proposalTemplate: StarterTemplate = {
  id: 'starter-proposal',
  name: 'Client Proposal',
  description: 'Professional client-facing proposal with cover, scope, and pricing sections',
  category: 'proposal',

  // ------------------------------------------------------------------
  // CSS
  // ------------------------------------------------------------------
  cssContent: `
:root {
  --brand: #1a1a2e;
  --brand-light: #16213e;
  --accent: #e94560;
  --text-primary: #111827;
  --text-secondary: #6b7280;
  --text-muted: #9ca3af;
  --border: #e5e7eb;
  --bg-light: #f9fafb;
  --bg-white: #ffffff;
  --success: #059669;
  --font-sans: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto,
    'Helvetica Neue', Arial, sans-serif;
}

body {
  font-family: var(--font-sans);
  color: var(--text-primary);
  background: var(--bg-white);
  font-size: 13px;
  line-height: 1.6;
}

/* ── Cover ─────────────────────────────────────────────────────── */
.cover {
  background: var(--brand);
  color: #ffffff;
  padding: 72px 60px 64px;
  min-height: 280px;
  position: relative;
  overflow: hidden;
}

.cover::before {
  content: '';
  position: absolute;
  top: -80px;
  right: -80px;
  width: 300px;
  height: 300px;
  background: rgba(233, 69, 96, 0.15);
  border-radius: 50%;
}

.cover::after {
  content: '';
  position: absolute;
  bottom: -60px;
  left: 40%;
  width: 200px;
  height: 200px;
  background: rgba(255, 255, 255, 0.04);
  border-radius: 50%;
}

.cover-eyebrow {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 24px;
}

.cover-title {
  font-size: 52px;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.05;
  margin-bottom: 8px;
  color: #ffffff;
}

.cover-subtitle {
  font-size: 22px;
  font-weight: 300;
  color: rgba(255,255,255,0.7);
  margin-bottom: 48px;
}

.cover-meta {
  display: flex;
  gap: 48px;
  margin-top: 8px;
}

.cover-meta-item label {
  display: block;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(255,255,255,0.45);
  margin-bottom: 4px;
}

.cover-meta-item span {
  font-size: 14px;
  color: rgba(255,255,255,0.9);
  font-weight: 500;
}

/* ── Content wrapper ───────────────────────────────────────────── */
.content {
  padding: 0 60px;
}

/* ── Section ───────────────────────────────────────────────────── */
.section {
  padding: 40px 0 32px;
  border-bottom: 1px solid var(--border);
}

.section:last-child {
  border-bottom: none;
}

.section-label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 14px;
}

.section-title {
  font-size: 22px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 16px;
  letter-spacing: -0.02em;
}

.section-body {
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.75;
  white-space: pre-line;
}

/* ── Prepared For card ─────────────────────────────────────────── */
.prepared-for-card {
  background: var(--bg-light);
  border-left: 4px solid var(--accent);
  padding: 20px 24px;
  border-radius: 0 8px 8px 0;
  display: inline-block;
  min-width: 280px;
}

.prepared-for-card .label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-muted);
  margin-bottom: 8px;
}

.prepared-for-card .client-name {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 4px;
}

.prepared-for-card .client-company {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
  margin-bottom: 2px;
}

.prepared-for-card .client-email {
  font-size: 12px;
  color: var(--text-muted);
}

/* ── Pricing table ─────────────────────────────────────────────── */
.pricing-table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 8px;
  font-size: 13px;
}

.pricing-table thead tr {
  background: var(--brand);
  color: #ffffff;
}

.pricing-table thead th {
  padding: 12px 16px;
  text-align: left;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.pricing-table thead th:last-child,
.pricing-table tbody td:last-child,
.pricing-table tfoot td:last-child {
  text-align: right;
}

.pricing-table thead th:nth-child(3),
.pricing-table tbody td:nth-child(3) {
  text-align: center;
}

.pricing-table tbody tr {
  border-bottom: 1px solid var(--border);
  page-break-inside: avoid;
  break-inside: avoid;
}

.pricing-table tbody tr:nth-child(even) {
  background: var(--bg-light);
}

.pricing-table tbody td {
  padding: 14px 16px;
  vertical-align: top;
}

.pricing-table tbody td .item-name {
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 3px;
}

.pricing-table tbody td .item-desc {
  font-size: 12px;
  color: var(--text-muted);
  line-height: 1.5;
}

/* ── Totals ────────────────────────────────────────────────────── */
.totals-wrapper {
  display: flex;
  justify-content: flex-end;
  margin-top: 0;
}

.totals-table {
  width: 300px;
  border-collapse: collapse;
  font-size: 13px;
}

.totals-table td {
  padding: 8px 16px;
}

.totals-table td:first-child {
  color: var(--text-secondary);
  font-weight: 500;
}

.totals-table td:last-child {
  text-align: right;
  font-weight: 600;
  color: var(--text-primary);
}

.totals-table tr.divider td {
  border-top: 2px solid var(--border);
}

.totals-table tr.total-row {
  background: var(--brand);
}

.totals-table tr.total-row td {
  color: #ffffff;
  font-size: 16px;
  font-weight: 700;
  padding: 14px 16px;
}

/* ── Terms ─────────────────────────────────────────────────────── */
.terms-box {
  background: var(--bg-light);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 20px 24px;
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.7;
  white-space: pre-line;
}

/* ── Signature block ───────────────────────────────────────────── */
.signature-grid {
  display: flex;
  gap: 48px;
  margin-top: 12px;
}

.signature-block {
  flex: 1;
  page-break-inside: avoid;
  break-inside: avoid;
}

.signature-line {
  border-bottom: 2px solid var(--text-primary);
  height: 48px;
  margin-bottom: 8px;
}

.signature-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.signature-sub {
  font-size: 11px;
  color: var(--text-muted);
  margin-top: 2px;
}

/* ── Page footer (injected by Puppeteer) ───────────────────────── */
.pdf-footer {
  display: none;
}
  `.trim(),

  // ------------------------------------------------------------------
  // HTML
  // ------------------------------------------------------------------
  htmlContent: `
<!-- ═══════════════════════════════════════════════════════════════
     PROPOSAL TEMPLATE
     Variables: client_name, client_company, client_email,
                proposal_number, date, scope_description,
                subtotal, tax, total_amount, terms, brand_color
     Line items: name, description, qty, unit_price, amount
═══════════════════════════════════════════════════════════════ -->

<!-- Cover Section -->
<div class="cover">
  <div class="cover-eyebrow">Client Proposal</div>
  <div class="cover-title">PROPOSAL</div>
  <div class="cover-subtitle">{{recordName}}</div>
  <div class="cover-meta">
    <div class="cover-meta-item">
      <label>Prepared For</label>
      <span>{{client_name}}</span>
    </div>
    <div class="cover-meta-item">
      <label>Proposal #</label>
      <span>{{proposal_number}}</span>
    </div>
    <div class="cover-meta-item">
      <label>Date</label>
      <span>{{date}}</span>
    </div>
  </div>
</div>

<div class="content">

  <!-- Prepared For -->
  <div class="section">
    <div class="section-label">Prepared For</div>
    <div class="prepared-for-card">
      <div class="label">Client</div>
      <div class="client-name">{{client_name}}</div>
      <div class="client-company">{{client_company}}</div>
      <div class="client-email">{{client_email}}</div>
    </div>
  </div>

  <!-- Scope of Work -->
  <div class="section">
    <div class="section-label">Overview</div>
    <div class="section-title">Scope of Work</div>
    <div class="section-body">{{{scope_description}}}</div>
  </div>

  <!-- Investment / Pricing -->
  <div class="section">
    <div class="section-label">Investment</div>
    <div class="section-title">Pricing Summary</div>

    <table class="pricing-table">
      <thead>
        <tr>
          <th style="width:35%;">Item</th>
          <th style="width:30%;">Description</th>
          <th style="width:10%;">Qty</th>
          <th style="width:12%;">Unit Price</th>
          <th style="width:13%;">Amount</th>
        </tr>
      </thead>
      <tbody>
        {{#each lineItems}}
        <tr>
          <td>
            <div class="item-name">{{item.name}}</div>
          </td>
          <td>
            <div class="item-desc">{{item.description}}</div>
          </td>
          <td style="text-align:center;">{{item.qty}}</td>
          <td style="text-align:right;">{{item.unit_price}}</td>
          <td style="text-align:right; font-weight:600;">{{item.amount}}</td>
        </tr>
        {{/each}}
      </tbody>
    </table>

    <div class="totals-wrapper">
      <table class="totals-table">
        <tbody>
          <tr>
            <td>Subtotal</td>
            <td>{{subtotal}}</td>
          </tr>
          <tr>
            <td>Tax</td>
            <td>{{tax}}</td>
          </tr>
          <tr class="divider total-row">
            <td>Total</td>
            <td>{{total_amount}}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>

  <!-- Terms & Conditions -->
  <div class="section">
    <div class="section-label">Agreement</div>
    <div class="section-title">Terms &amp; Conditions</div>
    <div class="terms-box">{{{terms}}}</div>
  </div>

  <!-- Signature Block -->
  <div class="section">
    <div class="section-label">Signatures</div>
    <div class="section-title">Authorization</div>
    <div class="signature-grid">
      <div class="signature-block">
        <div class="signature-line"></div>
        <div class="signature-label">Client Signature</div>
        <div class="signature-sub">{{client_name}}</div>
        <div class="signature-sub">Date: ___________________________</div>
      </div>
      <div class="signature-block">
        <div class="signature-line"></div>
        <div class="signature-label">Company Signature</div>
        <div class="signature-sub">Authorized Representative</div>
        <div class="signature-sub">Date: ___________________________</div>
      </div>
    </div>
  </div>

  <!-- Footer note -->
  <div style="padding: 24px 0 40px; text-align:center; font-size:11px; color:#9ca3af;">
    Generated on {{generatedAt}} &bull; This proposal is valid for 30 days from the date issued.
  </div>

</div>
  `.trim(),
}
