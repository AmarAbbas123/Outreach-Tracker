import { useState, useMemo } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Plus,
  Link2,
  ExternalLink,
  Download,
  Search,
  Edit2,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  X,
  RotateCcw,
  Calendar,
} from 'lucide-react'
import api from '../api/client'
import { useClient } from '../context/ClientContext'

// ─── Types ───────────────────────────────────────────────────────────────────

type LinkStatus = 'pending' | 'live' | 'lost'
type LinkRel = 'dofollow' | 'nofollow' | 'sponsored' | 'ugc'
type DateRange = 'all' | '7d' | '30d' | 'month' | 'custom'

interface WonLink {
  _id: string
  sourceUrl: string
  targetUrl?: string
  anchorText?: string
  rel: LinkRel
  status: LinkStatus
  cost: number
  liveDate: string
  lostDate?: string | null
  notes?: string
  campaign?: {
    _id: string
    name: string
    client?: { _id: string; name: string } | null
  } | null
  prospect?: {
    _id: string
    domain: string
    contactName?: string
  } | null
}

interface LinkStats {
  total: number
  liveCount: number
  pendingCount: number
  lostCount: number
  totalCost: number
  avgCost: number
}

interface CampaignOption {
  _id: string
  name: string
  targetUrls?: string[]
  client?: { _id: string; name: string } | null
}

interface ProspectOption {
  _id: string
  domain: string
  campaign?: { _id: string; name: string } | string | null
}

const STATUS_BADGE: Record<LinkStatus, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  live: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  lost: 'bg-rose-50 text-rose-700 border-rose-200',
}

