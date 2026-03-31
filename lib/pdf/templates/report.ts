import type { StarterTemplate } from '@/lib/types/pdf'

export const reportTemplate: StarterTemplate = {
  id: 'starter-report',
  name: 'Summary Report',
  description: 'Clean data report with executive summary, KPI metrics, and tabular data',
  category: 'report',

  // ------------------------------------------------------------------
  // CSS
  // ------------------------------------------------------------------
  cssContent: `
:root {
  --brand: #1e3a5f;
  --brand-mid: #2563eb;
  --accent: #10b981;
  --accent-warm: #f59e0b;
  --accent-pink: #ec4899;
  --text-primary: #1e293b;
  --text-secondary: #475569;
  --text-muted: #94a3b8;
  --border: #e2e8f0;
  --bg-light: #f8fafc;
  --bg-white: #ffffff;
  --font-sans: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto,
    'Helvetica Neue', Arial, sans-serif;
  --font-mono: 'SF Mono', 'Fira Code', 'Fira Mono', 'Roboto Mono', monospace;
}

body {
  font-family: var(--font-sans);
  color: var(--text-primary);
  background: var(--bg-white);
  font-size: 13px;
  line-height: 1.6;
}

/* ── Page wrapper ──────────────────────────────────────────────── */
.page {
  padding: 0;
}

/* ── Report header bar ─────────────────────────────────────────── */
.report-header {
  background: var(--brand);
  color: #ffffff;
  padding: 36px 56px 32px;
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
}

.report-title-block {
  flex: 1;
}

.report-eyebrow {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: rgba(255,255,255,0.5);
  margin-bottom: 8px;
}

.report-title {
  font-size: 32px;
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.1;
  color: #ffffff;
}

.report-date-block {
  text-align: right;
  min-width: 160px;
}

.report-date-label {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(255,255,255,0.45);
  margin-bottom: 4px;
}

.report-date-range {
  font-size: 14px;
  font-weight: 600;
  color: rgba(255,255,255,0.9);
}

/* ── Accent stripe under header ────────────────────────────────── */
.header-stripe {
  height: 4px;
  background: linear-gradient(90deg, var(--brand-mid) 0%, var(--accent) 50%, var(--accent-warm) 100%);
}

/* ── Content area ──────────────────────────────────────────────── */
.content {
  padding: 40px 56px;
}

/* ── Section ───────────────────────────────────────────────────── */
.section {
  margin-bottom: 40px;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}

.section-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--brand-mid);
  flex-shrink: 0;
}

.section-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.01em;
}

.section-divider {
  flex: 1;
  height: 1px;
  background: var(--border);
}

/* ── Executive summary ─────────────────────────────────────────── */
.summary-box {
  background: var(--bg-light);
  border-left: 4px solid var(--brand-mid);
  padding: 20px 24px;
  border-radius: 0 8px 8px 0;
  color: var(--text-secondary);
  font-size: 13.5px;
  line-height: 1.8;
  white-space: pre-line;
}

/* ── KPI Metrics ───────────────────────────────────────────────── */
.metrics-grid {
  display: flex;
  gap: 20px;
  page-break-inside: avoid;
  break-inside: avoid;
}

.metric-card {
  flex: 1;
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 20px 22px;
  background: var(--bg-white);
  position: relative;
  overflow: hidden;
}

.metric-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
}

.metric-card:nth-child(1)::before { background: var(--brand-mid); }
.metric-card:nth-child(2)::before { background: var(--accent); }
.metric-card:nth-child(3)::before { background: var(--accent-warm); }

.metric-label {
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: var(--text-muted);
  margin-bottom: 10px;
}

.metric-value {
  font-size: 30px;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--text-primary);
  line-height: 1;
  font-family: var(--font-mono);
}

/* ── Data table ────────────────────────────────────────────────── */
.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
}

.data-table thead tr {
  background: var(--brand);
}

.data-table thead th {
  padding: 11px 14px;
  text-align: left;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(255,255,255,0.85);
}

.data-table thead th:last-child {
  text-align: right;
}

.data-table tbody tr {
  border-bottom: 1px solid var(--border);
  page-break-inside: avoid;
  break-inside: avoid;
}

.data-table tbody tr:nth-child(even) {
  background: var(--bg-light);
}

.data-table tbody td {
  padding: 12px 14px;
  color: var(--text-secondary);
  vertical-align: top;
}

.data-table tbody td:first-child {
  font-weight: 600;
  color: var(--text-primary);
}

.data-table tbody td:last-child {
  text-align: right;
  font-weight: 600;
  font-family: var(--font-mono);
  font-size: 12px;
}

/* ── Findings / Notes ──────────────────────────────────────────── */
.findings-box {
  background: #fffbeb;
  border: 1px solid #fcd34d;
  border-radius: 8px;
  padding: 20px 24px;
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.75;
  white-space: pre-line;
}

/* ── Report footer ─────────────────────────────────────────────── */
.report-footer {
  margin-top: 40px;
  padding-top: 24px;
  border-top: 2px solid var(--border);
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 11.5px;
  color: var(--text-muted);
}

.report-footer .prepared-by {
  font-weight: 600;
  color: var(--text-secondary);
}

.report-footer .footer-date {
  text-align: right;
}
  `.trim(),

  // ------------------------------------------------------------------
  // HTML
  // ------------------------------------------------------------------
  htmlContent: `
<!-- ═══════════════════════════════════════════════════════════════
     REPORT TEMPLATE
     Variables: report_title, date_range, summary,
                metric_1_label, metric_1_value,
                metric_2_label, metric_2_value,
                metric_3_label, metric_3_value,
                findings, prepared_by, date
     Line items: col1, col2, col3, col4  (or any named columns)
═══════════════════════════════════════════════════════════════ -->

<!-- Report Header Bar -->
<div class="report-header">
  <div class="report-title-block">
    <div class="report-eyebrow">Report &bull; {{recordName}}</div>
    <div class="report-title">{{report_title}}</div>
  </div>
  <div class="report-date-block">
    <div class="report-date-label">Period</div>
    <div class="report-date-range">{{date_range}}</div>
  </div>
</div>
<div class="header-stripe"></div>

<div class="content">

  <!-- Executive Summary -->
  <div class="section">
    <div class="section-header">
      <div class="section-dot"></div>
      <div class="section-title">Executive Summary</div>
      <div class="section-divider"></div>
    </div>
    <div class="summary-box">{{{summary}}}</div>
  </div>

  <!-- Key Metrics -->
  <div class="section avoid-break">
    <div class="section-header">
      <div class="section-dot" style="background:#10b981;"></div>
      <div class="section-title">Key Metrics</div>
      <div class="section-divider"></div>
    </div>
    <div class="metrics-grid">
      <div class="metric-card">
        <div class="metric-label">{{metric_1_label}}</div>
        <div class="metric-value">{{metric_1_value}}</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">{{metric_2_label}}</div>
        <div class="metric-value">{{metric_2_value}}</div>
      </div>
      <div class="metric-card">
        <div class="metric-label">{{metric_3_label}}</div>
        <div class="metric-value">{{metric_3_value}}</div>
      </div>
    </div>
  </div>

  <!-- Data Table -->
  <div class="section">
    <div class="section-header">
      <div class="section-dot" style="background:#f59e0b;"></div>
      <div class="section-title">Data Overview</div>
      <div class="section-divider"></div>
    </div>
    <table class="data-table">
      <thead>
        <tr>
          <th>Item</th>
          <th>Category</th>
          <th>Status</th>
          <th>Value</th>
        </tr>
      </thead>
      <tbody>
        {{#each lineItems}}
        <tr>
          <td>{{item.col1}}</td>
          <td>{{item.col2}}</td>
          <td>{{item.col3}}</td>
          <td>{{item.col4}}</td>
        </tr>
        {{/each}}
      </tbody>
    </table>
  </div>

  <!-- Findings & Notes -->
  <div class="section">
    <div class="section-header">
      <div class="section-dot" style="background:#ec4899;"></div>
      <div class="section-title">Findings &amp; Notes</div>
      <div class="section-divider"></div>
    </div>
    <div class="findings-box">{{{findings}}}</div>
  </div>

  <!-- Report Footer -->
  <div class="report-footer">
    <div>
      <div class="prepared-by">Prepared by: {{prepared_by}}</div>
      <div>Generated on {{generatedAt}}</div>
    </div>
    <div class="footer-date">
      <div>Report Date</div>
      <div style="font-weight:600; color:#475569; font-size:13px;">{{date}}</div>
    </div>
  </div>

</div>
  `.trim(),
}
