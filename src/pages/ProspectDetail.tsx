import { useState, useEffect, useMemo, useRef } from 'react'
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  ExternalLink,
  Mail,
  Send,
  Copy,
  Check,
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  FileText,
  Edit2,
  Trash2,
  Plus,
  Calendar,
  Tag,
  Folder,
  Briefcase,
  Globe,
  X,
  Inbox,
  History,
  Save,
  Loader2,
  Link2,
  Download,
  Eye,
} from 'lucide-react'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import DomainFavicon from '../components/ui/DomainFavicon'
import TemplatePreview from '../components/templates/TemplatePreview'
import { copyRichText } from '../utils/copyRichText'
import { downloadTemplateHtmlFile } from '../utils/templateMeta'

// ─── Types ───────────────────────────────────────────────────────────────────

type ProspectStatus =
  | 'new'
  | 'contact_found'
  | 'email_sent'
  | 'followup_sent'
  | 'replied'
  | 'negotiating'
  | 'agreed'
  | 'link_live'
  | 'lost'

interface StatusHistoryEntry {
  status: ProspectStatus
  changedAt: string
  changedBy?: { _id: string; name?: string; email?: string } | null
}

interface ProspectDetailData {
  _id: string
  domain: string
  pageUrl?: string
  contactName?: string
  contactEmail?: string
  contactPhone?: string
  socialLinkedin?: string
  socialTwitter?: string
  niche?: string
  listName?: string
  country?: string
  metrics?: { dr: number; traffic: number }
  tags?: string[]
  notes?: string
  status: ProspectStatus
  statusHistory?: StatusHistoryEntry[]
  lastContactedAt?: string | null
  nextFollowUpAt?: string | null
  campaign?: {
    _id: string
    name: string
    type?: string
    targetUrls?: string[]
    client?: {
      _id: string
      name: string
      domain?: string
    } | null
  } | null
  createdAt: string
  updatedAt: string
}

interface EmailLogItem {
  _id: string
  direction: 'outbound' | 'inbound'
  subject: string
  body: string
  loggedAt: string
  template?: {
    _id: string
    name: string
    campaignType?: string
  } | null
  loggedBy?: {
    _id: string
    name?: string
    email?: string
  } | null
}

interface EmailTemplateOption {
  _id: string
  slug?: string
  name: string
  category?: string
  campaignType: string
  style?: 'plain' | 'simple_html' | 'designed_html'
  subject: string
  preheader?: string
  html?: string
  text?: string
  body: string
  stats?: { used: number; replied: number }
}

interface ProspectTask {
  _id: string
  title: string
  dueAt: string
  type: 'follow_up' | 'manual'
  isDone: boolean
  doneAt?: string
}

const STATUS_META: Record<
  ProspectStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  new: {
    label: 'New',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    dotClass: 'bg-slate-400',
  },
  contact_found: {
    label: 'Contact Found',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-500',
  },
  email_sent: {
    label: 'Email Sent',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dotClass: 'bg-indigo-500',
  },
  followup_sent: {
    label: 'Follow-up Sent',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    dotClass: 'bg-violet-500',
  },
  replied: {
    label: 'Replied',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
  },
  negotiating: {
    label: 'Negotiating',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
    dotClass: 'bg-orange-500',
  },
  agreed: {
    label: 'Agreed',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    dotClass: 'bg-teal-500',
  },
  link_live: {
    label: 'Link Live',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  lost: {
    label: 'Lost / Closed',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    dotClass: 'bg-rose-400',
  },
}

