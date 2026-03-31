/**
 * PDF generation engine powered by puppeteer-core.
 *
 * Looks for a Chromium / Chrome executable in:
 *   1. process.env.CHROMIUM_EXECUTABLE_PATH
 *   2. Common system paths (Linux / Docker friendly)
 *
 * Usage:
 *   const result = await generatePdf(htmlString, options)
 *   // result.buffer is a Buffer containing the PDF bytes
 */

import puppeteerCore from 'puppeteer-core'
import type { PdfGenerationOptions, PdfGenerationResult } from '@/lib/types/pdf'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const FALLBACK_PATHS = [
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/google-chrome',
]

const LAUNCH_ARGS = [
  '--no-sandbox',
  '--disable-setuid-sandbox',
  '--disable-dev-shm-usage',
  '--disable-gpu',
  '--disable-extensions',
  '--disable-background-networking',
  '--disable-default-apps',
  '--disable-translate',
  '--disable-sync',
  '--hide-scrollbars',
  '--metrics-recording-only',
  '--mute-audio',
  '--no-first-run',
  '--safebrowsing-disable-auto-update',
]

const PAPER_FORMAT_MAP: Record<PdfGenerationOptions['paperSize'], string> = {
  A4: 'A4',
  Letter: 'Letter',
  Legal: 'Legal',
  A3: 'A3',
}

// ---------------------------------------------------------------------------
// Executable path resolution
// ---------------------------------------------------------------------------

/**
 * Find the Chrome / Chromium binary to use.
 * Tries env var first, then falls back to common system paths.
 * Throws a descriptive error if nothing is found.
 */
async function resolveExecutablePath(): Promise<string> {
  const envPath = process.env.CHROMIUM_EXECUTABLE_PATH
  if (envPath) {
    return envPath
  }

  // Dynamic import so this file can be loaded in environments where 'fs' is
  // available (Node / Next.js server actions / API routes).
  const { existsSync } = await import('fs')
  for (const candidate of FALLBACK_PATHS) {
    if (existsSync(candidate)) {
      return candidate
    }
  }

  throw new Error(
    [
      'No Chromium / Chrome executable found for PDF generation.',
      '',
      'To fix this, either:',
      '  1. Set the CHROMIUM_EXECUTABLE_PATH environment variable to the path of',
      '     your Chrome / Chromium binary, e.g.:',
      '       CHROMIUM_EXECUTABLE_PATH=/usr/bin/google-chrome-stable',
      '',
      '  2. Install Chromium on your system:',
      '       Ubuntu/Debian : apt-get install chromium-browser',
      '       Alpine (Docker): apk add chromium',
      '',
      `  Paths checked: ${FALLBACK_PATHS.join(', ')}`,
    ].join('\n')
  )
}

// ---------------------------------------------------------------------------
// Margin helper
// ---------------------------------------------------------------------------

/** Convert a number in mm to a Puppeteer margin string like "20mm". */
function mm(value: number): string {
  return `${value}mm`
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Render the given HTML string to a PDF Buffer using Puppeteer.
 *
 * @param html    - Complete HTML document (output of renderTemplate)
 * @param options - Paper size, orientation, margins, optional header/footer
 * @returns       - PdfGenerationResult with a Buffer containing the raw PDF
 */
export async function generatePdf(
  html: string,
  options: PdfGenerationOptions
): Promise<PdfGenerationResult> {
  const executablePath = await resolveExecutablePath()

  const browser = await puppeteerCore.launch({
    executablePath,
    headless: true,
    args: LAUNCH_ARGS,
  })

  try {
    const page = await browser.newPage()

    // Set viewport to match paper dimensions (approximate)
    await page.setViewport({ width: 1200, height: 1600 })

    // Load the HTML and wait for all network requests to settle
    await page.setContent(html, { waitUntil: 'networkidle0' })

    const pdfOptions: Parameters<typeof page.pdf>[0] = {
      format: PAPER_FORMAT_MAP[options.paperSize] as 'A4' | 'Letter' | 'Legal' | 'A3',
      landscape: options.orientation === 'landscape',
      printBackground: true,
      margin: {
        top: mm(options.marginTop),
        right: mm(options.marginRight),
        bottom: mm(options.marginBottom),
        left: mm(options.marginLeft),
      },
    }

    if (options.displayHeaderFooter) {
      pdfOptions.displayHeaderFooter = true
      pdfOptions.headerTemplate = options.headerHtml ?? '<span></span>'
      pdfOptions.footerTemplate =
        options.footerHtml ??
        `<div style="font-size:10px;width:100%;text-align:center;color:#9ca3af;padding:0 20mm;">
          Page <span class="pageNumber"></span> of <span class="totalPages"></span>
         </div>`
    } else {
      pdfOptions.displayHeaderFooter = false
    }

    const pdfBytes = await page.pdf(pdfOptions)

    return {
      buffer: Buffer.from(pdfBytes),
      pageCount: undefined, // Requires PDF parsing; not provided here
    }
  } finally {
    await browser.close()
  }
}
