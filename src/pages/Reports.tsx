import { useState, useMemo, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  BarChart3,
  LineChart,
  TrendingUp,
  Mail,
  Users,
  Target,
  DollarSign,
  Download,
  Printer,
  Award,
  ShieldCheck,
  ChevronRight,
  ArrowUpRight,
  Briefcase,
  Search,
  Link2,
  Inbox,
} from 'lucide-react'
import api from '../api/client'
import { useClient } from '../context/ClientContext'
import {
  MiniSparkBars,
  MiniSparkLine,
  GoalDonutRing,
  OutreachVelocityChart,
  type TimelinePoint,
} from '../components/dashboard/DashboardCharts'

// ─── Types ───────────────────────────────────────────────────────────────────

type DateRange = '7d' | '30d' | '90d' | 'month' | 'all'

interface ReportKPIs {
  totalProspects: number
  emailsSent: number
  replies: number
  replyRate: number
  linksWon: number
  winRate: number
  overallConversion: number
  totalSpend: number
  costPerLink: number
  avgDr: number
}

interface FunnelStep {
  stage: string
  label: string
  count: number
  pct: number
}

interface StageCount {
  key: string
  label: string
  count: number
}

interface LinkBreakdown {
  byRel: { rel: string; count: number; pct: number; totalCost: number }[]
  paidCount: number
  freeCount: number
  totalSpend: number
  avgCost: number
}

interface CampaignPerf {
  _id: string
  name: string
  type: string
  status: string
  client: { _id: string; name: string; domain?: string } | null
  prospects: number
  emailsSent: number
  replies: number
  replyRate: number
  linksWon: number
  goalLinks: number
  linksProgress: number
  spend: number
  budget: number
  costPerLink: number
}

interface ReportData {
  kpis: ReportKPIs
  funnel: FunnelStep[]
  stages: StageCount[]
  activityTimeline: TimelinePoint[]
  linkBreakdown: LinkBreakdown
  campaignPerformance: CampaignPerf[]
}

const ranges: { key: DateRange; label: string; shortLabel: string }[] = [
  { key: '7d', label: 'Last 7 Days', shortLabel: '7D' },
  { key: '30d', label: 'Last 30 Days', shortLabel: '30D' },
  { key: '90d', label: 'Last 90 Days', shortLabel: '90D' },
  { key: 'month', label: 'This Month', shortLabel: 'Month' },
  { key: 'all', label: 'All Time', shortLabel: 'All' },
]

const REL_COLORS: Record<string, string> = {
  dofollow: '#10b981',
  nofollow: '#6366f1',
  sponsored: '#f59e0b',
  ugc: '#8b5cf6',
}

