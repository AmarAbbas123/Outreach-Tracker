import { useState, useEffect, useMemo, useRef } from 'react'
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  Save,
  Code2,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Check,
  Download,
  Sparkles,
  Lock,
  Wand2,
  RefreshCw,
} from 'lucide-react'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import TemplatePreview from '../components/templates/TemplatePreview'
import { copyRichText } from '../utils/copyRichText'
import {
  CATEGORY_LABELS,
  TEMPLATE_STYLES,
  STYLE_LABELS,
  TEMPLATE_VARIABLES,
  runClientEmailChecks,
  downloadTemplateHtmlFile,
  formatSimpleHtml,
  type EmailTemplateItem,
  type TemplateCategory,
  type TemplateStyle,
} from '../utils/templateMeta'

interface ProspectOption {
  _id: string
  domain: string
  pageUrl?: string
  contactName?: string
  contactEmail?: string
  campaign?: {
    _id: string
    name: string
    targetUrls?: string[]
    client?: { _id: string; name: string } | null
  } | null
}

const DEFAULT_HTML_STARTER = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{{subject}}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f5f7;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">{{preheader}}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f5f7;">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background-color:#ffffff;border-radius:6px;">
          <tr>
            <td style="padding:32px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:24px;color:#222222;">
              <p style="margin:0 0 16px;">Hi {{first_name}},</p>
              <p style="margin:0 0 16px;">I'm {{my_name}} from {{client_name}}. I noticed {{domain}} covers topics related to {{page_url}}.</p>
              <p style="margin:0 0 24px;">Would you be open to checking out our latest resource?</p>
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="background-color:#2f5496;border-radius:4px;">
                    <a href="{{target_url}}" style="display:inline-block;padding:12px 22px;font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#ffffff;text-decoration:none;">View Resource</a>
                  </td>
                </tr>
              </table>
              <p style="margin:24px 0 0;">Thanks,<br>{{my_name}}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 32px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:18px;color:#777777;border-top:1px solid #eeeeee;">
              Not interested? <a href="{{unsubscribe_url}}" style="color:#777777;">Unsubscribe</a>.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

function slugify(val: string) {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/(^-|-$)/g, '')
}

