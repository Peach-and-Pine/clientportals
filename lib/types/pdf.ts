// Types for the PDF generation pipeline

export interface PdfGenerationOptions {
  paperSize: 'A4' | 'Letter' | 'Legal' | 'A3'
  orientation: 'portrait' | 'landscape'
  marginTop: number // mm
  marginRight: number
  marginBottom: number
  marginLeft: number
  headerHtml?: string
  footerHtml?: string
  displayHeaderFooter?: boolean
}

export interface RenderedTemplate {
  html: string // fully resolved HTML with variables replaced
  css: string // custom CSS
}

export interface PdfGenerationResult {
  buffer: Buffer
  pageCount?: number
}

export interface TemplateRenderContext {
  // Top-level record fields (key = variable name, value = formatted string)
  fields: Record<string, string>
  // For repeating sections / line items
  lineItems?: Record<string, string>[]
  // System variables
  generatedAt: string
  recordName: string
}

export interface DocumentTemplate {
  htmlContent: string
  cssContent: string
  headerHtml?: string
  footerHtml?: string
}

export interface StarterTemplate {
  id: string
  name: string
  description: string
  category: 'proposal' | 'invoice' | 'report'
  htmlContent: string
  cssContent: string
  thumbnail?: string
}
