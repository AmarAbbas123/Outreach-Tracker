import { useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Plus,
  Mail,
  Copy,
  Eye,
  Trash2,
  Edit2,
  Search,
  Check,
  AlertTriangle,
  X,
  Sparkles,
  Download,
  Lock,
  Layers,
  Code2,
  FileText,
} from 'lucide-react'
import api from '../api/client'
import TemplatePreview, { TemplateThumbnail } from '../components/templates/TemplatePreview'
import { copyRichText } from '../utils/copyRichText'
import {
  CATEGORY_LABELS,
  STYLE_LABELS,
  STYLE_BADGES,
  downloadTemplateHtmlFile,
  type EmailTemplateItem,
  type TemplateStyle,
} from '../utils/templateMeta'

interface ProspectOption {
  _id: string
  domain: string
  contactName?: string
  contactEmail?: string
}

export default function Templates() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [activeTab, setActiveTab] = useState<'gallery' | 'my'>('gallery')
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [styleFilter, setStyleFilter] = useState<TemplateStyle | 'all'>('all')

  const [templateToView, setTemplateToView] = useState<EmailTemplateItem | null>(null)
  const [templateToDelete, setTemplateToDelete] = useState<EmailTemplateItem | null>(null)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // 1. Fetch Predefined Gallery Templates
  const { data: galleryTemplates = [], isLoading: galleryLoading } = useQuery<EmailTemplateItem[]>({
    queryKey: ['templates-gallery', search, categoryFilter, styleFilter],
    queryFn: async () => {
      const params: Record<string, string> = {}
      if (search.trim()) params.q = search.trim()
      if (categoryFilter !== 'all') params.category = categoryFilter
      if (styleFilter !== 'all') params.style = styleFilter
      const res = await api.get('/templates/gallery', { params })
      return res.data?.data?.templates || []
    },
  })

  // 2. Fetch User's My Templates
  const { data: myTemplates = [], isLoading: myLoading } = useQuery<EmailTemplateItem[]>({
    queryKey: ['templates', search, categoryFilter, styleFilter],
    queryFn: async () => {
      const params: Record<string, string> = { limit: '100' }
      if (search.trim()) params.search = search.trim()
      if (categoryFilter !== 'all') params.category = categoryFilter
      if (styleFilter !== 'all') params.style = styleFilter
      const res = await api.get('/templates', { params })
      return res.data?.data?.templates || []
    },
  })

  // Use Gallery Template -> creates editable copy in My Templates & navigates to editor
  const useTemplateMutation = useMutation({
    mutationFn: async (slug: string) => {
      const res = await api.post(`/templates/gallery/${slug}/use`)
      return res.data?.data?.template as EmailTemplateItem
    },
    onSuccess: (copy) => {
      queryClient.invalidateQueries({ queryKey: ['templates'] })
      setTemplateToView(null)
      navigate(`/app/templates/${copy._id}/edit`)
    },
    onError: (err: any) => {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to copy predefined template.',
      })
    },
  })

  // Duplicate User Template
  const duplicateMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.post(`/templates/${id}/duplicate`)
      return res.data?.data?.template as EmailTemplateItem
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] })
      setFeedback({ type: 'success', text: 'Template duplicated into My Templates.' })
    },
  })

  // Delete User Template
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/templates/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['templates'] })
      setTemplateToDelete(null)
      setFeedback({ type: 'success', text: 'Template deleted.' })
    },
    onError: (err: any) => {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to delete template.',
      })
    },
  })

  // Aggregate stats from My Templates
  const totalUsed = myTemplates.reduce((acc, t) => acc + (t.stats?.used || 0), 0)
  const totalReplied = myTemplates.reduce((acc, t) => acc + (t.stats?.replied || 0), 0)
  const avgReplyRate = totalUsed > 0 ? Math.round((totalReplied / totalUsed) * 100) : 0

  const displayedList = activeTab === 'gallery' ? galleryTemplates : myTemplates
  const isLoading = activeTab === 'gallery' ? galleryLoading : myLoading

  return (
    <div className="space-y-6 max-w-7xl pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight flex items-center gap-2">
            <span>Email Templates</span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-medium border border-indigo-200/70">
              Gallery &amp; HTML Editor
            </span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Start from predefined outreach templates, customize HTML or plain text with live preview, and download clean HTML.
          </p>
        </div>

        <Link
          to="/app/templates/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-medium rounded-xl transition-colors shadow-xs shrink-0"
        >
          <Plus size={15} /> New Template
        </Link>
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
          <span className="font-medium">{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs text-slate-500 font-medium">Starter Gallery</p>
          <p className="text-2xl font-semibold text-indigo-600 tracking-tight mt-1">
            {galleryTemplates.length}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Ready-to-use templates</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs text-slate-500 font-medium">My Templates</p>
          <p className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            {myTemplates.length}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Editable workspace library</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs text-slate-500 font-medium">Emails Logged</p>
          <p className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">{totalUsed}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Sent via templates</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs text-slate-500 font-medium">Average Reply Rate</p>
          <p className="text-2xl font-semibold text-emerald-600 tracking-tight mt-1">
            {avgReplyRate}%
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">{totalReplied} replies logged</p>
        </div>
      </div>

      {/* Tabs + Search & Filter Bar */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Two Main Tabs: Gallery vs My Templates */}
        <div className="flex items-center gap-1 bg-slate-100/90 border border-slate-200/70 p-1 rounded-xl w-full sm:w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('gallery')}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeTab === 'gallery'
                ? 'bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/60'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Sparkles size={13} className="text-indigo-600" />
            <span>Gallery (Predefined)</span>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-indigo-50 text-indigo-700">
              {galleryTemplates.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('my')}
            className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              activeTab === 'my'
                ? 'bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/60'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Layers size={13} className="text-slate-600" />
            <span>My Templates</span>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-slate-200/80 text-slate-700">
              {myTemplates.length}
            </span>
          </button>
        </div>

        {/* Category, Style & Search */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-initial min-w-[200px]">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates..."
              className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs bg-white text-slate-700 font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
          >
            <option value="all">All Categories</option>
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>

          <select
            value={styleFilter}
            onChange={(e) => setStyleFilter(e.target.value as TemplateStyle | 'all')}
            className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs bg-white text-slate-700 font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
          >
            <option value="all">All Styles</option>
            <option value="plain">Plain Text Style</option>
            <option value="simple_html">Simple HTML</option>
            <option value="designed_html">Designed HTML</option>
          </select>
        </div>
      </div>

      {/* Templates Card Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : displayedList.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center space-y-3 shadow-2xs">
          <Mail size={28} className="text-slate-300 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">
            {activeTab === 'gallery' ? 'No gallery templates match your filter' : 'No custom templates yet'}
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {activeTab === 'gallery'
              ? 'Try clearing your search or category filter.'
              : 'Pick a starter template from the Gallery or create a brand new HTML/text template.'}
          </p>
          {activeTab === 'my' && (
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveTab('gallery')}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Browse Gallery
              </button>
              <Link
                to="/app/templates/new"
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-indigo-600"
              >
                Create New Template
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedList.map((tpl) => {
            const cat = tpl.category || tpl.campaignType || 'guest_post'
            const tplStyle = (tpl.style || 'plain') as TemplateStyle
            const isSystem = tpl.kind === 'system'
            const replyRate =
              tpl.stats?.used > 0 ? Math.round(((tpl.stats.replied || 0) / tpl.stats.used) * 100) : 0

            return (
              <div
                key={tpl._id}
                className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-2xs hover:shadow-md hover:border-indigo-200 transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Miniature Sandboxed Preview Thumbnail */}
                  <div
                    onClick={() => setTemplateToView(tpl)}
                    className="cursor-pointer"
                    title="Click to inspect template"
                  >
                    <TemplateThumbnail
                      html={tpl.html}
                      text={tpl.text || tpl.body}
                      subject={tpl.subject}
                    />
                  </div>

                  {/* Card Info */}
                  <div className="p-4 space-y-2.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {CATEGORY_LABELS[cat] || cat}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                          STYLE_BADGES[tplStyle] || STYLE_BADGES.plain
                        }`}
                      >
                        {STYLE_LABELS[tplStyle] || tplStyle}
                      </span>
                      {isSystem && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          <Lock size={9} /> Starter
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-slate-900 truncate" title={tpl.name}>
                        {tpl.name}
                      </h3>
                      <p className="text-xs text-slate-500 truncate mt-0.5" title={tpl.subject}>
                        Subj: {tpl.subject}
                      </p>
                    </div>

                    {!isSystem && (
                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                        <span>{tpl.stats?.used || 0} sends</span>
                        <span className="text-emerald-700 font-semibold">
                          {replyRate}% reply rate
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="px-4 py-3 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTemplateToView(tpl)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-slate-200 hover:border-indigo-300 text-slate-700 hover:text-indigo-700 rounded-lg font-medium transition-colors cursor-pointer"
                    >
                      <Eye size={13} />
                      <span>View</span>
                    </button>

                    {isSystem && tpl.slug ? (
                      <button
                        type="button"
                        disabled={useTemplateMutation.isPending}
                        onClick={() => useTemplateMutation.mutate(tpl.slug!)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-semibold transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Sparkles size={12} />
                        <span>Use</span>
                      </button>
                    ) : (
                      <Link
                        to={`/app/templates/${tpl._id}/edit`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-900 hover:bg-indigo-600 text-white rounded-lg font-semibold transition-colors"
                      >
                        <Edit2 size={12} />
                        <span>Edit</span>
                      </Link>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => downloadTemplateHtmlFile(tpl._id, tpl.slug || tpl.name)}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                      title="Download .html"
                    >
                      <Download size={14} />
                    </button>
                    {!isSystem && (
                      <>
                        <button
                          type="button"
                          onClick={() => duplicateMutation.mutate(tpl._id)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                          title="Duplicate"
                        >
                          <Copy size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setTemplateToDelete(tpl)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* View Dialog (Desktop & Mobile preview, HTML tab, Plain text tab, Prospect picker, Download HTML) */}
      {templateToView && (
        <TemplateViewModal
          template={templateToView}
          onClose={() => setTemplateToView(null)}
          onUseTemplate={(slug) => useTemplateMutation.mutate(slug)}
          isUsing={useTemplateMutation.isPending}
        />
      )}

      {/* Delete Confirmation Modal */}
      {templateToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Delete Template?</h3>
            <p className="text-xs text-slate-600">
              Delete <strong>{templateToDelete.name}</strong> from My Templates? Existing email logs will remain intact.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setTemplateToDelete(null)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(templateToDelete._id)}
                className="px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── View Dialog Component ───────────────────────────────────────────────────

function TemplateViewModal({
  template,
  onClose,
  onUseTemplate,
  isUsing,
}: {
  template: EmailTemplateItem
  onClose: () => void
  onUseTemplate: (slug: string) => void
  isUsing: boolean
}) {
  const [viewTab, setViewTab] = useState<'preview' | 'html' | 'text'>('preview')
  const [selectedProspectId, setSelectedProspectId] = useState<string>('')
  const [copiedRich, setCopiedRich] = useState(false)

  // Fetch prospects for preview dropdown
  const { data: prospects = [] } = useQuery<ProspectOption[]>({
    queryKey: ['prospects-for-template-view'],
    queryFn: async () => {
      const res = await api.get('/prospects?limit=100')
      return res.data?.data?.prospects || []
    },
  })

  // Render preview via backend API whenever prospect changes (or initial sample)
  const { data: previewData, isFetching: previewLoading } = useQuery({
    queryKey: ['template-preview-render', template._id, selectedProspectId],
    queryFn: async () => {
      const res = await api.post(`/templates/${template._id}/preview`, {
        prospectId: selectedProspectId || undefined,
      })
      return res.data?.data
    },
  })

  const renderedSubject = previewData?.renderedSubject ?? template.subject
  const renderedHtml = previewData?.renderedHtml ?? (template.html || '')
  const renderedText = previewData?.renderedText ?? (template.text || template.body || '')
  const warnings: string[] = previewData?.warnings || []

  const isSystem = template.kind === 'system'
  const cat = template.category || template.campaignType || 'guest_post'
  const tplStyle = (template.style || 'plain') as TemplateStyle

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50/70">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-slate-900 truncate">{template.name}</h3>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                {CATEGORY_LABELS[cat] || cat}
              </span>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                  STYLE_BADGES[tplStyle] || STYLE_BADGES.plain
                }`}
              >
                {STYLE_LABELS[tplStyle] || tplStyle}
              </span>
            </div>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              Subject: <strong className="text-slate-700">{renderedSubject}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Toolbar: Tabs (Preview / HTML / Plain Text) + Prospect Picker */}
        <div className="px-5 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setViewTab('preview')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                viewTab === 'preview' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
              }`}
            >
              <Eye size={13} /> Preview
            </button>
            <button
              type="button"
              onClick={() => setViewTab('html')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                viewTab === 'html' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
              }`}
            >
              <Code2 size={13} /> HTML
            </button>
            <button
              type="button"
              onClick={() => setViewTab('text')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                viewTab === 'text' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
              }`}
            >
              <FileText size={13} /> Plain Text
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium shrink-0">Fill with prospect:</span>
            <select
              value={selectedProspectId}
              onChange={(e) => setSelectedProspectId(e.target.value)}
              className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-indigo-500 outline-none max-w-[240px]"
            >
              <option value="">Sample Placeholder Values</option>
              {prospects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.domain} {p.contactName ? `(${p.contactName})` : '(No Contact Name)'}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <AlertTriangle size={14} className="text-amber-600" />
                <span>Warnings / Checks</span>
              </div>
              <ul className="list-disc list-inside text-[11px] text-amber-800">
                {warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {previewLoading ? (
            <div className="py-12 text-center text-xs text-slate-400 animate-pulse">
              Rendering preview...
            </div>
          ) : viewTab === 'preview' ? (
            <TemplatePreview
              html={renderedHtml}
              text={renderedText}
              subject={renderedSubject}
              height={420}
            />
          ) : viewTab === 'html' ? (
            <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 text-xs font-mono overflow-x-auto leading-relaxed">
              {renderedHtml || '<!-- Plain text template (no custom HTML) -->'}
            </pre>
          ) : (
            <pre className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed font-sans">
              {renderedText}
            </pre>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                const ok = await copyRichText(renderedHtml, renderedText)
                if (ok) {
                  setCopiedRich(true)
                  setTimeout(() => setCopiedRich(false), 1800)
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 bg-white rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {copiedRich ? (
                <>
                  <Check size={14} className="text-emerald-600" />
                  <span className="text-emerald-700">Copied Rich Text</span>
                </>
              ) : (
                <>
                  <Copy size={14} />
                  <span>Copy Rich Text</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                downloadTemplateHtmlFile(
                  template._id,
                  template.slug || template.name,
                  selectedProspectId || undefined
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 bg-white rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Download size={14} />
              <span>
                {selectedProspectId ? 'Download Filled HTML' : 'Download HTML'}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 bg-white rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Close
            </button>
            {isSystem && template.slug ? (
              <button
                type="button"
                disabled={isUsing}
                onClick={() => onUseTemplate(template.slug!)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Sparkles size={14} />
                <span>{isUsing ? 'Copying...' : 'Use this template'}</span>
              </button>
            ) : (
              <Link
                to={`/app/templates/${template._id}/edit`}
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold"
              >
                <Edit2 size={14} />
                <span>Open in Editor</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
