/**
 * Template rendering engine for PDF generation.
 *
 * Supports:
 *   {{variable}}        — HTML-escaped field value
 *   {{{variable}}}      — Raw (unescaped) field value
 *   {{#each lineItems}}...{{/each}}  — Line item loops
 *   {{item.field_name}} — Field access inside each blocks
 *   {{@index}}          — 0-based loop index inside each blocks
 *   {{#if fieldName}}...{{/if}}      — Truthy check
 *   {{#unless fieldName}}...{{/unless}} — Falsy check
 *   {{formatCurrency value}}         — Currency helper
 *   {{formatDate value "format"}}    — Date formatting helper
 *   {{upper value}}                  — Uppercase helper
 *   {{lower value}}                  — Lowercase helper
 *
 * Returns a complete HTML document string ready for Puppeteer.
 */

import type { DocumentTemplate, TemplateRenderContext } from '@/lib/types/pdf'

// ---------------------------------------------------------------------------
// HTML escaping
// ---------------------------------------------------------------------------

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// ---------------------------------------------------------------------------
// Built-in helpers
// ---------------------------------------------------------------------------

function helperFormatCurrency(value: string): string {
  const num = parseFloat(value.replace(/[^0-9.-]/g, ''))
  if (isNaN(num)) return value
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num)
}

function helperFormatDate(value: string, format: string): string {
  try {
    const d = new Date(value)
    if (isNaN(d.getTime())) return value
    const pad = (n: number) => String(n).padStart(2, '0')
    const month = pad(d.getMonth() + 1)
    const day = pad(d.getDate())
    const year = String(d.getFullYear())
    const hours24 = d.getHours()
    const hours12 = hours24 % 12 || 12
    const minutes = pad(d.getMinutes())
    const ampm = hours24 < 12 ? 'AM' : 'PM'
    return format
      .replace('MM', month)
      .replace('DD', day)
      .replace('YYYY', year)
      .replace('YY', year.slice(-2))
      .replace('HH', pad(hours24))
      .replace('hh', pad(hours12))
      .replace('h', String(hours12))
      .replace('mm', minutes)
      .replace('A', ampm)
  } catch {
    return value
  }
}

// ---------------------------------------------------------------------------
// Helper expression processor
// ---------------------------------------------------------------------------

/**
 * Evaluates a helper expression like:
 *   formatCurrency someValue
 *   formatDate someValue "MM/DD/YYYY"
 *   upper someValue
 *   lower someValue
 * Returns the processed string or null if not a recognised helper.
 */
function evalHelper(
  expression: string,
  fieldValue: (key: string) => string
): string | null {
  const trimmed = expression.trim()

  // formatCurrency <value>
  const currMatch = trimmed.match(/^formatCurrency\s+(\S+)$/)
  if (currMatch) {
    return helperFormatCurrency(fieldValue(currMatch[1]))
  }

  // formatDate <value> "<format>"
  const dateMatch = trimmed.match(/^formatDate\s+(\S+)\s+"([^"]+)"$/)
  if (dateMatch) {
    return helperFormatDate(fieldValue(dateMatch[1]), dateMatch[2])
  }

  // upper <value>
  const upperMatch = trimmed.match(/^upper\s+(\S+)$/)
  if (upperMatch) {
    return fieldValue(upperMatch[1]).toUpperCase()
  }

  // lower <value>
  const lowerMatch = trimmed.match(/^lower\s+(\S+)$/)
  if (lowerMatch) {
    return fieldValue(lowerMatch[1]).toLowerCase()
  }

  return null
}

// ---------------------------------------------------------------------------
// Core resolution helpers
// ---------------------------------------------------------------------------

/**
 * Resolve a variable name against the top-level render context.
 * Returns the field string or empty string if not found.
 */
function resolveField(name: string, context: TemplateRenderContext): string {
  if (name === 'generatedAt') return context.generatedAt
  if (name === 'recordName') return context.recordName
  return context.fields[name] ?? ''
}

/**
 * Resolve a variable name against a line item map.
 * Supports both `field_name` and `item.field_name` syntax.
 */
function resolveItemField(name: string, item: Record<string, string>): string {
  const key = name.startsWith('item.') ? name.slice(5) : name
  return item[key] ?? ''
}

// ---------------------------------------------------------------------------
// Block processors
// ---------------------------------------------------------------------------

/**
 * Process {{#each lineItems}}...{{/each}} blocks.
 * Replaces each block with repeated inner HTML, one repetition per line item.
 */