export default function TemplateEditor() {
  const { id } = useParams<{ id: string }>()
  const isNew = !id || id === 'new'
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user } = useAuth()

  // Form Fields
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [category, setCategory] = useState<TemplateCategory>('guest_post')
  const [style, setStyle] = useState<TemplateStyle>(
    (searchParams.get('style') as TemplateStyle) || 'simple_html'
  )
  const [tagsInput, setTagsInput] = useState('')
  const [subject, setSubject] = useState('')
  const [preheader, setPreheader] = useState('')
  const [html, setHtml] = useState(isNew ? DEFAULT_HTML_STARTER : '')
  const [text, setText] = useState(
    isNew
      ? "Hi {{first_name}},\n\nI'm {{my_name}} from {{client_name}}. I noticed {{domain}} covers topics related to {{page_url}}.\n\nView resource: {{target_url}}\n\nThanks,\n{{my_name}}"
      : ''
  )

  const [editorTab, setEditorTab] = useState<'html' | 'text'>('html')
  const [selectedProspectId, setSelectedProspectId] = useState<string>('')
  const [activeField, setActiveField] = useState<'subject' | 'preheader' | 'html' | 'text'>('html')
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [copiedRich, setCopiedRich] = useState(false)

  const subjectRef = useRef<HTMLInputElement>(null)
  const preheaderRef = useRef<HTMLInputElement>(null)
  const htmlRef = useRef<HTMLTextAreaElement>(null)
  const textRef = useRef<HTMLTextAreaElement>(null)

  // Fetch existing template when editing
  const { data: templateResponse, isLoading } = useQuery<{ template: EmailTemplateItem }>({
    queryKey: ['template-detail', id],
    queryFn: async () => {
      const res = await api.get(`/templates/${id}`)
      return res.data?.data
    },
    enabled: !isNew && !!id,
  })

  // Fetch prospects for live variable preview
  const { data: prospects = [] } = useQuery<ProspectOption[]>({
    queryKey: ['prospects-for-template-editor'],
    queryFn: async () => {
      const res = await api.get('/prospects?limit=100')
      return res.data?.data?.prospects || []
    },
  })

  useEffect(() => {
    const tpl = templateResponse?.template
    if (!tpl) return
    setName(tpl.name || '')
    setSlug(tpl.slug || slugify(tpl.name || ''))
    setSlugTouched(Boolean(tpl.slug))
    setCategory((tpl.category || tpl.campaignType || 'guest_post') as TemplateCategory)
    setStyle(tpl.style || 'plain')
    setTagsInput((tpl.tags || []).join(', '))
    setSubject(tpl.subject || '')
    setPreheader(tpl.preheader || '')
    setHtml(tpl.html || '')
    setText(tpl.text || tpl.body || '')
    if (tpl.style === 'plain' && !tpl.html) {
      setEditorTab('text')
    }
  }, [templateResponse])

  const loadedTemplate = templateResponse?.template
  const isSystemReadOnly = loadedTemplate?.kind === 'system'

  // Live variable rendering with optional selected prospect
  const selectedProspect = useMemo(
    () => prospects.find((p) => p._id === selectedProspectId) || null,
    [prospects, selectedProspectId]
  )

  const livePreview = useMemo(() => {
    const contactName = selectedProspect?.contactName || ''
    const firstName = contactName ? contactName.trim().split(/\s+/)[0] : ''
    const vars: Record<string, string> = {
      first_name: selectedProspect ? firstName : 'Sam',
      contact_name: selectedProspect ? contactName : 'Sam Lee',
      domain: selectedProspect?.domain || 'example.com',
      page_url: selectedProspect?.pageUrl || 'https://example.com/article',
      target_url: selectedProspect?.campaign?.targetUrls?.[0] || 'https://myclient.com/guide',
      client_name: selectedProspect?.campaign?.client?.name || 'Acme Cloud',
      my_name: user?.name || 'Alex Morgan',
      subject: subject || 'Outreach subject',
      preheader: preheader || '',
      unsubscribe_url: '#unsubscribe',
    }

    const replaceAll = (raw: string) => {
      let out = raw
      for (const [k, val] of Object.entries(vars)) {
        const token = `{{${k}}}`
        if (val) {
          out = out.replaceAll(token, val)
        } else if (k === 'first_name' || k === 'contact_name') {
          out = out.replaceAll(token, '[MISSING: Contact Name]')
        } else if (k !== 'preheader') {
          out = out.replaceAll(token, `[MISSING: ${k}]`)
        } else {
          out = out.replaceAll(token, '')
        }
      }
      return out
    }

    const warnings: string[] = []
    if (
      selectedProspect &&
      !contactName &&
      (`${subject}${html}${text}`.includes('{{first_name}}') ||
        `${subject}${html}${text}`.includes('{{contact_name}}'))
    ) {
      warnings.push(`Prospect "${selectedProspect.domain}" has no contact name recorded.`)
    }

    const qualityWarnings = runClientEmailChecks({ subject, preheader, html, text, style })

    return {
      renderedSubject: replaceAll(subject),
      renderedPreheader: replaceAll(preheader),
      renderedHtml: replaceAll(html),
      renderedText: replaceAll(text),
      warnings: Array.from(new Set([...warnings, ...qualityWarnings])),
    }
  }, [selectedProspect, subject, preheader, html, text, style, user?.name])

  // Insert variable at active cursor position
  const insertVariableAtCursor = (token: string) => {
    const insertInto = (
      currentVal: string,
      setter: (v: string) => void,
      refEl: HTMLInputElement | HTMLTextAreaElement | null
    ) => {
      if (!refEl) {
        setter(currentVal + token)
        return
      }
      const start = refEl.selectionStart ?? currentVal.length
      const end = refEl.selectionEnd ?? currentVal.length
      const updated = currentVal.slice(0, start) + token + currentVal.slice(end)
      setter(updated)
      requestAnimationFrame(() => {
        refEl.focus()
        refEl.setSelectionRange(start + token.length, start + token.length)
      })
    }

    if (activeField === 'subject') {
      insertInto(subject, setSubject, subjectRef.current)
    } else if (activeField === 'preheader') {
      insertInto(preheader, setPreheader, preheaderRef.current)
    } else if (activeField === 'text' || editorTab === 'text') {
      insertInto(text, setText, textRef.current)
    } else {
      insertInto(html, setHtml, htmlRef.current)
    }
  }

  const handleSyncPlainTextFromHtml = () => {
    if (!html.trim()) return
    const stripped = html
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<div[^>]*display:none[^>]*>[\s\S]*?<\/div>/gi, '')
      .replace(/<\/(p|tr|h1|h2|h3|div|li)>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, '$2 ($1)')
      .replace(/<[^>]+>/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
    setText(stripped)
    setFeedback({ type: 'success', text: 'Generated plain text from HTML body.' })
  }

  // Save Mutation
  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: name.trim(),
        slug: slugify(slug || name),
        category,
        campaignType: category,
        style,
        tags: tagsInput
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        subject: subject.trim(),
        preheader: preheader.trim(),
        html,
        text,
      }
      if (isNew) {
        const res = await api.post('/templates', payload)
        return res.data?.data?.template
      } else {
        const res = await api.put(`/templates/${id}`, payload)
        return res.data?.data?.template
      }
    },
    onSuccess: (saved: EmailTemplateItem) => {
      queryClient.invalidateQueries({ queryKey: ['templates'] })
      queryClient.invalidateQueries({ queryKey: ['templates-all'] })
      queryClient.invalidateQueries({ queryKey: ['template-detail', id] })
      setFeedback({ type: 'success', text: 'Template saved & sanitized cleanly.' })
      if (isNew && saved?._id) {
        navigate(`/app/templates/${saved._id}/edit`, { replace: true })
      }
    },
    onError: (err: any) => {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to save template.',
      })
    },
  })

  // Use System Template Copy Mutation (when opening a system template in editor)
  const useCopyMutation = useMutation({
    mutationFn: async (systemSlug: string) => {
      const res = await api.post(`/templates/gallery/${systemSlug}/use`)
      return res.data?.data?.template
    },
    onSuccess: (copy: EmailTemplateItem) => {
      queryClient.invalidateQueries({ queryKey: ['templates'] })
      navigate(`/app/templates/${copy._id}/edit`, { replace: true })
    },
  })

  const htmlBytes = new Blob([html]).size

  if (!isNew && isLoading) {
    return (
      <div className="max-w-7xl py-16 text-center text-xs text-slate-400 animate-pulse">
        Loading template editor...
      </div>
    )
  }

  return (
    <div className="space-y-5 max-w-7xl pb-12">
      {/* Header Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <Link
            to="/app/templates"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={14} />
            <span>All Templates</span>
          </Link>
          <div>
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span>{isNew ? 'Create Email Template' : name || 'Edit Template'}</span>
              {isSystemReadOnly && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  <Lock size={10} /> Predefined (Read-only)
                </span>
              )}
            </h1>
            <p className="text-xs text-slate-500">
              HTML + Plain Text editor with live prospect preview, variable cursor insertion, and quality checks.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {!isNew && loadedTemplate && (
            <button
              type="button"
              onClick={() =>
                downloadTemplateHtmlFile(
                  loadedTemplate._id,
                  slug || name,
                  selectedProspectId || undefined
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Download size={14} />
              <span>Download HTML</span>
            </button>
          )}

          {isSystemReadOnly && loadedTemplate?.slug ? (
            <button
              type="button"
              disabled={useCopyMutation.isPending}
              onClick={() => useCopyMutation.mutate(loadedTemplate.slug!)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
            >
              <Sparkles size={14} />
              <span>{useCopyMutation.isPending ? 'Copying...' : 'Use this template (Editable Copy)'}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={saveMutation.isPending || !name.trim() || !subject.trim()}
              onClick={() => saveMutation.mutate()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-indigo-600 text-white rounded-xl text-xs font-semibold transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <Save size={14} />
              <span>{saveMutation.isPending ? 'Saving...' : 'Save Template'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle size={15} className="text-rose-600 shrink-0" />
            )}
            <span className="font-medium">{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {/* Email Checks Warnings (Non-blocking) */}
      {livePreview.warnings.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 space-y-1">
          <div className="flex items-center gap-1.5 font-bold">
            <AlertTriangle size={14} className="text-amber-600 shrink-0" />
            <span>Email Quality Checks ({livePreview.warnings.length} warning{livePreview.warnings.length === 1 ? '' : 's'})</span>
          </div>
          <ul className="list-disc list-inside text-[11px] text-amber-800 space-y-0.5">
            {livePreview.warnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Split Workspace: Editor (Left) + Live Preview (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT PANE: Metadata, Variables & HTML/Text Editors */}
        <div className="xl:col-span-6 bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-2xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Template Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                disabled={isSystemReadOnly}
                value={name}
                onChange={(e) => {
                  const v = e.target.value
                  setName(v)
                  if (!slugTouched) setSlug(slugify(v))
                }}
                placeholder="e.g. SaaS Guest Post Pitch"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Slug (download filename)
              </label>
              <input
                type="text"
                disabled={isSystemReadOnly}
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true)
                  setSlug(slugify(e.target.value))
                }}
                placeholder="saas-guest-post-pitch"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                disabled={isSystemReadOnly}
                value={category}
                onChange={(e) => setCategory(e.target.value as TemplateCategory)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-50"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Style</label>
              <select
                disabled={isSystemReadOnly}
                value={style}
                onChange={(e) => setStyle(e.target.value as TemplateStyle)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-50"
              >
                {TEMPLATE_STYLES.map((st) => (
                  <option key={st} value={st}>
                    {STYLE_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tags (comma separated)
              </label>
              <input
                type="text"
                disabled={isSystemReadOnly}
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="pitch, first-contact"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-50"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Subject Line <span className="text-rose-500">*</span>
              </label>
              <input
                ref={subjectRef}
                type="text"
                disabled={isSystemReadOnly}
                value={subject}
                onFocus={() => setActiveField('subject')}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Guest post idea for {{domain}}"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Preheader (inbox snippet)
              </label>
              <input
                ref={preheaderRef}
                type="text"
                disabled={isSystemReadOnly}
                value={preheader}
                onFocus={() => setActiveField('preheader')}
                onChange={(e) => setPreheader(e.target.value)}
                placeholder="Quick pitch for {{domain}} readers"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none disabled:bg-slate-50"
              />
            </div>
          </div>

          {/* Clickable Merge Variable Pills (Insert at Cursor) */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-700">
                Insert Variable into <span className="text-indigo-600 uppercase">{activeField}</span>
              </span>
              <span className="text-slate-400">Inserts at cursor</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {TEMPLATE_VARIABLES.map((v) => (
                <button
                  key={v.key}
                  type="button"
                  disabled={isSystemReadOnly}
                  onClick={() => insertVariableAtCursor(`{{${v.key}}}`)}
                  className="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 text-[11px] font-mono text-indigo-700 transition-colors disabled:opacity-50 cursor-pointer"
                  title={v.desc}
                >
                  {`{{${v.key}}}`}
                </button>
              ))}
            </div>
          </div>

          {/* Editor Mode Switcher: HTML vs Plain Text */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/70">
                <button
                  type="button"
                  onClick={() => {
                    setEditorTab('html')
                    setActiveField('html')
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    editorTab === 'html'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Code2 size={13} />
                  <span>HTML ({(htmlBytes / 1024).toFixed(1)} KB)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditorTab('text')
                    setActiveField('text')
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                    editorTab === 'text'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <FileText size={13} />
                  <span>Plain Text</span>
                </button>
              </div>

              {!isSystemReadOnly && (
                <div className="flex items-center gap-1.5">
                  {editorTab === 'html' ? (
                    <button
                      type="button"
                      onClick={() => setHtml(formatSimpleHtml(html))}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      <Wand2 size={12} /> Format HTML
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSyncPlainTextFromHtml}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      <RefreshCw size={12} /> Extract from HTML
                    </button>
                  )}
                </div>
              )}
            </div>

            {editorTab === 'html' ? (
              <textarea
                ref={htmlRef}
                rows={18}
                disabled={isSystemReadOnly}
                value={html}
                onFocus={() => setActiveField('html')}
                onChange={(e) => setHtml(e.target.value)}
                placeholder="Paste or edit email HTML (table layout, inline CSS, {{variables}})..."
                className="w-full px-3.5 py-3 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 leading-relaxed focus:ring-2 focus:ring-indigo-500 outline-none resize-y disabled:bg-slate-50"
              />
            ) : (
              <textarea
                ref={textRef}
                rows={18}
                disabled={isSystemReadOnly}
                value={text}
                onFocus={() => setActiveField('text')}
                onChange={(e) => setText(e.target.value)}
                placeholder="Plain text version (used by mailto: and fallback email clients)..."
                className="w-full px-3.5 py-3 border border-slate-200 rounded-xl text-xs text-slate-800 leading-relaxed focus:ring-2 focus:ring-indigo-500 outline-none resize-y disabled:bg-slate-50"
              />
            )}
          </div>
        </div>

        {/* RIGHT PANE: Prospect Variable Picker + Live Sandboxed Desktop/Mobile Preview */}
        <div className="xl:col-span-6 bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Live Preview</h2>
              <p className="text-[11px] text-slate-500">
                Preview rendered HTML with sample data or a real prospect from your Outreach Database.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  const ok = await copyRichText(livePreview.renderedHtml, livePreview.renderedText)
                  if (ok) {
                    setCopiedRich(true)
                    setTimeout(() => setCopiedRich(false), 1800)
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {copiedRich ? (
                  <>
                    <Check size={13} className="text-emerald-600" />
                    <span className="text-emerald-700">Copied Rich Text</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} />
                    <span>Copy Rich Text</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Prospect Selector + Rendered Subject */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <div className="sm:col-span-5">
              <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                Test With Prospect
              </label>
              <select
                value={selectedProspectId}
                onChange={(e) => setSelectedProspectId(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                <option value="">Sample Placeholder Data</option>
                {prospects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.domain} {p.contactName ? `(${p.contactName})` : '(No Contact Name)'}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-7 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                Rendered Subject
              </span>
              <p className="text-xs font-bold text-slate-900 truncate mt-0.5">
                {livePreview.renderedSubject || '(No subject)'}
              </p>
            </div>
          </div>

          <TemplatePreview
            html={livePreview.renderedHtml}
            text={livePreview.renderedText}
            subject={livePreview.renderedSubject}
            height={540}
          />
        </div>
      </div>
    </div>
  )
}