export default function Reports() {
  const { selectedClientId, clients } = useClient()

  const [range, setRange] = useState<DateRange>('30d')
  const [chartMode, setChartMode] = useState<'area' | 'bars'>('area')
  const [localClientFilter, setLocalClientFilter] = useState<string>('')
  const [campaignFilter, setCampaignFilter] = useState<string>('all')
  const [campaignSearch, setCampaignSearch] = useState('')
  const [exportMenuOpen, setExportMenuOpen] = useState(false)

  const exportRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  // Active client filter
  const effectiveClientFilter = selectedClientId || localClientFilter

  // Fetch campaigns for dropdown filter
  const { data: campaignsData } = useQuery<{ campaigns: { _id: string; name: string }[] }>({
    queryKey: ['campaigns-for-reports', effectiveClientFilter],
    queryFn: async () => {
      const url = effectiveClientFilter
        ? `/campaigns?client=${effectiveClientFilter}&limit=100`
        : '/campaigns?limit=100'
      const res = await api.get(url)
      return res.data?.data
    },
  })

  const availableCampaigns = campaignsData?.campaigns || []

  // Fetch report data
  const { data: reportResponse, isLoading } = useQuery<{ data: ReportData }>({
    queryKey: ['reports-data', range, effectiveClientFilter, campaignFilter],
    queryFn: async () => {
      const params = new URLSearchParams()
      params.append('range', range)
      if (effectiveClientFilter) params.append('client', effectiveClientFilter)
      if (campaignFilter && campaignFilter !== 'all') params.append('campaign', campaignFilter)

      const res = await api.get(`/reports?${params.toString()}`)
      return res.data
    },
  })

  const reportData = reportResponse?.data

  const kpis: ReportKPIs = reportData?.kpis || {
    totalProspects: 0,
    emailsSent: 0,
    replies: 0,
    replyRate: 0,
    linksWon: 0,
    winRate: 0,
    overallConversion: 0,
    totalSpend: 0,
    costPerLink: 0,
    avgDr: 0,
  }

  const funnel: FunnelStep[] = reportData?.funnel || []
  const stages: StageCount[] = reportData?.stages || []
  const timeline: TimelinePoint[] = reportData?.activityTimeline || []
  const linkBreakdown: LinkBreakdown = reportData?.linkBreakdown || {
    byRel: [],
    paidCount: 0,
    freeCount: 0,
    totalSpend: 0,
    avgCost: 0,
  }
  const campaigns: CampaignPerf[] = reportData?.campaignPerformance || []

  const sentSeries = timeline.map((p) => p.sent)
  const replySeries = timeline.map((p) => p.replies)
  const wonSeries = timeline.map((p) => p.won)

  // Donut segments for Link Quality & Rel Breakdown
  const linkRelSegments = useMemo(() => {
    if (linkBreakdown.byRel.length === 0) {
      return [
        { label: 'Organic', value: linkBreakdown.freeCount, color: '#10b981' },
        { label: 'Paid', value: linkBreakdown.paidCount, color: '#6366f1' },
      ]
    }
    return linkBreakdown.byRel.map((item) => ({
      label: item.rel.charAt(0).toUpperCase() + item.rel.slice(1),
      value: item.count,
      color: REL_COLORS[item.rel.toLowerCase()] || '#64748b',
    }))
  }, [linkBreakdown])

  // Filter campaigns list by search
  const filteredCampaigns = useMemo(() => {
    if (!campaignSearch.trim()) return campaigns
    const q = campaignSearch.toLowerCase()
    return campaigns.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.client?.name && c.client.name.toLowerCase().includes(q))
    )
  }, [campaigns, campaignSearch])

  // CSV Export Trigger using authenticated axios client
  const handleExportCsv = async (type: 'campaigns' | 'prospects' | 'links') => {
    try {
      const params = new URLSearchParams()
      params.append('range', range)
      params.append('type', type)
      if (effectiveClientFilter) params.append('client', effectiveClientFilter)
      if (campaignFilter && campaignFilter !== 'all') params.append('campaign', campaignFilter)

      const res = await api.get(`/reports/export?${params.toString()}`, {
        responseType: 'blob',
      })
      const url = window.URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `outreach-report-${type}-${new Date().toISOString().substring(0, 10)}.csv`
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.URL.revokeObjectURL(url)
      setExportMenuOpen(false)
    } catch (err) {
      console.error('Export failed', err)
    }
  }

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* ─── Executive Header & Filter Bar ──────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-indigo-500/20">
            <BarChart3 size={20} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-semibold text-slate-900 tracking-tight">
                Outreach &amp; ROI Reports
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                Live Analytics
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Monitor response funnels, live backlink throughput, and cost-per-link metrics.
            </p>
          </div>
        </div>

        {/* Global Toolbar */}
        <div className="flex items-center gap-2 flex-wrap">
          {!selectedClientId && (
            <select
              value={localClientFilter}
              onChange={(e) => {
                setLocalClientFilter(e.target.value)
                setCampaignFilter('all')
              }}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-white font-medium focus:ring-2 focus:ring-indigo-500 shadow-2xs text-slate-700"
            >
              <option value="">All Clients</option>
              {clients.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={campaignFilter}
            onChange={(e) => setCampaignFilter(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-white font-medium focus:ring-2 focus:ring-indigo-500 shadow-2xs max-w-[170px] truncate text-slate-700"
          >
            <option value="all">All Campaigns</option>
            {availableCampaigns.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Date Range Switcher */}
          <div className="flex gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200/80 overflow-x-auto no-scrollbar shrink-0">
            {ranges.map(({ key, shortLabel, label }) => (
              <button
                key={key}
                type="button"
                title={label}
                onClick={() => setRange(key)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  range === key
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {shortLabel}
              </button>
            ))}
          </div>

          {/* Export CSV Dropdown */}
          <div className="relative" ref={exportRef}>
            <button
              type="button"
              onClick={() => setExportMenuOpen((o) => !o)}
              data-theme-preserve
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
            >
              <Download size={13} />
              <span>Export CSV</span>
            </button>

            {exportMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-52 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-30 animate-in fade-in zoom-in-95">
                <div className="px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                  Download Datasets
                </div>
                <button
                  type="button"
                  onClick={() => handleExportCsv('campaigns')}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 flex items-center justify-between cursor-pointer"
                >
                  <span>Campaign Performance</span>
                  <span className="text-[10px] text-slate-400 font-mono">.csv</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportCsv('prospects')}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 flex items-center justify-between cursor-pointer"
                >
                  <span>Prospect Pipeline</span>
                  <span className="text-[10px] text-slate-400 font-mono">.csv</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportCsv('links')}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 flex items-center justify-between cursor-pointer"
                >
                  <span>Won Backlinks Log</span>
                  <span className="text-[10px] text-slate-400 font-mono">.csv</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="p-2 bg-white border border-slate-200 text-slate-500 rounded-xl hover:bg-slate-50 hover:text-slate-900 shadow-2xs transition-colors cursor-pointer"
            title="Print or Save PDF"
          >
            <Printer size={15} />
          </button>
        </div>
      </div>

      {/* ─── Executive 6-Card KPI Grid ──────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {/* 1. Prospects */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs hover:border-blue-200/80 transition-all flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500">Prospects</span>
            <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
              <Users size={14} />
            </span>
          </div>
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              {isLoading ? (
                <div className="h-7 w-14 bg-slate-100 animate-pulse rounded-md" />
              ) : (
                <p className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
                  {kpis.totalProspects.toLocaleString()}
                </p>
              )}
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">In active scope</p>
            </div>
            <MiniSparkBars
              values={sentSeries.map((s, i) => s + (replySeries[i] || 0))}
              barClass="bg-sky-500"
              trackClass="bg-sky-100/70 dark:bg-sky-500/15"
            />
          </div>
        </div>

        {/* 2. Emails Sent */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs hover:border-indigo-200/80 transition-all flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500">Emails Sent</span>
            <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <Mail size={14} />
            </span>
          </div>
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              {isLoading ? (
                <div className="h-7 w-14 bg-slate-100 animate-pulse rounded-md" />
              ) : (
                <p className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
                  {kpis.emailsSent.toLocaleString()}
                </p>
              )}
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">Pitches delivered</p>
            </div>
            <MiniSparkBars values={sentSeries} barClass="bg-indigo-500" />
          </div>
        </div>

        {/* 3. Reply Rate */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs hover:border-violet-200/80 transition-all flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500">Reply Rate</span>
            <span className="p-1.5 rounded-lg bg-violet-50 text-violet-600">
              <TrendingUp size={14} />
            </span>
          </div>
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              {isLoading ? (
                <div className="h-7 w-14 bg-slate-100 animate-pulse rounded-md" />
              ) : (
                <p className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
                  {kpis.replyRate}%
                </p>
              )}
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                {kpis.replies} positive replies
              </p>
            </div>
            <MiniSparkLine values={replySeries} stroke="#8b5cf6" id="rep-reply" />
          </div>
        </div>

        {/* 4. Links Won */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs hover:border-emerald-200/80 transition-all flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500">Links Won</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <Award size={14} />
            </span>
          </div>
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              {isLoading ? (
                <div className="h-7 w-14 bg-slate-100 animate-pulse rounded-md" />
              ) : (
                <p className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
                  {kpis.linksWon.toLocaleString()}
                </p>
              )}
              <p className="text-[11px] text-emerald-600 font-medium mt-0.5 truncate">
                {kpis.winRate}% of replies won
              </p>
            </div>
            <MiniSparkLine values={wonSeries} stroke="#10b981" id="rep-won" />
          </div>
        </div>

        {/* 5. Cost Per Link */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs hover:border-amber-200/80 transition-all flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500">Cost / Link</span>
            <span className="p-1.5 rounded-lg bg-amber-50 text-amber-600">
              <DollarSign size={14} />
            </span>
          </div>
          <div>
            {isLoading ? (
              <div className="h-7 w-14 bg-slate-100 animate-pulse rounded-md" />
            ) : (
              <p className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
                ${kpis.costPerLink.toFixed(0)}
              </p>
            )}
            <p className="text-[11px] text-slate-400 mt-0.5 truncate">
              ${kpis.totalSpend.toLocaleString()} total spend
            </p>
          </div>
        </div>

        {/* 6. Average DR */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs hover:border-purple-200/80 transition-all flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500">Average DR</span>
            <span className="p-1.5 rounded-lg bg-purple-50 text-purple-600">
              <ShieldCheck size={14} />
            </span>
          </div>
          <div>
            {isLoading ? (
              <div className="h-7 w-12 bg-slate-100 animate-pulse rounded-md" />
            ) : (
              <p className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
                {kpis.avgDr > 0 ? kpis.avgDr : '—'}
              </p>
            )}
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
              <span>Authority score</span>
              {kpis.avgDr > 0 && (
                <span className="font-semibold text-purple-600">{Math.min(100, kpis.avgDr)}/100</span>
              )}
            </div>
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
              <div
                className="h-full bg-purple-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, kpis.avgDr || 0)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ─── Hero Analytics Row: Activity Velocity (8 cols) + Link Breakdown Donut (4 cols) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Main Interactive Timeline Card */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 tracking-tight">
                Outreach Activity Timeline
              </h3>
              <p className="text-xs text-slate-400">
                Daily outbound emails, replies, and backlinks won ({timeline.length} days plotted)
              </p>
            </div>

            <div className="flex items-center gap-1 bg-slate-50 border border-slate-200/80 p-0.5 rounded-lg self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setChartMode('area')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  chartMode === 'area'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <LineChart size={12} />
                <span>Area</span>
              </button>
              <button
                type="button"
                onClick={() => setChartMode('bars')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  chartMode === 'bars'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <BarChart3 size={12} />
                <span>Bars</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center flex-1">
            <div className="md:col-span-8">
              <OutreachVelocityChart timeline={timeline} mode={chartMode} />
            </div>

            <div className="md:col-span-4 md:border-l border-slate-100 md:pl-5 space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <Mail size={16} />
                </span>
                <div>
                  <p className="text-lg font-bold text-slate-900 leading-tight tabular-nums">
                    {kpis.emailsSent.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-slate-400">Emails Sent</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                  <Inbox size={16} />
                </span>
                <div>
                  <p className="text-lg font-bold text-slate-900 leading-tight tabular-nums">
                    {kpis.replies.toLocaleString()}
                    <span className="text-xs font-medium text-sky-600 ml-1.5">
                      ({kpis.replyRate}%)
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-400">Replies Logged</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Link2 size={16} />
                </span>
                <div>
                  <p className="text-lg font-bold text-slate-900 leading-tight tabular-nums">
                    {kpis.linksWon.toLocaleString()}
                    <span className="text-[11px] font-medium text-emerald-600 ml-1.5">
                      {kpis.winRate}% win
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-400">Won Backlinks</p>
                </div>
              </div>

              <Link
                to="/app/links"
                data-theme-preserve
                className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium rounded-xl transition-colors shadow-2xs"
              >
                <span>Inspect Won Links</span>
                <ArrowUpRight size={13} />
              </Link>
            </div>
          </div>
        </div>

        {/* Link Quality & Rel Breakdown Donut Card (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Link Quality Breakdown</h3>
                <p className="text-[11px] text-slate-400">Rel attributes &amp; acquisition spend</p>
              </div>
              <Link
                to="/app/links"
                className="text-xs text-indigo-600 font-medium hover:underline inline-flex items-center gap-0.5"
              >
                <span>All Links</span>
                <ArrowUpRight size={12} />
              </Link>
            </div>

            <div className="flex items-center justify-between gap-4 py-2">
              <div className="space-y-2 flex-1 min-w-0">
                {linkRelSegments.filter((s) => s.value > 0).length > 0 ? (
                  linkRelSegments
                    .filter((s) => s.value > 0)
                    .map((seg) => (
                      <div key={seg.label} className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 text-slate-600 truncate">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: seg.color }}
                          />
                          <span className="truncate">{seg.label}</span>
                        </span>
                        <span className="font-semibold text-slate-800 tabular-nums ml-2">
                          {seg.value}
                        </span>
                      </div>
                    ))
                ) : (
                  <p className="text-xs text-slate-400 italic">No won links recorded yet.</p>
                )}
              </div>

              <GoalDonutRing
                segments={linkRelSegments}
                centerValue={`${kpis.linksWon}`}
                centerLabel="Links Won"
                size={108}
                strokeWidth={11}
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                <span className="text-[10px] font-medium uppercase text-emerald-700">
                  Organic (Free)
                </span>
                <p className="text-base font-bold text-emerald-700 mt-0.5 tabular-nums">
                  {linkBreakdown.freeCount} links
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-purple-50/70 border border-purple-100">
                <span className="text-[10px] font-medium uppercase text-purple-700">
                  Paid Placements
                </span>
                <p className="text-base font-bold text-purple-700 mt-0.5 tabular-nums">
                  {linkBreakdown.paidCount} links
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>Average acquisition cost</span>
              <strong className="text-slate-900 font-semibold tabular-nums">
                ${linkBreakdown.avgCost.toFixed(2)}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Funnel + Pipeline Stage Inventory Row ──────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Outreach Funnel (5 Cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Outreach Funnel</h3>
                <p className="text-[11px] text-slate-400">Step-by-step conversion drop-off</p>
              </div>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                {kpis.overallConversion}% Conv.
              </span>
            </div>

            <div className="space-y-3.5">
              {funnel.map((step, idx) => {
                const colors = [
                  'bg-indigo-600',
                  'bg-blue-500',
                  'bg-violet-500',
                  'bg-amber-500',
                  'bg-emerald-500',
                ]
                const barColor = colors[idx % colors.length]

                return (
                  <div key={step.stage}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700 flex items-center gap-1.5">
                        <span className="text-[10px] text-slate-400 font-mono">0{idx + 1}</span>
                        <span>{step.label}</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {step.count}
                        </span>
                        <span className="text-[10px] font-medium text-slate-400 w-9 text-right tabular-nums">
                          {step.pct}%
                        </span>
                      </div>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-2 rounded-full transition-all duration-500 ${barColor}`}
                        style={{ width: step.count > 0 ? `${Math.max(4, step.pct)}%` : '0%' }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="pt-3.5 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Overall Conversion (Discovery → Won)</span>
            <strong className="text-emerald-600 font-semibold tabular-nums">
              {kpis.overallConversion}%
            </strong>
          </div>
        </div>

        {/* Pipeline Stage Distribution (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Pipeline Inventory</h3>
              <p className="text-[11px] text-slate-400">
                Prospect distribution across all pipeline stages
              </p>
            </div>
            <Link
              to="/app/pipeline"
              className="text-xs text-indigo-600 font-medium hover:underline inline-flex items-center gap-1"
            >
              <span>Open Board</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {stages.map((st, idx) => {
              const dotColors = [
                'bg-slate-400',
                'bg-blue-500',
                'bg-indigo-500',
                'bg-violet-500',
                'bg-amber-500',
                'bg-orange-500',
                'bg-teal-500',
                'bg-emerald-500',
                'bg-rose-500',
              ]
              return (
                <div
                  key={st.key}
                  className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/50 hover:border-indigo-200 transition-all"
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 truncate mb-1.5">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[idx % dotColors.length]}`} />
                    <span className="truncate">{st.label}</span>
                  </div>
                  <div className="text-lg font-bold text-slate-900 tabular-nums">{st.count}</div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* ─── Campaign Performance Ranking Table ──────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Campaign Performance Ranking</h3>
            <p className="text-[11px] text-slate-400">
              Response rates, won link goals, and acquisition spend
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search campaigns..."
              value={campaignSearch}
              onChange={(e) => setCampaignSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="p-8 space-y-3 animate-pulse">
            <div className="h-4 bg-slate-100 rounded w-1/3" />
            <div className="h-10 bg-slate-50 rounded" />
            <div className="h-10 bg-slate-50 rounded" />
          </div>
        ) : filteredCampaigns.length === 0 ? (
          <div className="text-center py-12 px-4">
            <Target size={28} className="text-slate-300 mx-auto mb-2" />
            <h4 className="text-sm font-semibold text-slate-800">No campaigns found</h4>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              Create an outreach campaign and log email replies or links to view performance metrics.
            </p>
            <Link
              to="/app/campaigns"
              data-theme-preserve
              className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-medium hover:bg-indigo-700 shadow-2xs"
            >
              <span>Go to Campaigns</span>
              <ChevronRight size={12} />
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 border-b border-slate-100 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Campaign &amp; Client</th>
                  <th className="py-3 px-4">Prospects</th>
                  <th className="py-3 px-4">Emails Sent</th>
                  <th className="py-3 px-4">Replies &amp; Rate</th>
                  <th className="py-3 px-4">Links Goal</th>
                  <th className="py-3 px-4">Spend vs Budget</th>
                  <th className="py-3 px-4 text-right">Cost / Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCampaigns.map((camp) => (
                  <tr key={camp._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 font-semibold text-xs flex items-center justify-center shrink-0">
                          {camp.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <Link
                            to={`/app/campaigns/${camp._id}`}
                            className="font-semibold text-slate-900 hover:text-indigo-600 transition-colors truncate block max-w-[200px]"
                          >
                            {camp.name}
                          </Link>
                          {camp.client ? (
                            <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                              <Briefcase size={10} />
                              <span>{camp.client.name}</span>
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">No client</span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-800 font-semibold tabular-nums">
                      {camp.prospects}
                    </td>

                    <td className="py-3.5 px-4 text-slate-700 font-medium tabular-nums">
                      {camp.emailsSent}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-slate-900 tabular-nums">
                          {camp.replies}
                        </span>
                        <span className="text-[10px] text-violet-700 bg-violet-50 font-semibold px-1.5 py-0.5 rounded border border-violet-100 tabular-nums">
                          {camp.replyRate}%
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 min-w-[140px]">
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 mb-1 tabular-nums">
                          <span>
                            {camp.linksWon} / {camp.goalLinks || 0}
                          </span>
                          <span className="text-[10px] text-emerald-600 font-semibold">
                            {camp.linksProgress}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-emerald-500 h-1.5 rounded-full"
                            style={{ width: `${camp.linksProgress}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 tabular-nums">
                      <div className="text-slate-800 font-semibold">
                        ${camp.spend.toLocaleString()}
                        <span className="text-slate-400 text-[10px] font-normal">
                          {' '}
                          / ${camp.budget ? camp.budget.toLocaleString() : '0'}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right tabular-nums">
                      <span className="font-semibold text-slate-900">
                        ${camp.costPerLink.toFixed(0)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