const REL_BADGE: Record<LinkRel, string> = {
  dofollow: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  nofollow: 'bg-slate-100 text-slate-600 border-slate-200',
  sponsored: 'bg-orange-50 text-orange-700 border-orange-200',
  ugc: 'bg-purple-50 text-purple-700 border-purple-200',
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function Links() {
  const queryClient = useQueryClient()
  const { selectedClientId } = useClient()

  // Filters
  const [statusFilter, setStatusFilter] = useState<LinkStatus | 'all'>('all')
  const [campaignFilter, setCampaignFilter] = useState<string>('all')
  const [relFilter, setRelFilter] = useState<LinkRel | 'all'>('all')
  const [dateRange, setDateRange] = useState<DateRange>('all')
  const [customFrom, setCustomFrom] = useState<string>('')
  const [customTo, setCustomTo] = useState<string>('')
  const [search, setSearch] = useState<string>('')

  // Modals & Banners
  const [showAddModal, setShowAddModal] = useState(false)
  const [linkToEdit, setLinkToEdit] = useState<WonLink | null>(null)
  const [linkToMarkLost, setLinkToMarkLost] = useState<WonLink | null>(null)
  const [linkToDelete, setLinkToDelete] = useState<WonLink | null>(null)
  const [isExporting, setIsExporting] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const queryParams = useMemo(() => {
    const params: Record<string, string> = { limit: '200' }
    if (statusFilter !== 'all') params.status = statusFilter
    if (campaignFilter !== 'all') params.campaign = campaignFilter
    if (selectedClientId) params.client = selectedClientId
    if (relFilter !== 'all') params.rel = relFilter
    if (search.trim()) params.q = search.trim()
    if (dateRange === 'custom') {
      if (customFrom) params.from = customFrom
      if (customTo) params.to = customTo
    } else if (dateRange !== 'all') {
      params.range = dateRange
    }
    return params
  }, [statusFilter, campaignFilter, selectedClientId, relFilter, search, dateRange, customFrom, customTo])

  // 1. Fetch Links
  const { data: linksResponse, isLoading } = useQuery<{
    links: WonLink[]
    stats: LinkStats
  }>({
    queryKey: ['links', queryParams],
    queryFn: async () => {
      const res = await api.get('/links', { params: queryParams })
      return res.data?.data
    },
  })

  // 2. Fetch Campaigns for filter & modal
  const { data: campaigns = [] } = useQuery<CampaignOption[]>({
    queryKey: ['campaigns-options', selectedClientId],
    queryFn: async () => {
      const params: Record<string, string> = { limit: '100' }
      if (selectedClientId) params.client = selectedClientId
      const res = await api.get('/campaigns', { params })
      return res.data?.data?.campaigns || []
    },
  })

  const links = linksResponse?.links || []
  const stats: LinkStats = linksResponse?.stats || {
    total: 0,
    liveCount: 0,
    pendingCount: 0,
    lostCount: 0,
    totalCost: 0,
    avgCost: 0,
  }

  const invalidateAllLinkQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['links'] })
    queryClient.invalidateQueries({ queryKey: ['campaigns'] })
    queryClient.invalidateQueries({ queryKey: ['campaign-detail'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] })
    queryClient.invalidateQueries({ queryKey: ['reports-data'] })
  }

  // Create Link
  const createMutation = useMutation({
    mutationFn: async (payload: Record<string, any>) => {
      const res = await api.post('/links', payload)
      return res.data
    },
    onSuccess: () => {
      invalidateAllLinkQueries()
      setShowAddModal(false)
      setFeedback({ type: 'success', text: 'Won backlink logged successfully.' })
    },
    onError: (err: any) => {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to log won link.',
      })
    },
  })

  // Update Link
  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: Record<string, any> }) => {
      const res = await api.patch(`/links/${id}`, payload)
      return res.data
    },
    onSuccess: () => {
      invalidateAllLinkQueries()
      setLinkToEdit(null)
      setLinkToMarkLost(null)
      setFeedback({ type: 'success', text: 'Link updated.' })
    },
    onError: (err: any) => {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to update link.',
      })
    },
  })

  // Delete Link
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/links/${id}`)
    },
    onSuccess: () => {
      invalidateAllLinkQueries()
      setLinkToDelete(null)
      setFeedback({ type: 'success', text: 'Link removed.' })
    },
    onError: (err: any) => {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to delete link.',
      })
    },
  })

  // Export CSV (respects all active filters)
  const handleExportCsv = async () => {
    try {
      setIsExporting(true)
      const res = await api.get('/links/export', {
        params: queryParams,
        responseType: 'blob',
      })
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `won-links-${new Date().toISOString().substring(0, 10)}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch {
      setFeedback({ type: 'error', text: 'Failed to export links CSV.' })
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="space-y-6 max-w-7xl pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Won Backlinks</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track every earned link with live/lost status, anchor text, campaign attribution, and cost.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            disabled={isExporting || stats.total === 0}
            onClick={handleExportCsv}
            className="flex items-center gap-2 px-3.5 py-2 border border-slate-200/90 bg-white text-slate-700 text-xs font-medium rounded-xl hover:bg-slate-50 transition-colors shadow-2xs disabled:opacity-40 cursor-pointer"
          >
            <Download size={14} />
            <span>{isExporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-medium rounded-xl transition-colors shadow-xs cursor-pointer"
          >
            <Plus size={15} /> Log Link
          </button>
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
          <button onClick={() => setFeedback(null)} className="text-slate-500 hover:text-slate-800 cursor-pointer">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Stats Strip (Total, Live, Total Cost, Avg Cost) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs text-slate-500 font-medium">Filtered Links</p>
          <p className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">{stats.total}</p>
          <p className="text-[11px] text-slate-400 mt-1">
            {stats.pendingCount} pending · {stats.lostCount} lost
          </p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs text-slate-500 font-medium">Live Links</p>
          <p className="text-2xl font-semibold text-emerald-600 tracking-tight mt-1">
            {stats.liveCount}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Counted in campaign goals</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs text-slate-500 font-medium">Total Spend</p>
          <p className="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            ${stats.totalCost.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Across filtered rows</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-xs text-slate-500 font-medium">Average Cost</p>
          <p className="text-2xl font-semibold text-indigo-600 tracking-tight mt-1">
            ${stats.avgCost.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Per logged placement</p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Status Pill Tabs */}
          <div className="flex gap-1 bg-slate-100/90 border border-slate-200/70 rounded-xl p-1 w-full sm:w-fit overflow-x-auto no-scrollbar">
            {(['all', 'live', 'pending', 'lost'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors capitalize cursor-pointer ${
                  statusFilter === s
                    ? 'bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/60'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {s === 'all' ? 'All' : s}
              </button>
            ))}
          </div>

          {/* Search + Dropdown Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-initial min-w-[190px]">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search URL or anchor..."
                className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>

            <select
              value={campaignFilter}
              onChange={(e) => setCampaignFilter(e.target.value)}
              className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs bg-white text-slate-700 font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              <option value="all">All Campaigns</option>
              {campaigns.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={relFilter}
              onChange={(e) => setRelFilter(e.target.value as LinkRel | 'all')}
              className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs bg-white text-slate-700 font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              <option value="all">All Rel Types</option>
              <option value="dofollow">Dofollow</option>
              <option value="nofollow">Nofollow</option>
              <option value="sponsored">Sponsored</option>
              <option value="ugc">UGC</option>
            </select>

            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as DateRange)}
              className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs bg-white text-slate-700 font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              <option value="all">All Time</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="month">This Month</option>
              <option value="custom">Custom Range</option>
            </select>
          </div>
        </div>

        {dateRange === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-500 font-medium inline-flex items-center gap-1">
              <Calendar size={12} /> Live Date Range:
            </span>
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="px-2.5 py-1 border border-slate-200 rounded-lg text-xs"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="px-2.5 py-1 border border-slate-200 rounded-lg text-xs"
            />
          </div>
        )}
      </div>

      {/* Links List / Empty State */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-xs text-slate-400 animate-pulse">
          Loading won backlinks...
        </div>
      ) : links.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center shadow-2xs">
          <div className="w-12 h-12 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-center mx-auto mb-4">
            <Link2 className="text-emerald-600" size={22} />
          </div>
          <h3 className="text-sm font-semibold text-slate-900 mb-1">
            {statusFilter === 'all' && campaignFilter === 'all' && !search
              ? 'No won links logged yet'
              : 'No links match your filters'}
          </h3>
          <p className="text-xs text-slate-500 mb-5 max-w-sm mx-auto leading-relaxed">
            Log earned backlinks manually here, or they are prompted automatically when moving a prospect to Link Live in the Pipeline.
          </p>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-medium rounded-xl transition-colors shadow-xs cursor-pointer"
          >
            <Plus size={15} /> Log Link
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="px-4 py-3">Source & Target</th>
                  <th className="px-4 py-3 hidden md:table-cell">Anchor</th>
                  <th className="px-4 py-3 hidden lg:table-cell">Campaign & Prospect</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 hidden sm:table-cell">Rel</th>
                  <th className="px-4 py-3 hidden xl:table-cell">Cost</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {links.map((l) => (
                  <tr key={l._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3.5 max-w-xs">
                      <a
                        href={l.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-indigo-600 hover:underline flex items-center gap-1 truncate"
                        title={l.sourceUrl}
                      >
                        <span className="truncate">{l.sourceUrl}</span>
                        <ExternalLink size={11} className="shrink-0" />
                      </a>
                      {l.targetUrl && (
                        <p className="text-[11px] text-slate-500 truncate mt-0.5" title={l.targetUrl}>
                          → {l.targetUrl}
                        </p>
                      )}
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                        Live: {new Date(l.liveDate).toLocaleDateString()}
                        {l.status === 'lost' && l.lostDate && (
                          <span className="text-rose-500 ml-2">
                            • Lost: {new Date(l.lostDate).toLocaleDateString()}
                          </span>
                        )}
                      </p>
                    </td>

                    <td className="px-4 py-3.5 text-slate-700 hidden md:table-cell max-w-[180px] truncate">
                      {l.anchorText || <span className="text-slate-400">—</span>}
                    </td>

                    <td className="px-4 py-3.5 hidden lg:table-cell">
                      {l.campaign ? (
                        <RouterLink
                          to={`/app/campaigns/${l.campaign._id}`}
                          className="font-medium text-slate-800 hover:text-indigo-600 hover:underline block truncate max-w-[180px]"
                        >
                          {l.campaign.name}
                        </RouterLink>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                      {l.prospect && (
                        <RouterLink
                          to={`/app/prospects/${l.prospect._id}`}
                          className="text-[11px] text-slate-500 hover:text-indigo-600 hover:underline inline-block mt-0.5"
                        >
                          {l.prospect.domain}
                        </RouterLink>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${STATUS_BADGE[l.status]}`}
                      >
                        {l.status}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 hidden sm:table-cell">
                      <span
                        className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full border ${REL_BADGE[l.rel]}`}
                      >
                        {l.rel}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 font-mono text-slate-700 hidden xl:table-cell">
                      {l.cost > 0 ? `$${l.cost.toLocaleString()}` : 'Free'}
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        {l.status !== 'lost' ? (
                          <button
                            type="button"
                            onClick={() => setLinkToMarkLost(l)}
                            className="p-1.5 text-slate-400 hover:text-amber-600 rounded-lg hover:bg-amber-50 transition-colors cursor-pointer"
                            title="Mark as lost"
                          >
                            <XCircle size={14} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              updateMutation.mutate({
                                id: l._id,
                                payload: { status: 'live', lostDate: null },
                              })
                            }
                            className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg hover:bg-emerald-50 transition-colors cursor-pointer"
                            title="Restore to live"
                          >
                            <RotateCcw size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setLinkToEdit(l)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors cursor-pointer"
                          title="Edit link"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setLinkToDelete(l)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Delete link"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {(showAddModal || linkToEdit) && (
        <LinkFormModal
          title={linkToEdit ? 'Edit Won Link' : 'Log Won Link'}
          campaigns={campaigns}
          initialLink={linkToEdit}
          isSubmitting={createMutation.isPending || updateMutation.isPending}
          onClose={() => {
            setShowAddModal(false)
            setLinkToEdit(null)
          }}
          onSubmit={(payload) => {
            if (linkToEdit) {
              updateMutation.mutate({ id: linkToEdit._id, payload })
            } else {
              createMutation.mutate(payload)
            }
          }}
        />
      )}

      {/* Mark as Lost Modal (with Date) */}
      {linkToMarkLost && (
        <MarkLostModal
          link={linkToMarkLost}
          isSubmitting={updateMutation.isPending}
          onClose={() => setLinkToMarkLost(null)}
          onConfirm={(lostDate) =>
            updateMutation.mutate({
              id: linkToMarkLost._id,
              payload: { status: 'lost', lostDate },
            })
          }
        />
      )}

      {/* Delete Confirm Modal */}
      {linkToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setLinkToDelete(null)}
          />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Delete Link Record?</h3>
            <p className="text-xs text-slate-600 break-all">
              Permanently remove <strong>{linkToDelete.sourceUrl}</strong> from your won links log?
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setLinkToDelete(null)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(linkToDelete._id)}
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

// ─── Form Modal ──────────────────────────────────────────────────────────────

function LinkFormModal({
  title,
  campaigns,
  initialLink,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  title: string
  campaigns: CampaignOption[]
  initialLink: WonLink | null
  isSubmitting: boolean
  onClose: () => void
  onSubmit: (payload: Record<string, any>) => void
}) {
  const [sourceUrl, setSourceUrl] = useState(initialLink?.sourceUrl || '')
  const [targetUrl, setTargetUrl] = useState(initialLink?.targetUrl || '')
  const [anchorText, setAnchorText] = useState(initialLink?.anchorText || '')
  const [rel, setRel] = useState<LinkRel>(initialLink?.rel || 'dofollow')
  const [status, setStatus] = useState<LinkStatus>(initialLink?.status || 'live')
  const [cost, setCost] = useState(String(initialLink?.cost ?? 0))
  const [liveDate, setLiveDate] = useState(
    initialLink?.liveDate
      ? new Date(initialLink.liveDate).toISOString().substring(0, 10)
      : new Date().toISOString().substring(0, 10)
  )
  const [lostDate, setLostDate] = useState(
    initialLink?.lostDate
      ? new Date(initialLink.lostDate).toISOString().substring(0, 10)
      : new Date().toISOString().substring(0, 10)
  )
  const [campaignId, setCampaignId] = useState(
    initialLink?.campaign?._id || campaigns[0]?._id || ''
  )
  const [prospectId, setProspectId] = useState(initialLink?.prospect?._id || '')
  const [notes, setNotes] = useState(initialLink?.notes || '')

  // Fetch prospects scoped to selected campaign so linking is fast and accurate
  const { data: prospectOptions = [] } = useQuery<ProspectOption[]>({
    queryKey: ['link-modal-prospects', campaignId],
    queryFn: async () => {
      const params: Record<string, string> = { limit: '100' }
      if (campaignId) params.campaign = campaignId
      const res = await api.get('/prospects', { params })
      return res.data?.data?.prospects || []
    },
    enabled: !!campaignId,
  })

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg p-5 sm:p-6 overflow-y-auto max-h-[90vh]">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <form
          className="space-y-3.5"
          onSubmit={(e) => {
            e.preventDefault()
            onSubmit({
              campaign: campaignId,
              prospect: prospectId || null,
              sourceUrl: sourceUrl.trim(),
              targetUrl: targetUrl.trim(),
              anchorText: anchorText.trim(),
              rel,
              status,
              cost: parseFloat(cost) || 0,
              liveDate,
              lostDate: status === 'lost' ? lostDate : null,
              notes: notes.trim(),
            })
          }}
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Campaign <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={campaignId}
              onChange={(e) => {
                setCampaignId(e.target.value)
                setProspectId('')
              }}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            >
              <option value="">Select campaign...</option>
              {campaigns.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} {c.client?.name ? `(${c.client.name})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Linked Prospect (Optional)
            </label>
            <select
              value={prospectId}
              onChange={(e) => setProspectId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            >
              <option value="">None / Direct entry</option>
              {prospectOptions.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.domain}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Source URL <span className="text-rose-500">*</span>
            </label>
            <input
              type="url"
              required
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://example.com/page-with-link"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target URL</label>
            <input
              type="url"
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://your-client-site.com/page"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Anchor Text</label>
              <input
                type="text"
                value={anchorText}
                onChange={(e) => setAnchorText(e.target.value)}
                placeholder="e.g. best SEO tool"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Rel Type</label>
              <select
                value={rel}
                onChange={(e) => setRel(e.target.value as LinkRel)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
              >
                <option value="dofollow">Dofollow</option>
                <option value="nofollow">Nofollow</option>
                <option value="sponsored">Sponsored</option>
                <option value="ugc">UGC</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as LinkStatus)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
              >
                <option value="live">Live</option>
                <option value="pending">Pending</option>
                <option value="lost">Lost</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Cost ($)</label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Live Date</label>
              <input
                type="date"
                value={liveDate}
                onChange={(e) => setLiveDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {status === 'lost' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Lost Date</label>
              <input
                type="date"
                value={lostDate}
                onChange={(e) => setLostDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes..."
              className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          <div className="flex gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !campaignId || !sourceUrl.trim()}
              className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Saving...' : 'Save Link'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Mark Lost Modal ─────────────────────────────────────────────────────────

function MarkLostModal({
  link,
  isSubmitting,
  onClose,
  onConfirm,
}: {
  link: WonLink
  isSubmitting: boolean
  onClose: () => void
  onConfirm: (lostDate: string) => void
}) {
  const [lostDate, setLostDate] = useState(new Date().toISOString().substring(0, 10))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-xs" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-sm p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">Mark Link as Lost</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <p className="text-xs text-slate-600 break-all">
          Record the date when <strong>{link.sourceUrl}</strong> was removed or lost. Lost links are excluded from live campaign goal counts.
        </p>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Lost Date</label>
          <input
            type="date"
            value={lostDate}
            onChange={(e) => setLostDate(e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting || !lostDate}
            onClick={() => onConfirm(lostDate)}
            className="px-4 py-2 bg-amber-600 text-white rounded-xl text-xs font-bold hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? 'Saving...' : 'Mark as Lost'}
          </button>
        </div>
      </div>
    </div>
  )
}
