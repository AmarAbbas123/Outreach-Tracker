import { useState } from 'react'
import { Monitor, Smartphone } from 'lucide-react'
import { buildPreviewHtml } from '../../utils/templateMeta'

export default function TemplatePreview({
  html,
  text = '',
  subject = '',
  height = 520,
}: {
  html?: string
  text?: string
  subject?: string
  height?: number
}) {
  const [mode, setMode] = useState<'desktop' | 'mobile'>('desktop')
  const frameHtml = buildPreviewHtml(html || '', text, subject)

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/70">
          <button
            type="button"
            onClick={() => setMode('desktop')}
            disabled={mode === 'desktop'}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all ${
              mode === 'desktop'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-900 cursor-pointer'
            }`}
          >
            <Monitor size={13} />
            <span>Desktop</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('mobile')}
            disabled={mode === 'mobile'}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all ${
              mode === 'mobile'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-900 cursor-pointer'
            }`}
          >
            <Smartphone size={13} />
            <span>Mobile</span>
          </button>
        </div>

        <span className="text-[11px] font-mono text-slate-400">
          {mode === 'desktop' ? '680px container' : '375px viewport'} (sandboxed)
        </span>
      </div>

      <div className="bg-slate-100/80 border border-slate-200 rounded-2xl p-3 flex justify-center overflow-auto">
        <iframe
          title="Email preview"
          srcDoc={frameHtml}
          sandbox=""
          style={{
            width: mode === 'desktop' ? '100%' : '375px',
            maxWidth: '680px',
            height: `${height}px`,
            border: '1px solid #e2e8f0',
            borderRadius: '10px',
            background: '#ffffff',
          }}
        />
      </div>
    </div>
  )
}

export function TemplateThumbnail({
  html,
  text = '',
  subject = '',
}: {
  html?: string
  text?: string
  subject?: string
}) {
  const frameHtml = buildPreviewHtml(html || '', text, subject)

  return (
    <div className="relative h-36 bg-slate-100 border-b border-slate-200/80 overflow-hidden select-none">
      <iframe
        title="Template thumbnail"
        srcDoc={frameHtml}
        sandbox=""
        tabIndex={-1}
        className="pointer-events-none origin-top-left bg-white border-0"
        style={{
          width: '680px',
          height: '440px',
          transform: 'scale(0.42)',
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-white/60 pointer-events-none" />
    </div>
  )
}