function processEachBlocks(html: string, context: TemplateRenderContext): string {
  return html.replace(
    /\{\{#each\s+lineItems\}\}([\s\S]*?)\{\{\/each\}\}/g,
    (_match, inner: string) => {
      if (!context.lineItems || context.lineItems.length === 0) return ''
      return context.lineItems
        .map((item, index) => {
          let rendered = inner

          // Replace {{@index}} with current index
          rendered = rendered.replace(/\{\{@index\}\}/g, String(index))

          // Replace {{{item.field}}} and {{{field}}} (unescaped) within each block
          rendered = rendered.replace(/\{\{\{([\w.]+)\}\}\}/g, (_m, key: string) => {
            return resolveItemField(key, item)
          })

          // Replace {{item.field}} and {{field}} (escaped) within each block
          // Also handle helpers inside each blocks: {{formatCurrency item.amount}}
          rendered = rendered.replace(/\{\{([^}]+)\}\}/g, (_m, expr: string) => {
            const trimmedExpr = expr.trim()

            // Helper expressions
            const helperResult = evalHelper(trimmedExpr, (k) => resolveItemField(k, item))
            if (helperResult !== null) return escapeHtml(helperResult)

            // Plain field reference
            return escapeHtml(resolveItemField(trimmedExpr, item))
          })

          return rendered
        })
        .join('\n')
    }
  )
}

/**
 * Process {{#if fieldName}}...{{/if}} blocks.
 */
function processIfBlocks(html: string, context: TemplateRenderContext): string {
  return html.replace(
    /\{\{#if\s+(\w+)\}\}([\s\S]*?)\{\{\/if\}\}/g,
    (_match, fieldName: string, inner: string) => {
      const value = resolveField(fieldName, context)
      return value && value !== 'false' && value !== '0' ? inner : ''
    }
  )
}

/**
 * Process {{#unless fieldName}}...{{/unless}} blocks.
 */
function processUnlessBlocks(html: string, context: TemplateRenderContext): string {
  return html.replace(
    /\{\{#unless\s+(\w+)\}\}([\s\S]*?)\{\{\/unless\}\}/g,
    (_match, fieldName: string, inner: string) => {
      const value = resolveField(fieldName, context)
      return !value || value === 'false' || value === '0' ? inner : ''
    }
  )
}

/**
 * Process {{{variable}}} — raw (unescaped) output.
 */
function processRawVariables(html: string, context: TemplateRenderContext): string {
  return html.replace(/\{\{\{(\w+)\}\}\}/g, (_match, name: string) => {
    return resolveField(name, context)
  })
}

/**
 * Process {{variable}} and {{helper ...}} — escaped output.
 */
function processEscapedVariables(html: string, context: TemplateRenderContext): string {
  return html.replace(/\{\{([^}]+)\}\}/g, (_match, expr: string) => {
    const trimmedExpr = expr.trim()

    // Skip block helpers (they've already been processed)
    if (
      trimmedExpr.startsWith('#') ||
      trimmedExpr.startsWith('/') ||
      trimmedExpr === '@index'
    ) {
      return ''
    }

    // Try built-in helpers
    const helperResult = evalHelper(trimmedExpr, (k) => resolveField(k, context))
    if (helperResult !== null) return escapeHtml(helperResult)

    // Plain field reference
    return escapeHtml(resolveField(trimmedExpr, context))
  })
}

// ---------------------------------------------------------------------------
// CSS reset + print media query
// ---------------------------------------------------------------------------

const BASE_CSS = `
/* ── Base Reset ─────────────────────────────────────── */
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html, body {
  font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto,
    'Helvetica Neue', Arial, sans-serif;
  font-size: 14px;
  line-height: 1.5;
  color: #111827;
  background: #ffffff;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

img {
  max-width: 100%;
  display: block;
}

table {
  border-collapse: collapse;
  width: 100%;
}

/* ── Print Media Query ───────────────────────────────── */
@media print {
  body {
    margin: 0;
    padding: 0;
  }

  .no-print {
    display: none !important;
  }

  .page-break {
    page-break-before: always;
    break-before: page;
  }

  .avoid-break {
    page-break-inside: avoid;
    break-inside: avoid;
  }

  a {
    text-decoration: none;
    color: inherit;
  }
}
`.trim()

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Render a DocumentTemplate with the given TemplateRenderContext.
 * Returns a complete HTML document string ready for Puppeteer.
 */
export function renderTemplate(
  template: DocumentTemplate,
  context: TemplateRenderContext
): string {
  let html = template.htmlContent

  // Process block constructs first (order matters)
  html = processEachBlocks(html, context)
  html = processIfBlocks(html, context)
  html = processUnlessBlocks(html, context)
  // Then variable substitution
  html = processRawVariables(html, context)
  html = processEscapedVariables(html, context)

  // Build the final HTML document
  const combinedCss = [BASE_CSS, template.cssContent].filter(Boolean).join('\n\n')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="generated-at" content="${escapeHtml(context.generatedAt)}" />
  <style>
${combinedCss}
  </style>
</head>
<body>
${html}
</body>
</html>`
}
