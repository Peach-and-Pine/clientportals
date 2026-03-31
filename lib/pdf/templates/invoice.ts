import type { StarterTemplate } from '@/lib/types/pdf'

export const invoiceTemplate: StarterTemplate = {
  id: 'starter-invoice',
  name: 'Professional Invoice',
  description: 'Classic professional invoice with line items, totals, and payment details',
  category: 'invoice',

  // ------------------------------------------------------------------
  // CSS
  // ------------------------------------------------------------------
  cssContent: `
:root {
  --brand: #0f172a;
  --brand-mid: #1e293b;
  --accent: #3b82f6;
  --accent-light: #eff6ff;
  --text-primary: #0f172a;
  --text-secondary: #475569;
  --text-muted: #94a3b8;
  --border: #e2e8f0;
  --bg-light: #f8fafc;
  --bg-white: #ffffff;
  --paid-green: #059669;
  --danger: #dc2626;
  --font-sans: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto,
    'Helvetica Neue', Arial, sans-serif;
  --font-mono: 'SF Mono', 'Fira Code', 'Fira Mono', 'Roboto Mono', monospace;
}

body {
  font-family: var(--font-sans);
  color: var(--text-primary);
  background: var(--bg-white);
  font-size: 13px;
  line-height: 1.55;
}

/* ── Page wrapper ──────────────────────────────────────────────── */
.page {
  max-width: 800px;
  margin: 0 auto;
  padding: 48px 56px;
}

/* ── Header ────────────────────────────────────────────────────── */
.invoice-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 40px;
  padding-bottom: 32px;
  border-bottom: 3px solid var(--brand);
}

.company-info {
  flex: 1;
}

.company-logo {
  max-height: 56px;
  max-width: 180px;
  margin-bottom: 12px;
  object-fit: contain;
}

.company-logo.hidden {
  display: none;
}

.company-name {
  font-size: 20px;
  font-weight: 800;
  color: var(--text-primary);
  letter-spacing: -0.02em;
}

.invoice-badge-wrapper {
  text-align: right;
}

.invoice-badge {
  display: inline-block;
  background: var(--brand);
  color: #ffffff;
  font-size: 28px;
  font-weight: 800;
  letter-spacing: 0.06em;
  padding: 10px 24px 10px 20px;
  border-radius: 4px;
  margin-bottom: 16px;
}

.invoice-meta {
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.8;
  text-align: right;
}

.invoice-meta .meta-row {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.invoice-meta .meta-label {
  color: var(--text-muted);
  font-weight: 500;
  min-width: 80px;
  text-align: right;
}

.invoice-meta .meta-value {
  font-weight: 600;
  color: var(--text-primary);
  min-width: 110px;
  text-align: right;
}

/* ── Bill To / Invoice Details ─────────────────────────────────── */
.invoice-parties {
  display: flex;
  justify-content: space-between;
  margin-bottom: 36px;
  gap: 32px;
}

.bill-to {
  flex: 1;
}

.bill-to-label {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 10px;
  padding-bottom: 6px;
  border-bottom: 2px solid var(--accent-light);
}

.bill-to-name {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 4px;
}

.bill-to-detail {
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.7;
}

/* ── Line items table ──────────────────────────────────────────── */
.items-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 0;
  font-size: 13px;
}

.items-table thead tr {
  background: var(--bg-light);
  border-top: 2px solid var(--border);
  border-bottom: 2px solid var(--border);
}

.items-table thead th {
  padding: 11px 14px;
  text-align: left;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-secondary);
}

.items-table thead th.num-col,
.items-table tbody td.num-col {
  text-align: center;
  width: 36px;
}

.items-table thead th.right,
.items-table tbody td.right {
  text-align: right;
}

.items-table tbody tr {
  border-bottom: 1px solid var(--border);
  page-break-inside: avoid;
  break-inside: avoid;
}

.items-table tbody td {
  padding: 13px 14px;
  vertical-align: top;
}

.items-table tbody td .item-name {
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 3px;
}

.items-table tbody td .item-desc {
  font-size: 12px;
  color: var(--text-muted);
  line-height: 1.5;
}

.row-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  background: var(--bg-light);
  border: 1px solid var(--border);
  border-radius: 50%;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
}

/* ── Summary / Totals ──────────────────────────────────────────── */
.invoice-summary {
  display: flex;
  justify-content: flex-end;
  margin-top: 0;
  border-top: none;
}

.summary-table {
  width: 280px;
  border-collapse: collapse;
  font-size: 13px;
}

.summary-table td {
  padding: 7px 14px;
}

.summary-table .label-cell {
  color: var(--text-secondary);
  font-weight: 500;
}

.summary-table .value-cell {
  text-align: right;
  font-weight: 600;
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: 12.5px;
}

.summary-table tr.subtotal-row {
  border-bottom: 1px solid var(--border);
}

.summary-table tr.divider td {
  padding-top: 12px;
}

.total-due-row {
  page-break-inside: avoid;
  break-inside: avoid;
}

.total-due-card {
  background: var(--accent);
  color: #ffffff;
  padding: 16px 14px 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-radius: 6px;
  margin-top: 12px;
}

.total-due-card .total-label {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0.85;
}

.total-due-card .total-amount {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
  font-family: var(--font-mono);
}

/* ── Payment / Terms / Notes ───────────────────────────────────── */
.invoice-footer-section {
  margin-top: 40px;
  padding-top: 32px;
  border-top: 1px solid var(--border);
}

.footer-grid {
  display: flex;
  gap: 40px;
}

.footer-block {
  flex: 1;
}

.footer-block-title {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 8px;
}

.footer-block-body {
  font-size: 12px;
  color: var(--text-secondary);
  line-height: 1.7;
  white-space: pre-line;
}

/* ── Thank you ─────────────────────────────────────────────────── */
.thank-you {
  text-align: center;
  margin-top: 44px;
  padding-top: 24px;
  border-top: 1px dashed var(--border);
}

.thank-you-text {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.01em;
  margin-bottom: 6px;
}

.thank-you-sub {
  font-size: 12px;
  color: var(--text-muted);
}
  `.trim(),

  // ------------------------------------------------------------------
  // HTML
  // ------------------------------------------------------------------
  htmlContent: `
<!-- ═══════════════════════════════════════════════════════════════
     INVOICE TEMPLATE
     Variables: logo_url, company_name, invoice_number, invoice_date,
                due_date, client_name, client_address, client_email,
                discount, tax_rate, payment_terms, notes
     Line items: name, description, qty, rate, amount
═══════════════════════════════════════════════════════════════ -->

<div class="page">

  <!-- Header -->
  <div class="invoice-header">
    <div class="company-info">
      <img
        src="{{logo_url}}"
        alt="{{company_name}}"
        class="company-logo{{#unless logo_url}} hidden{{/unless}}"
      />
      <div class="company-name">{{company_name}}</div>
    </div>
    <div class="invoice-badge-wrapper">
      <div class="invoice-badge">INVOICE</div>
      <div class="invoice-meta">
        <div class="meta-row">
          <span class="meta-label">Invoice&nbsp;#</span>
          <span class="meta-value">{{invoice_number}}</span>
        </div>
        <div class="meta-row">
          <span class="meta-label">Date</span>
          <span class="meta-value">{{invoice_date}}</span>
        </div>
        <div class="meta-row">
          <span class="meta-label">Due Date</span>
          <span class="meta-value">{{due_date}}</span>
        </div>
      </div>
    </div>
  </div>

  <!-- Bill To -->
  <div class="invoice-parties">
    <div class="bill-to">
      <div class="bill-to-label">Bill To</div>
      <div class="bill-to-name">{{client_name}}</div>
      <div class="bill-to-detail">{{client_address}}</div>
      <div class="bill-to-detail">{{client_email}}</div>
    </div>
  </div>

  <!-- Line Items -->
  <table class="items-table">
    <thead>
      <tr>
        <th class="num-col">#</th>
        <th style="width:40%;">Description</th>
        <th style="width:12%; text-align:center;">Qty</th>
        <th style="width:16%;" class="right">Rate</th>
        <th style="width:16%;" class="right">Amount</th>
      </tr>
    </thead>
    <tbody>
      {{#each lineItems}}
      <tr>
        <td class="num-col">
          <span class="row-num">{{@index}}</span>
        </td>
        <td>
          <div class="item-name">{{item.name}}</div>
          <div class="item-desc">{{item.description}}</div>
        </td>
        <td style="text-align:center;">{{item.qty}}</td>
        <td class="right">{{item.rate}}</td>
        <td class="right" style="font-weight:600;">{{item.amount}}</td>
      </tr>
      {{/each}}
    </tbody>
  </table>

  <!-- Totals summary -->
  <div class="invoice-summary">
    <div>
      <table class="summary-table">
        <tbody>
          <tr class="subtotal-row">
            <td class="label-cell">Subtotal</td>
            <td class="value-cell">{{subtotal}}</td>
          </tr>
          <tr>
            <td class="label-cell">Discount</td>
            <td class="value-cell">{{discount}}</td>
          </tr>
          <tr>
            <td class="label-cell">Tax ({{tax_rate}}%)</td>
            <td class="value-cell">{{tax}}</td>
          </tr>
        </tbody>
      </table>
      <div class="total-due-row avoid-break">
        <div class="total-due-card">
          <span class="total-label">Total Due</span>
          <span class="total-amount">{{total_amount}}</span>
        </div>
      </div>
    </div>
  </div>

  <!-- Payment Terms + Notes -->
  <div class="invoice-footer-section">
    <div class="footer-grid">
      <div class="footer-block">
        <div class="footer-block-title">Payment Terms</div>
        <div class="footer-block-body">{{payment_terms}}</div>
      </div>
      <div class="footer-block">
        <div class="footer-block-title">Notes</div>
        <div class="footer-block-body">{{{notes}}}</div>
      </div>
    </div>
  </div>

  <!-- Thank you -->
  <div class="thank-you">
    <div class="thank-you-text">Thank you for your business!</div>
    <div class="thank-you-sub">
      Questions? Contact us at any time. We appreciate your trust.
    </div>
    <div style="margin-top:16px; font-size:11px; color:#cbd5e1;">
      Generated on {{generatedAt}}
    </div>
  </div>

</div>
  `.trim(),
}