const createIdempotencyKey = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`

function renderTemplateForProspect(
  rawSubject: string,
  rawBody: string,
  prospect: ProspectDetailData,
  myName: string,
  signature?: string,
  includeSignature = true
) {
  const contactName = (prospect.contactName || '').trim()
  const firstName = contactName ? contactName.split(/\s+/)[0] : ''
  const domain = prospect.domain || ''
  const pageUrl = prospect.pageUrl || (domain ? `https://${domain}` : '')
  const targetUrl = prospect.campaign?.targetUrls?.[0] || ''
  const clientName = prospect.campaign?.client?.name || ''

  const vars: Record<string, string> = {
    contact_name: contactName,
    first_name: firstName,
    domain,
    page_url: pageUrl,
    target_url: targetUrl,
    client_name: clientName,
    my_name: myName,
  }

  const warnings: string[] = []
  const usesContactName =
    rawSubject.includes('{{contact_name}}') ||
    rawBody.includes('{{contact_name}}') ||
    rawSubject.includes('{{first_name}}') ||
    rawBody.includes('{{first_name}}')

  if (usesContactName && !contactName) {
    warnings.push('Missing contact name: this prospect has no contact name recorded.')
  }

  const usesTargetUrl =
    rawSubject.includes('{{target_url}}') || rawBody.includes('{{target_url}}')
  if (usesTargetUrl && !targetUrl) {
    warnings.push('Missing target URL: the campaign has no target URLs configured.')
  }

  const replaceVars = (input: string) => {
    let output = input
    for (const [key, val] of Object.entries(vars)) {
      const token = `{{${key}}}`
      if (val) {
        output = output.replaceAll(token, val)
      } else if (key === 'contact_name' || key === 'first_name') {
        output = output.replaceAll(token, '[MISSING: Contact Name]')
      } else {
        output = output.replaceAll(token, `[MISSING: ${key}]`)
      }
    }
    return output
  }

  const renderedSubject = replaceVars(rawSubject)
  let renderedBody = replaceVars(rawBody)

  if (includeSignature && signature && signature.trim()) {
    const sigText = signature.trim()
    if (!renderedBody.includes(sigText)) {
      renderedBody = `${renderedBody.trimEnd()}\n\n${sigText}`
    }
  }

  const unresolvedMatches = Array.from(
    new Set([
      ...(renderedSubject.match(/{{[^}]+}}/g) || []),
      ...(renderedBody.match(/{{[^}]+}}/g) || []),
    ])
  )
  if (unresolvedMatches.length > 0) {
    warnings.push(`Unresolved variable(s): ${unresolvedMatches.join(', ')}`)
  }

  return { renderedSubject, renderedBody, warnings }
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function ProspectDetail() {
  const { id } = useParams<{ id: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user } = useAuth()

  const composeSectionRef = useRef<HTMLDivElement>(null)
  const autoFollowupAppliedRef = useRef(false)

  // Composer State
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('')
  const [subject, setSubject] = useState<string>('')
  const [body, setBody] = useState<string>('')
  const [renderedHtml, setRenderedHtml] = useState<string>('')
  const [showHtmlPreview, setShowHtmlPreview] = useState<boolean>(false)
  const [includeSignature, setIncludeSignature] = useState<boolean>(true)
  const [templateWarnings, setTemplateWarnings] = useState<string[]>([])
  const [sentIdempotencyKey, setSentIdempotencyKey] = useState<string>(createIdempotencyKey)
  const [copiedEmail, setCopiedEmail] = useState(false)
  const [copiedDraft, setCopiedDraft] = useState(false)
  const [copiedRich, setCopiedRich] = useState(false)

  // Timeline & Feedback State
  const [timelineFilter, setTimelineFilter] = useState<'all' | 'emails' | 'status'>('all')
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  // Modals State
  const [showReplyModal, setShowReplyModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showTaskModal, setShowTaskModal] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [notesDraft, setNotesDraft] = useState<string>('')
  const [notesDirty, setNotesDirty] = useState(false)

  // 1. Fetch Prospect
  const {
    data: prospect,
    isLoading: prospectLoading,
    error: prospectError,
  } = useQuery<ProspectDetailData>({
    queryKey: ['prospect-detail', id],
    queryFn: async () => {
      const res = await api.get(`/prospects/${id}`)
      return res.data?.data?.prospect
    },
    enabled: !!id,
  })

  // Sync notes draft when prospect loads
  useEffect(() => {
    if (prospect && !notesDirty) {
      setNotesDraft(prospect.notes || '')
    }
  }, [prospect, notesDirty])

  // 2. Fetch Email Logs
  const { data: emails = [], isLoading: emailsLoading } = useQuery<EmailLogItem[]>({
    queryKey: ['prospect-emails', id],
    queryFn: async () => {
      const res = await api.get(`/prospects/${id}/emails`)
      return res.data?.data?.emails || []
    },
    enabled: !!id,
  })

  // 3. Fetch Tasks linked to this Prospect
  const { data: prospectTasks = [], isLoading: tasksLoading } = useQuery<ProspectTask[]>({
    queryKey: ['prospect-tasks', id],
    queryFn: async () => {
      const res = await api.get(`/tasks?prospect=${id}&filter=all&limit=50`)
      return res.data?.data?.tasks || []
    },
    enabled: !!id,
  })

  // 4. Fetch Templates for Compose dropdown
  const { data: templates = [] } = useQuery<EmailTemplateOption[]>({
    queryKey: ['templates-all'],
    queryFn: async () => {
      const res = await api.get('/templates?limit=100')
      return res.data?.data?.templates || []
    },
  })

  // Apply template to composer
  const applyTemplate = (tplId: string) => {
    setSelectedTemplateId(tplId)
    setSentIdempotencyKey(createIdempotencyKey())

    if (!tplId || !prospect) {
      setTemplateWarnings([])
      setRenderedHtml('')
      setShowHtmlPreview(false)
      return
    }

    const tpl = templates.find((t) => t._id === tplId)
    if (!tpl) return

    const { renderedSubject, renderedBody, warnings } = renderTemplateForProspect(
      tpl.subject,
      tpl.text || tpl.body || '',
      prospect,
      user?.name || 'Your Name',
      user?.signature,
      includeSignature
    )
    setSubject(renderedSubject)
    setBody(renderedBody)
    if (tpl.html && tpl.html.trim()) {
      const htmlRender = renderTemplateForProspect(
        tpl.subject,
        tpl.html,
        prospect,
        user?.name || 'Your Name',
        undefined,
        false
      )
      setRenderedHtml(
        htmlRender.renderedBody
          .replaceAll('{{subject}}', renderedSubject)
          .replaceAll('{{preheader}}', tpl.preheader || '')
          .replaceAll('{{unsubscribe_url}}', '#unsubscribe')
      )
      setShowHtmlPreview(tpl.style !== 'plain')
    } else {
      setRenderedHtml('')
      setShowHtmlPreview(false)
    }
    setTemplateWarnings(warnings)
  }

  // Re-render when signature toggle changes if a template is active
  useEffect(() => {
    if (selectedTemplateId && prospect) {
      const tpl = templates.find((t) => t._id === selectedTemplateId)
      if (tpl) {
        const { renderedSubject, renderedBody, warnings } = renderTemplateForProspect(
          tpl.subject,
          tpl.text || tpl.body || '',
          prospect,
          user?.name || 'Your Name',
          user?.signature,
          includeSignature
        )
        setSubject(renderedSubject)
        setBody(renderedBody)
        setTemplateWarnings(warnings)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [includeSignature])

  // Auto-open follow-up template when arriving from Tasks (?followup=1) or ?compose=1
  useEffect(() => {
    if (!prospect || autoFollowupAppliedRef.current) return
    const isFollowup = searchParams.get('followup') === '1'
    const isCompose = searchParams.get('compose') === '1'

    if (isFollowup || isCompose) {
      autoFollowupAppliedRef.current = true
      if (templates.length > 0) {
        const followupTpl = isFollowup
          ? templates.find((t) => /follow[\s-]?up/i.test(t.name)) || templates[0]
          : templates[0]
        if (followupTpl) {
          applyTemplate(followupTpl._id)
        }
      }
      setTimeout(() => {
        composeSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 100)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prospect, templates, searchParams])

  // Track dynamic warnings if user edits draft manually
  const liveWarnings = useMemo(() => {
    const warns = [...templateWarnings]
    if (subject.includes('[MISSING:') || body.includes('[MISSING:')) {
      if (!warns.some((w) => w.includes('Missing'))) {
        warns.push('Draft still contains [MISSING: ...] placeholders — replace them before sending.')
      }
    }
    const leftover = Array.from(
      new Set([...(subject.match(/{{[^}]+}}/g) || []), ...(body.match(/{{[^}]+}}/g) || [])])
    )
    if (leftover.length > 0) {
      warns.push(`Unreplaced placeholders: ${leftover.join(', ')}`)
    }
    return Array.from(new Set(warns))
  }, [templateWarnings, subject, body])

  // ─── Mutations ─────────────────────────────────────────────────────────────

  const invalidateProspectQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['prospect-detail', id] })
    queryClient.invalidateQueries({ queryKey: ['prospect-emails', id] })
    queryClient.invalidateQueries({ queryKey: ['prospect-tasks', id] })
    queryClient.invalidateQueries({ queryKey: ['prospects'] })
    queryClient.invalidateQueries({ queryKey: ['pipeline-prospects'] })
    queryClient.invalidateQueries({ queryKey: ['tasks'] })
    queryClient.invalidateQueries({ queryKey: ['task-counts'] })
    queryClient.invalidateQueries({ queryKey: ['templates'] })
    queryClient.invalidateQueries({ queryKey: ['templates-all'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] })
    queryClient.invalidateQueries({ queryKey: ['reports-data'] })
  }

  // Mark Email as Sent
  const markSentMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post(`/prospects/${id}/emails/sent`, {
        templateId: selectedTemplateId || null,
        subject: subject.trim(),
        body: body.trim(),
        idempotencyKey: sentIdempotencyKey,
      })
      return res.data?.data
    },
    onSuccess: (data) => {
      invalidateProspectQueries()
      setSentIdempotencyKey(createIdempotencyKey())
      setSelectedTemplateId('')
      setSubject('')
      setBody('')
      setTemplateWarnings([])
      if (searchParams.has('followup') || searchParams.has('compose')) {
        searchParams.delete('followup')
        searchParams.delete('compose')
        setSearchParams(searchParams, { replace: true })
      }
      const followUpDays = user?.followUpDays ?? 3
      setFeedbackBanner({
        type: 'success',
        text: data?.deduplicated
          ? 'Email send already logged (duplicate submission prevented).'
          : `Email marked as sent!${
              followUpDays > 0
                ? ` Follow-up task scheduled in ${followUpDays} day${followUpDays === 1 ? '' : 's'}.`
                : ''
            }`,
      })
    },
    onError: (err: any) => {
      setFeedbackBanner({
        type: 'error',
        text: err.response?.data?.message || 'Failed to log sent email.',
      })
    },
  })

  // Log Inbound Reply
  const logReplyMutation = useMutation({
    mutationFn: async (payload: {
      subject: string
      body: string
      nextStatus: 'replied' | 'negotiating' | 'agreed' | 'lost'
      idempotencyKey: string
    }) => {
      const res = await api.post(`/prospects/${id}/emails/reply`, payload)
      return res.data?.data
    },
    onSuccess: (data) => {
      invalidateProspectQueries()
      setShowReplyModal(false)
      const closed = data?.closedTasksCount || 0
      setFeedbackBanner({
        type: 'success',
        text: `Reply logged and prospect updated to ${
          STATUS_META[data?.prospect?.status as ProspectStatus]?.label || 'Replied'
        }.${closed > 0 ? ` Closed ${closed} open follow-up task${closed === 1 ? '' : 's'}.` : ''}`,
      })
    },
    onError: (err: any) => {
      setFeedbackBanner({
        type: 'error',
        text: err.response?.data?.message || 'Failed to log reply.',
      })
    },
  })

  // Status Change
  const statusMutation = useMutation({
    mutationFn: async (newStatus: ProspectStatus) => {
      const res = await api.patch(`/prospects/${id}/status`, { status: newStatus })
      return res.data?.data
    },
    onSuccess: () => {
      invalidateProspectQueries()
    },
  })

  // Update Prospect / Notes
  const updateProspectMutation = useMutation({
    mutationFn: async (updates: Record<string, any>) => {
      const res = await api.put(`/prospects/${id}`, updates)
      return res.data?.data
    },
    onSuccess: () => {
      invalidateProspectQueries()
      setShowEditModal(false)
      setNotesDirty(false)
      setFeedbackBanner({ type: 'success', text: 'Prospect details updated.' })
    },
    onError: (err: any) => {
      setFeedbackBanner({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update prospect.',
      })
    },
  })

  // Delete Prospect
  const deleteProspectMutation = useMutation({
    mutationFn: async () => {
      await api.delete(`/prospects/${id}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prospects'] })
      queryClient.invalidateQueries({ queryKey: ['pipeline-prospects'] })
      navigate('/app/prospects')
    },
  })

  // Task quick mutations
  const completeTaskMutation = useMutation({
    mutationFn: async (taskId: string) => {
      await api.patch(`/tasks/${taskId}/complete`)
    },
    onSuccess: () => invalidateProspectQueries(),
  })

  const createTaskMutation = useMutation({
    mutationFn: async (payload: { title: string; dueAt: string; type: 'follow_up' | 'manual' }) => {
      await api.post('/tasks', { ...payload, prospect: id })
    },
    onSuccess: () => {
      invalidateProspectQueries()
      setShowTaskModal(false)
      setFeedbackBanner({ type: 'success', text: 'Task added to prospect.' })
    },
  })

  // ─── Unified Timeline Entries ──────────────────────────────────────────────

  const timelineItems = useMemo(() => {
    const items: Array<
      | { kind: 'email'; sortTime: number; data: EmailLogItem }
      | { kind: 'status'; sortTime: number; data: StatusHistoryEntry }
    > = []

    if (timelineFilter === 'all' || timelineFilter === 'emails') {
      emails.forEach((em) => {
        items.push({
          kind: 'email',
          sortTime: new Date(em.loggedAt).getTime(),
          data: em,
        })
      })
    }

    if (timelineFilter === 'all' || timelineFilter === 'status') {
      ;(prospect?.statusHistory || []).forEach((st) => {
        items.push({
          kind: 'status',
          sortTime: new Date(st.changedAt).getTime(),
          data: st,
        })
      })
    }

    // Chronological order (oldest → newest so the conversation reads naturally)
    return items.sort((a, b) => a.sortTime - b.sortTime)
  }, [emails, prospect?.statusHistory, timelineFilter])

  // Build mailto href
  const mailtoHref = useMemo(() => {
    const to = prospect?.contactEmail || ''
    const params = new URLSearchParams()
    if (subject.trim()) params.set('subject', subject.trim())
    if (body.trim()) params.set('body', body.trim())
    const queryStr = params.toString().replace(/\+/g, '%20')
    return `mailto:${encodeURIComponent(to)}${queryStr ? `?${queryStr}` : ''}`
  }, [prospect?.contactEmail, subject, body])

  const handleCopyDraft = async () => {
    const full = `Subject: ${subject}\n\n${body}`
    await navigator.clipboard.writeText(full)
    setCopiedDraft(true)
    setTimeout(() => setCopiedDraft(false), 1800)
  }

  const handleCopyEmailAddress = async () => {
    if (!prospect?.contactEmail) return
    await navigator.clipboard.writeText(prospect.contactEmail)
    setCopiedEmail(true)
    setTimeout(() => setCopiedEmail(false), 1500)
  }

  // ─── Loading / Not Found ───────────────────────────────────────────────────

  if (prospectLoading) {
    return (
      <div className="max-w-7xl space-y-6 animate-pulse">
        <div className="h-28 bg-white rounded-2xl border border-slate-200/80" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-96 bg-white rounded-2xl border border-slate-200/80" />
          <div className="lg:col-span-4 h-96 bg-white rounded-2xl border border-slate-200/80" />
        </div>
      </div>
    )
  }

  if (prospectError || !prospect) {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-4">
        <AlertTriangle size={28} className="text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900">Prospect Not Found</h2>
        <p className="text-xs text-slate-500">
          This prospect may have been deleted or belongs to another workspace.
        </p>
        <Link
          to="/app/prospects"
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700"
        >
          <ArrowLeft size={14} />
          Back to Prospects
        </Link>
      </div>
    )
  }

  const statusMeta = STATUS_META[prospect.status] || STATUS_META.new
  const openTasksCount = prospectTasks.filter((t) => !t.isDone).length
  const latestOutboundSubject = [...emails].reverse().find((e) => e.direction === 'outbound')?.subject

  return (
    <div className="space-y-6 max-w-7xl pb-10">
      {/* ─── Top Navigation & Prospect Header ────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link
              to="/app/prospects"
              className="inline-flex items-center gap-1.5 hover:text-indigo-600 font-medium transition-colors"
            >
              <ArrowLeft size={14} />
              <span>Outreach Database</span>
            </Link>
            <span>/</span>
            {prospect.campaign && (
              <>
                <Link
                  to={`/app/campaigns/${prospect.campaign._id}`}
                  className="hover:text-indigo-600 font-medium truncate max-w-[180px]"
                >
                  {prospect.campaign.name}
                </Link>
                <span>/</span>
              </>
            )}
            <span className="text-slate-800 font-semibold">{prospect.domain}</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowReplyModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              <Inbox size={14} />
              <span>Log Reply</span>
            </button>
            <button
              type="button"
              onClick={() => setShowEditModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-medium transition-colors cursor-pointer"
            >
              <Edit2 size={13} />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 hover:border-rose-200 rounded-xl text-xs font-medium transition-colors cursor-pointer"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <DomainFavicon domain={prospect.domain} size="md" className="mt-0.5 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight truncate">
                  {prospect.domain}
                </h1>
                <a
                  href={`https://${prospect.domain}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-400 hover:text-indigo-600 transition-colors"
                  title="Visit domain"
                >
                  <ExternalLink size={15} />
                </a>
                {prospect.metrics?.dr ? (
                  <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100 font-mono text-[11px] font-semibold">
                    DR {prospect.metrics.dr}
                  </span>
                ) : null}
                {prospect.metrics?.traffic ? (
                  <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-mono text-[11px] font-medium">
                    {prospect.metrics.traffic.toLocaleString()} /mo
                  </span>
                ) : null}
                {prospect.listName && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-50 text-slate-600 border border-slate-200 text-[11px] font-medium">
                    <Folder size={11} className="text-indigo-500" />
                    {prospect.listName}
                  </span>
                )}
              </div>

              {prospect.pageUrl && (
                <a
                  href={prospect.pageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-slate-500 hover:text-indigo-600 hover:underline inline-flex items-center gap-1 mt-1 truncate max-w-full"
                >
                  <Link2 size={12} className="shrink-0" />
                  <span className="truncate">{prospect.pageUrl}</span>
                </a>
              )}
            </div>
          </div>

          {/* Pipeline Status Selector */}
          <div className="flex items-center gap-3 shrink-0 bg-slate-50 p-2 rounded-xl border border-slate-200/70">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 pl-1">
              Stage
            </span>
            <select
              value={prospect.status}
              disabled={statusMutation.isPending}
              onChange={(e) => statusMutation.mutate(e.target.value as ProspectStatus)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-lg border cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 ${statusMeta.badgeClass}`}
            >
              {(Object.keys(STATUS_META) as ProspectStatus[]).map((key) => (
                <option key={key} value={key}>
                  {STATUS_META[key].label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedbackBanner && (
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs animate-in fade-in ${
            feedbackBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedbackBanner.type === 'success' ? (
              <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle size={16} className="text-rose-600 shrink-0" />
            )}
            <span className="font-medium">{feedbackBanner.text}</span>
          </div>
          <button
            onClick={() => setFeedbackBanner(null)}
            className="text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* ─── Main Two-Column Grid ────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Outreach Composer + Unified Timeline */}
        <div className="lg:col-span-8 space-y-6">
          {/* Compose Outreach Panel */}
          <div
            ref={composeSectionRef}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Mail size={17} className="text-indigo-600" />
                  <span>Compose Outreach Email</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pick a template to populate variables, send via your mail app or copy, then mark as sent.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeSignature}
                    onChange={(e) => setIncludeSignature(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Append signature</span>
                </label>
              </div>
            </div>

            {/* Template Selector Row */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-8">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                  Select Email Template
                </label>
                <select
                  value={selectedTemplateId}
                  onChange={(e) => applyTemplate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50/70 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none font-medium text-slate-800"
                >
                  <option value="">— Write custom email or choose template —</option>
                  {templates.map((tpl) => (
                    <option key={tpl._id} value={tpl._id}>
                      {tpl.name} ({tpl.campaignType.replace('_', ' ')})
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-4 flex items-center justify-between sm:justify-end gap-2">
                {templates.length === 0 ? (
                  <Link
                    to="/app/templates"
                    className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1"
                  >
                    <Sparkles size={13} />
                    Create templates
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTemplateId('')
                      setSubject('')
                      setBody('')
                      setRenderedHtml('')
                      setShowHtmlPreview(false)
                      setTemplateWarnings([])
                      setSentIdempotencyKey(createIdempotencyKey())
                    }}
                    className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Clear Draft
                  </button>
                )}
              </div>
            </div>

            {/* Missing Variable / Contact Warning */}
            {liveWarnings.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertTriangle size={14} className="text-amber-600 shrink-0" />
                  <span>Check placeholders before sending</span>
                </div>
                <ul className="list-disc list-inside text-[11px] text-amber-800 space-y-0.5">
                  {liveWarnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            {!prospect.contactEmail && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3 text-xs text-slate-600">
                <span>No contact email saved yet for this prospect.</span>
                <button
                  type="button"
                  onClick={() => setShowEditModal(true)}
                  className="text-indigo-600 font-semibold hover:underline shrink-0 cursor-pointer"
                >
                  + Add Email
                </button>
              </div>
            )}

            {/* Subject & Body Inputs */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Subject Line
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value)
                    setSentIdempotencyKey(createIdempotencyKey())
                  }}
                  placeholder={`Quick question about ${prospect.domain}`}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Message Body
                  </label>
                  {renderedHtml && (
                    <button
                      type="button"
                      onClick={() => setShowHtmlPreview((v) => !v)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                    >
                      <Eye size={12} />
                      <span>{showHtmlPreview ? 'Edit Plain Text' : 'View Rendered HTML'}</span>
                    </button>
                  )}
                </div>

                {showHtmlPreview && renderedHtml ? (
                  <div className="space-y-2">
                    <TemplatePreview
                      html={renderedHtml}
                      text={body}
                      subject={subject}
                      height={320}
                    />
                    <p className="text-[11px] text-slate-500">
                      HTML templates cannot be sent directly via <code className="font-mono">mailto:</code> links. Use <strong>Copy Rich Text</strong> to paste formatted HTML into Gmail/Outlook, or <strong>Download HTML</strong>.
                    </p>
                  </div>
                ) : (
                  <textarea
                    rows={7}
                    value={body}
                    onChange={(e) => {
                      setBody(e.target.value)
                      setSentIdempotencyKey(createIdempotencyKey())
                    }}
                    placeholder={`Hi ${prospect.contactName ? prospect.contactName.split(' ')[0] : 'there'},\n\nI noticed your article on ${prospect.domain}...`}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 leading-relaxed focus:ring-2 focus:ring-indigo-500 outline-none resize-y font-sans"
                  />
                )}
              </div>
            </div>

            {/* Composer Action Buttons: Copy, Copy Rich Text, Download HTML, Open in mail app, Mark as sent */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!subject.trim() && !body.trim()}
                  onClick={handleCopyDraft}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer"
                >
                  {copiedDraft ? (
                    <>
                      <Check size={14} className="text-emerald-600" />
                      <span className="text-emerald-700">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} />
                      <span>Copy</span>
                    </>
                  )}
                </button>

                {renderedHtml && (
                  <>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await copyRichText(renderedHtml, body)
                        if (ok) {
                          setCopiedRich(true)
                          setTimeout(() => setCopiedRich(false), 1800)
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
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

                    {selectedTemplateId && (
                      <button
                        type="button"
                        onClick={() => {
                          const tpl = templates.find((t) => t._id === selectedTemplateId)
                          downloadTemplateHtmlFile(
                            selectedTemplateId,
                            tpl?.slug || tpl?.name || prospect.domain,
                            prospect._id
                          )
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Download size={14} />
                        <span>Download HTML</span>
                      </button>
                    )}
                  </>
                )}

                <a
                  href={mailtoHref}
                  onClick={(e) => {
                    if (!prospect.contactEmail) {
                      e.preventDefault()
                      setFeedbackBanner({
                        type: 'error',
                        text: 'Add a contact email first before opening your mail app.',
                      })
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 border rounded-xl text-xs font-semibold transition-colors ${
                    prospect.contactEmail
                      ? 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                      : 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <ExternalLink size={14} />
                  <span>Open in Mail App</span>
                </a>
              </div>

              <button
                type="button"
                disabled={
                  markSentMutation.isPending || !subject.trim() || !body.trim()
                }
                onClick={() => markSentMutation.mutate()}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-indigo-600 text-white rounded-xl text-xs font-semibold transition-all shadow-xs disabled:opacity-40 cursor-pointer"
              >
                {markSentMutation.isPending ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Logging Send...</span>
                  </>
                ) : (
                  <>
                    <Send size={14} />
                    <span>Mark as Sent</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Unified Activity Timeline */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <History size={17} className="text-indigo-600" />
                  <span>Outreach & Activity Timeline</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Chronological log of all sent emails, logged replies, and stage changes
                </p>
              </div>

              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl w-fit">
                {(
                  [
                    { key: 'all', label: 'All' },
                    { key: 'emails', label: `Emails (${emails.length})` },
                    {
                      key: 'status',
                      label: `Status (${prospect.statusHistory?.length || 0})`,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setTimelineFilter(tab.key)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                      timelineFilter === tab.key
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {emailsLoading ? (
              <div className="py-10 text-center text-xs text-slate-400 animate-pulse">
                Loading outreach timeline...
              </div>
            ) : timelineItems.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                <Mail size={24} className="text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">No outreach activity logged yet</p>
                <p className="text-xs text-slate-400 mt-1">
                  Compose an email above and click “Mark as Sent” to start tracking your conversation.
                </p>
              </div>
            ) : (
              <div className="space-y-4 relative before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
                {timelineItems.map((item, idx) => {
                  if (item.kind === 'email') {
                    const em = item.data
                    const isOutbound = em.direction === 'outbound'
                    return (
                      <div key={`email-${em._id}`} className="relative pl-10">
                        <div
                          className={`absolute left-0 top-1 w-7 h-7 rounded-full flex items-center justify-center border-2 border-white shadow-xs ${
                            isOutbound
                              ? 'bg-indigo-600 text-white'
                              : 'bg-emerald-600 text-white'
                          }`}
                        >
                          {isOutbound ? <Send size={12} /> : <Inbox size={12} />}
                        </div>

                        <div
                          className={`rounded-xl border p-4 space-y-2 ${
                            isOutbound
                              ? 'bg-slate-50/60 border-slate-200/80'
                              : 'bg-emerald-50/40 border-emerald-200/80'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span
                                className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                                  isOutbound
                                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                    : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                }`}
                              >
                                {isOutbound ? 'Outbound Sent' : 'Inbound Reply'}
                              </span>
                              {em.template?.name && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600">
                                  <FileText size={10} />
                                  {em.template.name}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-400 font-mono">
                              {new Date(em.loggedAt).toLocaleString()}
                            </span>
                          </div>

                          <p className="text-xs font-bold text-slate-900">
                            {em.subject || '(No subject)'}
                          </p>
                          <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed bg-white/80 rounded-lg p-3 border border-slate-200/60">
                            {em.body}
                          </p>
                        </div>
                      </div>
                    )
                  }

                  const st = item.data
                  const stMeta = STATUS_META[st.status] || STATUS_META.new
                  return (
                    <div key={`status-${idx}-${st.changedAt}`} className="relative pl-10">
                      <div className="absolute left-1.5 top-1.5 w-4 h-4 rounded-full bg-white border-2 border-slate-300 flex items-center justify-center">
                        <span className={`w-1.5 h-1.5 rounded-full ${stMeta.dotClass}`} />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 py-1 text-xs">
                        <div className="flex items-center gap-2 flex-wrap text-slate-600">
                          <span>Status moved to</span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${stMeta.badgeClass}`}
                          >
                            {stMeta.label}
                          </span>
                          {st.changedBy?.name && (
                            <span className="text-slate-400">by {st.changedBy.name}</span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {new Date(st.changedAt).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT SIDEBAR: Contact Details, Notes, & Linked Tasks */}
        <div className="lg:col-span-4 space-y-6">
          {/* Contact & Campaign Details Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Prospect & Contact Info</h3>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Primary Contact
                </span>
                <p className="font-semibold text-slate-900">
                  {prospect.contactName || 'No contact name'}
                </p>
                {prospect.contactEmail ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-slate-600 truncate">
                      {prospect.contactEmail}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyEmailAddress}
                      className="p-1 text-slate-400 hover:text-indigo-600 rounded hover:bg-slate-200/60 cursor-pointer shrink-0"
                      title="Copy email"
                    >
                      {copiedEmail ? (
                        <Check size={13} className="text-emerald-600" />
                      ) : (
                        <Copy size={13} />
                      )}
                    </button>
                  </div>
                ) : (
                  <p className="text-slate-400 italic">No email address recorded</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400 block">Niche</span>
                  <span className="font-medium text-slate-800">{prospect.niche || '—'}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[10px] text-slate-400 block">Country</span>
                  <span className="font-medium text-slate-800">{prospect.country || '—'}</span>
                </div>
              </div>

              {prospect.campaign && (
                <div className="p-3 rounded-xl bg-indigo-50/50 border border-indigo-100 space-y-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-600">
                    <Briefcase size={11} />
                    <span>Campaign</span>
                  </div>
                  <Link
                    to={`/app/campaigns/${prospect.campaign._id}`}
                    className="font-bold text-slate-900 hover:text-indigo-600 block truncate"
                  >
                    {prospect.campaign.name}
                  </Link>
                  {prospect.campaign.client && (
                    <p className="text-[11px] text-slate-500">
                      Client: {prospect.campaign.client.name}
                    </p>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                <span>Last Contacted</span>
                <span className="font-mono text-slate-700">
                  {prospect.lastContactedAt
                    ? new Date(prospect.lastContactedAt).toLocaleDateString()
                    : 'Never'}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Next Follow-Up</span>
                <span className="font-mono text-amber-700 font-semibold">
                  {prospect.nextFollowUpAt
                    ? new Date(prospect.nextFollowUpAt).toLocaleDateString()
                    : 'None scheduled'}
                </span>
              </div>

              {/* Tags */}
              {prospect.tags && prospect.tags.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1.5">
                    <Tag size={10} />
                    Tags
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {prospect.tags.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Notes Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Notes</h3>
              {notesDirty && (
                <button
                  type="button"
                  disabled={updateProspectMutation.isPending}
                  onClick={() => updateProspectMutation.mutate({ notes: notesDraft })}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-600 text-white rounded-lg text-[11px] font-semibold hover:bg-indigo-700 cursor-pointer"
                >
                  <Save size={11} />
                  Save
                </button>
              )}
            </div>
            <textarea
              rows={4}
              value={notesDraft}
              onChange={(e) => {
                setNotesDraft(e.target.value)
                setNotesDirty(true)
              }}
              placeholder="Pricing terms, editorial guidelines, relationship context..."
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none resize-y"
            />
          </div>

          {/* Linked Follow-up & Tasks Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(0,0,0,0.02)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Clock size={15} className="text-indigo-600" />
                <span>Tasks ({openTasksCount} open)</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowTaskModal(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                <Plus size={13} />
                Add Task
              </button>
            </div>

            {tasksLoading ? (
              <div className="py-4 text-center text-xs text-slate-400 animate-pulse">
                Loading tasks...
              </div>
            ) : prospectTasks.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 text-center border border-dashed border-slate-200 rounded-xl">
                No tasks scheduled for this prospect.
              </p>
            ) : (
              <div className="space-y-2">
                {prospectTasks.map((t) => (
                  <div
                    key={t._id}
                    className={`p-2.5 rounded-xl border flex items-start gap-2.5 text-xs ${
                      t.isDone
                        ? 'bg-slate-50/70 border-slate-100 opacity-65'
                        : 'bg-white border-slate-200/80'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => completeTaskMutation.mutate(t._id)}
                      className={`mt-0.5 shrink-0 cursor-pointer ${
                        t.isDone
                          ? 'text-emerald-600'
                          : 'text-slate-300 hover:text-emerald-600'
                      }`}
                      title={t.isDone ? 'Mark incomplete' : 'Mark complete'}
                    >
                      <CheckCircle2 size={16} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`font-medium ${
                          t.isDone ? 'line-through text-slate-400' : 'text-slate-800'
                        }`}
                      >
                        {t.title}
                      </p>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-1">
                        <span className="uppercase font-semibold">
                          {t.type === 'follow_up' ? 'Follow-up' : 'Manual'}
                        </span>
                        <span>•</span>
                        <span className="font-mono flex items-center gap-1">
                          <Calendar size={10} />
                          {new Date(t.dueAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── Log Reply Modal ─────────────────────────────────────────────────── */}
      {showReplyModal && (
        <LogReplyModal
          domain={prospect.domain}
          defaultSubject={
            latestOutboundSubject
              ? `Re: ${latestOutboundSubject.replace(/^Re:\s*/i, '')}`
              : `Re: Outreach to ${prospect.domain}`
          }
          onClose={() => setShowReplyModal(false)}
          onSubmit={(payload) => logReplyMutation.mutate(payload)}
          isSubmitting={logReplyMutation.isPending}
        />
      )}

      {/* ─── Edit Prospect Modal ─────────────────────────────────────────────── */}
      {showEditModal && (
        <EditProspectModal
          prospect={prospect}
          onClose={() => setShowEditModal(false)}
          onSubmit={(updates) => updateProspectMutation.mutate(updates)}
          isSubmitting={updateProspectMutation.isPending}
        />
      )}

      {/* ─── Quick Add Task Modal ────────────────────────────────────────────── */}
      {showTaskModal && (
        <AddProspectTaskModal
          domain={prospect.domain}
          onClose={() => setShowTaskModal(false)}
          onSubmit={(payload) => createTaskMutation.mutate(payload)}
          isSubmitting={createTaskMutation.isPending}
        />
      )}

      {/* ─── Delete Confirm Modal ────────────────────────────────────────────── */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setShowDeleteConfirm(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Delete Prospect?</h3>
            <p className="text-xs text-slate-600">
              Delete <strong>{prospect.domain}</strong> along with its email logs and linked tasks?
              This cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteProspectMutation.isPending}
                onClick={() => deleteProspectMutation.mutate()}
                className="px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                {deleteProspectMutation.isPending ? 'Deleting...' : 'Delete Prospect'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Sub-Modals ──────────────────────────────────────────────────────────────

function LogReplyModal({
  domain,
  defaultSubject,
  onClose,
  onSubmit,
  isSubmitting,
}: {
  domain: string
  defaultSubject: string
  onClose: () => void
  onSubmit: (payload: {
    subject: string
    body: string
    nextStatus: 'replied' | 'negotiating' | 'agreed' | 'lost'
    idempotencyKey: string
  }) => void
  isSubmitting: boolean
}) {
  const [subject, setSubject] = useState(defaultSubject)
  const [body, setBody] = useState('')
  const [nextStatus, setNextStatus] = useState<'replied' | 'negotiating' | 'agreed' | 'lost'>(
    'replied'
  )
  const [idempotencyKey] = useState(createIdempotencyKey)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-xs" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <MessageSquare size={17} className="text-amber-600" />
            <span>Log Reply from {domain}</span>
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            onSubmit({ subject: subject.trim(), body: body.trim(), nextStatus, idempotencyKey })
          }}
          className="space-y-3.5"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reply Subject
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Paste Reply Text <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Paste the prospect's email reply here..."
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Move Pipeline Stage To
            </label>
            <select
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value as any)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              <option value="replied">Replied (default)</option>
              <option value="negotiating">Negotiating</option>
              <option value="agreed">Agreed</option>
              <option value="lost">Lost / Rejected</option>
            </select>
            <p className="text-[11px] text-slate-400 mt-1">
              Logging a reply automatically closes any pending follow-up tasks for this prospect.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !body.trim()}
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Saving...' : 'Save Reply'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function EditProspectModal({
  prospect,
  onClose,
  onSubmit,
  isSubmitting,
}: {
  prospect: ProspectDetailData
  onClose: () => void
  onSubmit: (updates: Record<string, any>) => void
  isSubmitting: boolean
}) {
  const [contactName, setContactName] = useState(prospect.contactName || '')
  const [contactEmail, setContactEmail] = useState(prospect.contactEmail || '')
  const [pageUrl, setPageUrl] = useState(prospect.pageUrl || '')
  const [niche, setNiche] = useState(prospect.niche || '')
  const [country, setCountry] = useState(prospect.country || '')
  const [listName, setListName] = useState(prospect.listName || 'General')
  const [dr, setDr] = useState(String(prospect.metrics?.dr ?? 0))
  const [traffic, setTraffic] = useState(String(prospect.metrics?.traffic ?? 0))
  const [tags, setTags] = useState((prospect.tags || []).join(', '))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-xs" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Globe size={17} className="text-indigo-600" />
            <span>Edit {prospect.domain}</span>
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            onSubmit({
              contactName: contactName.trim(),
              contactEmail: contactEmail.trim(),
              pageUrl: pageUrl.trim(),
              niche: niche.trim(),
              country: country.trim(),
              listName: listName.trim() || 'General',
              dr: Math.min(100, Math.max(0, parseInt(dr, 10) || 0)),
              traffic: Math.max(0, parseInt(traffic, 10) || 0),
              tags: tags
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean),
            })
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Name
              </label>
              <input
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Email
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target Page URL</label>
            <input
              type="text"
              value={pageUrl}
              onChange={(e) => setPageUrl(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">List Name</label>
              <input
                type="text"
                value={listName}
                onChange={(e) => setListName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Niche</label>
              <input
                type="text"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Country</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">DR (0-100)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={dr}
                onChange={(e) => setDr(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Monthly Traffic
              </label>
              <input
                type="number"
                min={0}
                value={traffic}
                onChange={(e) => setTraffic(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function AddProspectTaskModal({
  domain,
  onClose,
  onSubmit,
  isSubmitting,
}: {
  domain: string
  onClose: () => void
  onSubmit: (payload: { title: string; dueAt: string; type: 'follow_up' | 'manual' }) => void
  isSubmitting: boolean
}) {
  const [title, setTitle] = useState(`Follow up with ${domain}`)
  const [dueAt, setDueAt] = useState(() => {
    const d = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)
    return d.toISOString().substring(0, 10)
  })
  const [type, setType] = useState<'follow_up' | 'manual'>('follow_up')

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-xs" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">New Task for {domain}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            onSubmit({ title: title.trim(), dueAt, type })
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Task Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Due Date</label>
              <input
                type="date"
                required
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
              >
                <option value="follow_up">Follow-up</option>
                <option value="manual">Manual To-Do</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !title.trim() || !dueAt}
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Saving...' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
