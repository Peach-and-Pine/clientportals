'use client'

import { useState, useRef, useCallback } from 'react'
import { Save, Code, Palette, LayoutTemplate, AlignEndHorizontal, Info, Monitor } from 'lucide-react'
import { Button } from '@/components/ui/Button'

type EditorTab = 'html' | 'css' | 'header' | 'footer'

interface TemplateEditorProps {
  initialHtml: string
  initialCss: string
  initialHeaderHtml: string
  initialFooterHtml: string
  templateId: string
  onSave: (data: {
    htmlContent: string
    cssContent: string
    headerHtml: string
    footerHtml: string
  }) => Promise<void>
}

const tabConfig: { id: EditorTab; label: string; icon: React.ReactNode }[] = [
  { id: 'html', label: 'HTML Body', icon: <Code size={13} /> },
  { id: 'css', label: 'CSS', icon: <Palette size={13} /> },
  { id: 'header', label: 'Header', icon: <LayoutTemplate size={13} /> },
  { id: 'footer', label: 'Footer', icon: <AlignEndHorizontal size={13} /> },
]

const variableExamples = [
  { variable: '{{client_name}}', description: 'Text field value' },
  { variable: '{{invoice_date}}', description: 'Date field value' },
  { variable: '{{total_amount}}', description: 'Number / currency field' },
  { variable: '{{line_items}}', description: 'Repeating rows (table)' },
  { variable: '{{notes}}', description: 'Multi-line text field' },
  { variable: '{{company_logo}}', description: 'Attachment URL' },
]

function TemplateEditor({
  initialHtml,
  initialCss,
  initialHeaderHtml,
  initialFooterHtml,
  onSave,
}: TemplateEditorProps) {
  const [activeTab, setActiveTab] = useState<EditorTab>('html')
  const [htmlContent, setHtmlContent] = useState(initialHtml)
  const [cssContent, setCssContent] = useState(initialCss)
  const [headerHtml, setHeaderHtml] = useState(initialHeaderHtml)
  const [footerHtml, setFooterHtml] = useState(initialFooterHtml)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [savedAt, setSavedAt] = useState<Date | null>(null)
  const [showVarRef, setShowVarRef] = useState(true)

  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const currentValue = {
    html: htmlContent,
    css: cssContent,
    header: headerHtml,
    footer: footerHtml,
  }[activeTab]

  const setCurrentValue = useCallback(
    (val: string) => {
      if (activeTab === 'html') setHtmlContent(val)
      else if (activeTab === 'css') setCssContent(val)
      else if (activeTab === 'header') setHeaderHtml(val)
      else setFooterHtml(val)
    },
    [activeTab],
  )

  async function handleSave() {
    setSaving(true)
    setSaveError(null)
    try {
      await onSave({ htmlContent, cssContent, headerHtml, footerHtml })
      setSavedAt(new Date())
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    // Indent with Tab key
    if (e.key === 'Tab') {
      e.preventDefault()
      const ta = e.currentTarget
      const start = ta.selectionStart
      const end = ta.selectionEnd
      const newValue = currentValue.substring(0, start) + '  ' + currentValue.substring(end)
      setCurrentValue(newValue)
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + 2
      })
    }
  }

  const charCount = currentValue.length

  return (
    <div className="flex flex-col h-full min-h-0 gap-0">
      {/* Top toolbar */}
      <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-stone-200 bg-white shrink-0">
        <div className="flex items-center gap-1">
          {tabConfig.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={[
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors duration-100',
                activeTab === tab.id
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900',
              ].join(' ')}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {savedAt && !saveError && (
            <span className="text-xs text-stone-400">
              Saved {savedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
          {saveError && (
            <span className="text-xs text-red-600">{saveError}</span>
          )}
          <span className="text-xs text-stone-400 tabular-nums hidden sm:block">
            {charCount.toLocaleString()} chars
          </span>
          <span className="text-xs text-stone-400 hidden md:block">
            ⌘S to save
          </span>
          <Button variant="primary" size="sm" loading={saving} onClick={handleSave}>
            <Save size={13} />
            Save
          </Button>
        </div>
      </div>

      {/* Main split pane */}
      <div className="flex flex-1 min-h-0 divide-x divide-stone-200">
        {/* Left: Editor */}
        <div className="flex flex-col flex-1 min-w-0 min-h-0">
          <textarea
            ref={textareaRef}
            value={currentValue}
            onChange={(e) => setCurrentValue(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className={[
              'flex-1 min-h-0 w-full resize-none p-4 font-mono text-[13px] leading-relaxed',
              'bg-[#1e1e2e] text-[#cdd6f4] caret-[#cdd6f4]',
              'focus:outline-none',
              'placeholder:text-[#585b70]',
            ].join(' ')}
            placeholder={
              activeTab === 'html'
                ? '<div class="container">\n  <h1>{{client_name}}</h1>\n</div>'
                : activeTab === 'css'
                ? '.container { padding: 40px; }\nh1 { color: #1c1917; }'
                : activeTab === 'header'
                ? '<div class="header">{{company_name}}</div>'
                : '<div class="footer">Page {{page_number}} of {{total_pages}}</div>'
            }
          />
        </div>

        {/* Right: Preview + Variable Reference */}
        <div className="flex flex-col w-[360px] shrink-0 min-h-0 bg-stone-50">
          {/* Preview panel */}
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="flex items-center gap-2 px-4 py-2.5 border-b border-stone-200 bg-white shrink-0">
              <Monitor size={13} className="text-stone-400" />
              <span className="text-xs font-medium text-stone-600">Preview</span>
            </div>
            <div className="flex-1 min-h-0 flex items-center justify-center p-6">
              <div className="text-center">
                <div className="w-10 h-10 rounded-xl bg-stone-200 flex items-center justify-center mx-auto mb-3">
                  <Monitor size={18} className="text-stone-400" />
                </div>
                <p className="text-xs font-medium text-stone-600 mb-1">Live preview</p>
                <p className="text-xs text-stone-400 max-w-[180px] leading-relaxed">
                  Save your template to generate a preview with sample data.
                </p>
              </div>
            </div>
          </div>

          {/* Variable Reference panel */}
          <div className="border-t border-stone-200 shrink-0">
            <button
              type="button"
              onClick={() => setShowVarRef((v) => !v)}
              className="w-full flex items-center justify-between gap-2 px-4 py-2.5 bg-white hover:bg-stone-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Info size={13} className="text-stone-400" />
                <span className="text-xs font-medium text-stone-600">Variable Reference</span>
              </div>
              <span className="text-xs text-stone-400">{showVarRef ? '▲' : '▼'}</span>
            </button>

            {showVarRef && (
              <div className="bg-white border-t border-stone-100 px-4 py-3">
                <p className="text-xs text-stone-500 mb-3 leading-relaxed">
                  Use{' '}
                  <code className="rounded bg-stone-100 px-1 py-0.5 font-mono text-[11px] text-stone-700">
                    {'{{variable_name}}'}
                  </code>{' '}
                  syntax anywhere in your template.
                </p>
                <div className="flex flex-col gap-2">
                  {variableExamples.map(({ variable, description }) => (
                    <div key={variable} className="flex items-center justify-between gap-2">
                      <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] text-stone-700 shrink-0">
                        {variable}
                      </code>
                      <span className="text-xs text-stone-400 text-right">{description}</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-stone-400 mt-3 pt-3 border-t border-stone-100 leading-relaxed">
                  Map variables to Airtable fields on the{' '}
                  <span className="font-medium text-stone-600">Field Mapping</span> page.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export { TemplateEditor }
export type { TemplateEditorProps }
