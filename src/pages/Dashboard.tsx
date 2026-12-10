import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Mail,
  Link2,
  Users,
  Target,
  TrendingUp,
  CheckSquare,
  ArrowRight,
  Sparkles,
  Award,
  ChevronRight,
  Plus,
  Briefcase,
  Check,
  CheckCircle2,
  Inbox,
  BarChart3,
  LineChart,
} from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useClient } from '../context/ClientContext'
import {
  MiniSparkBars,
  MiniSparkLine,
  GoalDonutRing,
  OutreachVelocityChart,
  type TimelinePoint,
} from '../components/dashboard/DashboardCharts'

interface DashboardTask {
  _id: string
  title: string
  dueAt: string
  isDone: boolean
  type?: string
  prospect?: {
    _id?: string
    domain?: string
    contactName?: string
    contactEmail?: string
  } | null
}

interface DashboardCampaign {
  _id: string
  name: string
  status: string
  type?: string
  linksWon?: number
  goalLinks?: number
  linksProgress?: number
  client?: {
    _id: string
    name: string
    domain?: string
  } | null
}

interface RecentReplyItem {
  _id: string
  subject: string
  body: string
  loggedAt: string
  prospect?: {
    _id: string
    domain: string
    contactName?: string
    campaign?: { _id: string; name: string } | null
  } | null
}

type DashboardRange = '7d' | '30d' | 'month' | 'all'

export default function Dashboard() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const { selectedClientId } = useClient()

  const [range, setRange] = useState<DashboardRange>('all')
  const [chartMode, setChartMode] = useState<'area' | 'bars'>('area')
  const [taskTab, setTaskTab] = useState<'today' | 'overdue'>('today')
  const [quickTaskTitle, setQuickTaskTitle] = useState('')
  const [quickTaskError, setQuickTaskError] = useState<string | null>(null)
  const [completingTaskId, setCompletingTaskId] = useState<string | null>(null)
  const [snoozingTaskId, setSnoozingTaskId] = useState<string | null>(null)

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there'

  // Fetch live metrics from reports endpoint
  const { data: reportData, isLoading: isReportLoading } = useQuery({
    queryKey: ['dashboard-metrics', selectedClientId, range],
    queryFn: async () => {
      const url = selectedClientId
        ? `/reports?range=${range}&client=${selectedClientId}`
        : `/reports?range=${range}`
      const res = await api.get(url)
      return res.data?.data
    },
  })

  // Fetch task counts
  const { data: taskCountsData } = useQuery({
    queryKey: ['task-counts'],
    queryFn: async () => {
      const res = await api.get('/tasks/counts')
      return res.data?.data
    },
    refetchInterval: 15000,
  })

  // Fetch today's focus tasks
  const { data: todayTasksData, isLoading: isTodayTasksLoading } = useQuery<DashboardTask[]>({
    queryKey: ['dashboard-tasks-today'],
    queryFn: async () => {
      const res = await api.get('/tasks?filter=today&limit=4')
      return res.data?.data?.tasks || []
    },
    refetchInterval: 15000,
  })

  // Fetch overdue tasks
  const { data: overdueTasksData, isLoading: isOverdueTasksLoading } = useQuery<DashboardTask[]>({
    queryKey: ['dashboard-tasks-overdue'],
    queryFn: async () => {
      const res = await api.get('/tasks?filter=overdue&limit=4')
      return res.data?.data?.tasks || []
    },
    refetchInterval: 15000,
  })

  // Complete Task Mutation
  const completeMutation = useMutation({
    mutationFn: async (id: string) => {
      setCompletingTaskId(id)
      const res = await api.patch(`/tasks/${id}/complete`)
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-counts'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-tasks-today'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-tasks-overdue'] })
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-metrics'] })
      setCompletingTaskId(null)
    },
    onError: () => {
      setCompletingTaskId(null)
    },
  })

  // Snooze Task Mutation (+3 days)
  const snoozeMutation = useMutation({
    mutationFn: async (id: string) => {
      setSnoozingTaskId(id)
      const res = await api.patch(`/tasks/${id}/snooze`, { days: 3 })
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['task-counts'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-tasks-today'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-tasks-overdue'] })
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      setSnoozingTaskId(null)
    },
    onError: () => {
      setSnoozingTaskId(null)
    },
  })

  // Quick Create Task Mutation
  const createQuickTaskMutation = useMutation({
    mutationFn: async (title: string) => {
      const res = await api.post('/tasks', {
        title: title.trim(),
        dueAt: new Date().toISOString(),
        type: 'manual',
      })
      return res.data
    },
    onSuccess: () => {
      setQuickTaskTitle('')
      setQuickTaskError(null)
      queryClient.invalidateQueries({ queryKey: ['task-counts'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-tasks-today'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-tasks-overdue'] })
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
    },
    onError: (err: any) => {
      setQuickTaskError(err.response?.data?.message || 'Failed to create task')
    },
  })

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!quickTaskTitle.trim()) return
    createQuickTaskMutation.mutate(quickTaskTitle)
  }

  // Fetch recent campaigns
  const { data: campaignsData, isLoading: isCampaignsLoading } = useQuery({
    queryKey: ['recent-campaigns', selectedClientId],
    queryFn: async () => {
      const url = selectedClientId
        ? `/campaigns?client=${selectedClientId}&limit=5`
        : '/campaigns?limit=5'
      const res = await api.get(url)
      return res.data?.data
    },
  })

  const kpis = reportData?.kpis || {
    totalProspects: 0,
    emailsSent: 0,
    replies: 0,
    replyRate: 0,
    linksWon: 0,
    winRate: 0,
    totalSpend: 0,
    costPerLink: 0,
    overallConversion: 0,
    avgDr: 0,
  }

  const funnel: Array<{ stage: string; label: string; count: number; pct: number }> =
    reportData?.funnel || [
      { stage: 'prospects', label: 'Prospects Discovered', count: 0, pct: 100 },
      { stage: 'contacted', label: 'Pitches Sent', count: 0, pct: 0 },
      { stage: 'replied', label: 'Replies Received', count: 0, pct: 0 },
      { stage: 'negotiating', label: 'In Negotiation', count: 0, pct: 0 },
      { stage: 'link_live', label: 'Links Won', count: 0, pct: 0 },
    ]

  const timeline: TimelinePoint[] = reportData?.activityTimeline || []
  const sentSeries = timeline.map((p) => p.sent)
  const replySeries = timeline.map((p) => p.replies)
  const wonSeries = timeline.map((p) => p.won)

  const taskCounts = taskCountsData || { today: 0, overdue: 0, upcoming: 0, urgentTotal: 0 }
  const recentCampaigns: DashboardCampaign[] = campaignsData?.campaigns || []
  const totalCampaignsCount = campaignsData?.pagination?.total ?? recentCampaigns.length
  const repliesList: RecentReplyItem[] = reportData?.recentReplies || []

  // Aggregate campaign goal progress for the Goal Donut card
  const totalGoalLinks = recentCampaigns.reduce((sum, c) => sum + (c.goalLinks || 0), 0)
  const campaignGoalWon = recentCampaigns.reduce((sum, c) => sum + (c.linksWon || 0), 0)
  const goalCompletionPct =
    totalGoalLinks > 0
      ? Math.min(100, Math.round((campaignGoalWon / totalGoalLinks) * 100))
      : kpis.winRate ?? 0

  const remainingToGoal = Math.max(0, totalGoalLinks - campaignGoalWon)

  const donutSegments =
    totalGoalLinks > 0
      ? [
          { label: 'Links Won', value: Math.max(0, campaignGoalWon), color: '#10b981' },
          { label: 'Remaining Goal', value: remainingToGoal, color: '#6366f1' },
        ]
      : [
          { label: 'Won', value: Math.max(0, kpis.linksWon || 0), color: '#10b981' },
          { label: 'Replied', value: Math.max(0, (kpis.replies || 0) - (kpis.linksWon || 0)), color: '#0ea5e9' },
          {
            label: 'Pitched',
            value: Math.max(0, (kpis.emailsSent || 0) - (kpis.replies || 0)),
            color: '#6366f1',
          },
        ]

  const isCurrentTasksLoading = taskTab === 'today' ? isTodayTasksLoading : isOverdueTasksLoading
  const currentTasks = taskTab === 'today' ? (todayTasksData || []) : (overdueTasksData || [])

  const getCampaignStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
      case 'paused':
        return 'bg-amber-50 text-amber-700 border-amber-200/80'
      case 'completed':
        return 'bg-blue-50 text-blue-700 border-blue-200/80'
      default:
        return 'bg-indigo-50 text-indigo-700 border-indigo-100'
    }
  }

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* ─── Compact Executive Welcome & Toolbar ──────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-indigo-500/20">
            <Sparkles size={20} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-semibold text-slate-900 tracking-tight truncate">
                Welcome back, {firstName}
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Live Workspace
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {totalCampaignsCount} active campaign{totalCampaignsCount === 1 ? '' : 's'} ·{' '}
              {kpis.totalSpend > 0
                ? `$${kpis.totalSpend.toLocaleString()} spend ($${kpis.costPerLink ?? 0}/link)`
                : 'Organic placements'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Period Switcher */}
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200/80 p-1 rounded-xl">
            {(
              [
                { key: '7d', label: '7D' },
                { key: '30d', label: '30D' },
                { key: 'month', label: 'Month' },
                { key: 'all', label: 'All' },
              ] as const
            ).map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setRange(r.key)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  range === r.key
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <Link
            to="/app/prospects"
            data-theme-preserve
            className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium px-3.5 py-2 rounded-xl shadow-xs transition-colors"
          >
            <Plus size={14} />
            <span>Find Prospects</span>
          </Link>

          <Link
            to="/app/reports"
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium px-3.5 py-2 rounded-xl border border-slate-200/90 transition-colors"
          >
            <span>ROI Reports</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>

      {/* ─── Executive 6-Card KPI Grid with Mini Sparklines ───────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        {/* 1. Emails Sent */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs hover:border-indigo-200/80 transition-all flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500">Emails Sent</span>
            <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <Mail size={14} />
            </span>
          </div>
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              {isReportLoading ? (
                <div className="h-7 w-14 bg-slate-100 animate-pulse rounded-md" />
              ) : (
                <p className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
                  {(kpis.emailsSent ?? 0).toLocaleString()}
                </p>
              )}
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">Total pitches sent</p>
            </div>
            <MiniSparkBars values={sentSeries} barClass="bg-indigo-500" />
          </div>
        </div>

        {/* 2. Links Won */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs hover:border-emerald-200/80 transition-all flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500">Links Won</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <Award size={14} />
            </span>
          </div>
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              {isReportLoading ? (
                <div className="h-7 w-14 bg-slate-100 animate-pulse rounded-md" />
              ) : (
                <p className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
                  {(kpis.linksWon ?? 0).toLocaleString()}
                </p>
              )}
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                {kpis.winRate ?? 0}% win rate
              </p>
            </div>
            <MiniSparkLine values={wonSeries} stroke="#10b981" id="won" />
          </div>
        </div>

        {/* 3. Active Prospects */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs hover:border-blue-200/80 transition-all flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500">Active Prospects</span>
            <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
              <Users size={14} />
            </span>
          </div>
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              {isReportLoading ? (
                <div className="h-7 w-14 bg-slate-100 animate-pulse rounded-md" />
              ) : (
                <p className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
                  {(kpis.totalProspects ?? 0).toLocaleString()}
                </p>
              )}
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">In pipeline</p>
            </div>
            <MiniSparkBars
              values={sentSeries.map((s, i) => s + (replySeries[i] || 0))}
              barClass="bg-sky-500"
              trackClass="bg-sky-100/70 dark:bg-sky-500/15"
            />
          </div>
        </div>

        {/* 4. Active Campaigns */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs hover:border-purple-200/80 transition-all flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500">Campaigns</span>
            <span className="p-1.5 rounded-lg bg-purple-50 text-purple-600">
              <Target size={14} />
            </span>
          </div>
          <div>
            {isCampaignsLoading ? (
              <div className="h-7 w-12 bg-slate-100 animate-pulse rounded-md" />
            ) : (
              <p className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
                {totalCampaignsCount}
              </p>
            )}
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
              <span>Goal completion</span>
              <span className="font-semibold text-purple-600">{goalCompletionPct}%</span>
            </div>
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
              <div
                className="h-full bg-purple-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, goalCompletionPct)}%` }}
              />
            </div>
          </div>
        </div>

        {/* 5. Live Reply Rate */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs hover:border-violet-200/80 transition-all flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500">Reply Rate</span>
            <span className="p-1.5 rounded-lg bg-violet-50 text-violet-600">
              <TrendingUp size={14} />
            </span>
          </div>
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              {isReportLoading ? (
                <div className="h-7 w-14 bg-slate-100 animate-pulse rounded-md" />
              ) : (
                <p className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
                  {kpis.replyRate ?? 0}%
                </p>
              )}
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                {kpis.replies ?? 0} replies logged
              </p>
            </div>
            <MiniSparkLine values={replySeries} stroke="#8b5cf6" id="reply" />
          </div>
        </div>

        {/* 6. Tasks Due Today */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs hover:border-amber-200/80 transition-all flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500">Tasks Due</span>
            <span
              className={`p-1.5 rounded-lg ${
                taskCounts.overdue > 0
                  ? 'bg-rose-50 text-rose-600'
                  : taskCounts.today > 0
                  ? 'bg-amber-50 text-amber-600'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              <CheckSquare size={14} />
            </span>
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums">
                {taskCounts.today}
              </p>
              {taskCounts.overdue > 0 && (
                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                  {taskCounts.overdue} overdue
                </span>
              )}
            </div>
            <Link
              to="/app/tasks"
              className="text-[11px] text-indigo-600 hover:underline mt-0.5 inline-flex items-center gap-0.5 font-medium"
            >
              <span>Open follow-up queue</span>
              <ChevronRight size={11} />
            </Link>
          </div>
        </div>
      </div>

      {/* ─── Hero Analytics Row: Outreach Velocity (8 cols) + Goal & Tasks (4 cols) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Main Outreach Velocity Chart Card (Modernize Revenue Updates style) */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 tracking-tight">
                Outreach Velocity & Responses
              </h3>
              <p className="text-xs text-slate-400">
                Daily outbound pitches, prospect replies, and won backlinks
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              {/* Area vs Bars Toggle */}
              <div className="flex items-center gap-1 bg-slate-50 border border-slate-200/80 p-0.5 rounded-lg">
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
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center flex-1">
            <div className="md:col-span-8">
              <OutreachVelocityChart timeline={timeline} mode={chartMode} />
            </div>

            {/* Right Executive Metric Stack inside Chart Card */}
            <div className="md:col-span-4 md:border-l border-slate-100 md:pl-5 space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <Mail size={16} />
                </span>
                <div>
                  <p className="text-lg font-bold text-slate-900 leading-tight tabular-nums">
                    {(kpis.emailsSent ?? 0).toLocaleString()}
                  </p>
                  <p className="text-[11px] text-slate-400">Outbound Emails</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                  <Inbox size={16} />
                </span>
                <div>
                  <p className="text-lg font-bold text-slate-900 leading-tight tabular-nums">
                    {(kpis.replies ?? 0).toLocaleString()}
                    <span className="text-xs font-medium text-sky-600 ml-1.5">
                      ({kpis.replyRate ?? 0}%)
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-400">Prospect Replies</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Link2 size={16} />
                </span>
                <div>
                  <p className="text-lg font-bold text-slate-900 leading-tight tabular-nums">
                    {(kpis.linksWon ?? 0).toLocaleString()}
                    {kpis.avgDr > 0 && (
                      <span className="text-[11px] font-medium text-emerald-600 ml-1.5">
                        Avg DR {kpis.avgDr}
                      </span>
                    )}
                  </p>
                  <p className="text-[11px] text-slate-400">Won Placements</p>
                </div>
              </div>

              <Link
                to="/app/reports"
                data-theme-preserve
                className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium rounded-xl transition-colors shadow-2xs"
              >
                <span>View Full ROI Report</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>

        {/* Right Stack: Goal & Win Donut Card (Top) + Daily Focus Tasks (Bottom) */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          {/* Donut Breakdown Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Link Acquisition Target</h3>
                <p className="text-[11px] text-slate-400">
                  {totalGoalLinks > 0
                    ? `${campaignGoalWon} of ${totalGoalLinks} goal links won`
                    : 'Pipeline pitch-to-win distribution'}
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                {kpis.overallConversion ?? 0}% conv.
              </span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="space-y-2.5 flex-1 min-w-0">
                <div>
                  <p className="text-2xl font-bold text-slate-900 tabular-nums leading-none">
                    {(kpis.linksWon ?? 0).toLocaleString()}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">Verified backlinks won</p>
                </div>

                <div className="space-y-1.5 pt-1">
                  {donutSegments.map((seg) => (
                    <div key={seg.label} className="flex items-center justify-between text-[11px]">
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
                  ))}
                </div>
              </div>

              <GoalDonutRing
                segments={donutSegments}
                centerValue={`${goalCompletionPct}%`}
                centerLabel={totalGoalLinks > 0 ? 'Of Goal' : 'Win Rate'}
                size={108}
                strokeWidth={11}
              />
            </div>
          </div>

          {/* Interactive Daily Focus Tasks */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <CheckSquare size={15} className="text-indigo-600" />
                  <h3 className="text-sm font-semibold text-slate-900">Daily Focus Tasks</h3>
                </div>
                <Link
                  to="/app/tasks"
                  className="text-[11px] text-indigo-600 font-medium hover:underline inline-flex items-center gap-0.5"
                >
                  <span>All ({taskCounts.urgentTotal})</span>
                  <ChevronRight size={12} />
                </Link>
              </div>

              {/* Task Tab Switcher */}
              <div className="flex items-center gap-1.5 p-1 bg-slate-50 border border-slate-200/70 rounded-xl mb-3">
                <button
                  type="button"
                  onClick={() => setTaskTab('today')}
                  className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    taskTab === 'today'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span>Due Today</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600 font-mono">
                    {taskCounts.today}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setTaskTab('overdue')}
                  className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    taskTab === 'overdue'
                      ? 'bg-white text-rose-700 shadow-2xs'
                      : 'text-slate-500 hover:text-rose-600'
                  }`}
                >
                  <span>Overdue</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                      taskCounts.overdue > 0
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {taskCounts.overdue}
                  </span>
                </button>
              </div>

              {/* Quick Add Form */}
              <form onSubmit={handleQuickAdd} className="flex flex-col gap-1.5 mb-2.5">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    placeholder="+ Quick follow-up task..."
                    value={quickTaskTitle}
                    onChange={(e) => {
                      setQuickTaskTitle(e.target.value)
                      if (quickTaskError) setQuickTaskError(null)
                    }}
                    className="flex-1 px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:ring-1 focus:ring-indigo-500 focus:outline-none bg-white"
                  />
                  <button
                    type="submit"
                    disabled={!quickTaskTitle.trim() || createQuickTaskMutation.isPending}
                    data-theme-preserve
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-medium disabled:opacity-50 transition-colors shrink-0 cursor-pointer"
                  >
                    {createQuickTaskMutation.isPending ? '...' : 'Add'}
                  </button>
                </div>
                {quickTaskError && (
                  <p className="text-[11px] text-rose-600 px-1 font-medium">{quickTaskError}</p>
                )}
              </form>

              {/* Task Queue */}
              <div className="space-y-1.5 min-h-[96px]">
                {isCurrentTasksLoading ? (
                  <div className="space-y-1.5">
                    <div className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/50 animate-pulse h-10" />
                    <div className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/50 animate-pulse h-10" />
                  </div>
                ) : currentTasks.length === 0 ? (
                  <div className="text-center py-5 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                    <CheckCircle2 size={18} className="text-emerald-500 mx-auto mb-1" />
                    <p className="text-xs font-medium text-slate-700">
                      {taskTab === 'today' ? 'No tasks due today' : 'No overdue tasks'}
                    </p>
                  </div>
                ) : (
                  currentTasks.slice(0, 3).map((t) => (
                    <div
                      key={t._id}
                      className="p-2 rounded-xl border border-slate-200/80 bg-white hover:border-indigo-200 transition-all flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={() => completeMutation.mutate(t._id)}
                          disabled={completingTaskId === t._id}
                          className="w-4 h-4 rounded-md border border-slate-300 hover:border-indigo-600 flex items-center justify-center transition-colors group/check shrink-0 cursor-pointer"
                          title="Mark complete"
                        >
                          {completingTaskId === t._id ? (
                            <span className="w-2 h-2 rounded-full bg-indigo-600 animate-ping" />
                          ) : (
                            <Check
                              size={10}
                              className="opacity-0 group-hover/check:opacity-100 text-indigo-600 transition-opacity"
                            />
                          )}
                        </button>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-800 truncate">{t.title}</p>
                          {t.prospect?.domain && (
                            <p className="text-[10px] text-slate-400 font-mono truncate">
                              {t.prospect.domain}
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={snoozingTaskId === t._id}
                        onClick={() => snoozeMutation.mutate(t._id)}
                        className="px-1.5 py-0.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-md text-[10px] font-mono shrink-0 cursor-pointer"
                        title="Snooze 3 days"
                      >
                        {snoozingTaskId === t._id ? '...' : '+3d'}
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Bottom Bento Row: Funnel (4 cols) + Active Campaigns (4 cols) + Replies (4 cols) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Outreach Conversion Funnel */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Conversion Funnel</h3>
                <p className="text-[11px] text-slate-400">Discovery to live backlink</p>
              </div>
              <Link
                to="/app/pipeline"
                className="text-xs text-indigo-600 font-medium hover:underline inline-flex items-center gap-0.5"
              >
                <span>Pipeline</span>
                <ChevronRight size={13} />
              </Link>
            </div>

            <div className="space-y-3.5">
              {funnel.map((s, idx) => {
                const colors = [
                  'bg-indigo-600',
                  'bg-blue-500',
                  'bg-violet-500',
                  'bg-amber-500',
                  'bg-emerald-500',
                ]
                const barColor = colors[idx % colors.length]

                return (
                  <div key={s.stage}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="flex items-center gap-1.5 font-medium text-slate-700 truncate">
                        <span className="text-[10px] text-slate-400 font-mono">0{idx + 1}</span>
                        <span className="truncate">{s.label}</span>
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-semibold text-slate-800 tabular-nums">
                          {s.count.toLocaleString()}
                        </span>
                        <span className="text-[10px] text-slate-400 w-9 text-right tabular-nums">
                          {s.pct}%
                        </span>
                      </div>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${barColor} rounded-full transition-all duration-500`}
                        style={{ width: s.count > 0 ? `${Math.max(4, s.pct)}%` : '0%' }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="pt-3.5 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Overall Conversion Rate</span>
            <strong className="text-emerald-600 font-semibold tabular-nums">
              {kpis.overallConversion}%
            </strong>
          </div>
        </div>

        {/* Active Campaigns (Uko "Active Projects" style) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Active Campaigns</h3>
                <p className="text-[11px] text-slate-400">Progress toward link targets</p>
              </div>
              <Link
                to="/app/campaigns"
                className="text-xs text-indigo-600 font-medium hover:underline inline-flex items-center gap-0.5"
              >
                <span>View All</span>
                <ChevronRight size={13} />
              </Link>
            </div>

            {isCampaignsLoading ? (
              <div className="space-y-2.5">
                <div className="h-14 rounded-xl bg-slate-50 animate-pulse" />
                <div className="h-14 rounded-xl bg-slate-50 animate-pulse" />
              </div>
            ) : recentCampaigns.length === 0 ? (
              <div className="text-center py-8 border border-dashed border-slate-200 rounded-xl bg-slate-50/40">
                <Target size={22} className="text-slate-300 mx-auto mb-1.5" />
                <p className="text-xs font-medium text-slate-700">No campaigns yet</p>
                <Link
                  to="/app/campaigns"
                  data-theme-preserve
                  className="inline-flex items-center gap-1 mt-2.5 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-medium hover:bg-indigo-700"
                >
                  <Plus size={12} />
                  Create Campaign
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {recentCampaigns.slice(0, 4).map((camp) => {
                  const pct = Math.min(
                    100,
                    camp.linksProgress ??
                      Math.round(((camp.linksWon || 0) / (camp.goalLinks || 1)) * 100)
                  )
                  return (
                    <Link
                      key={camp._id}
                      to={`/app/campaigns/${camp._id}`}
                      className="block p-3 rounded-xl border border-slate-200/80 hover:border-indigo-300 transition-all group"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 font-semibold text-xs flex items-center justify-center shrink-0">
                            {camp.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-800 group-hover:text-indigo-600 truncate">
                              {camp.name}
                            </p>
                            <p className="text-[10px] text-slate-400 truncate">
                              {camp.client?.name || 'Workspace Campaign'}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-medium px-1.5 py-0.5 rounded uppercase border shrink-0 ${getCampaignStatusBadge(
                            camp.status
                          )}`}
                        >
                          {camp.status}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-medium text-slate-500 tabular-nums shrink-0">
                          {camp.linksWon || 0}/{camp.goalLinks || 0}
                        </span>
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Recent Replies & Quick Workspace Jumps */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Inbox size={15} className="text-emerald-600" />
                <h3 className="text-sm font-semibold text-slate-900">Recent Replies</h3>
              </div>
              <Link
                to="/app/pipeline"
                className="text-xs text-indigo-600 font-medium hover:underline inline-flex items-center gap-0.5"
              >
                <span>Open Board</span>
                <ChevronRight size={13} />
              </Link>
            </div>

            {repliesList.length === 0 ? (
              <div className="py-7 px-3 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/40">
                <Inbox size={20} className="text-slate-300 mx-auto mb-1.5" />
                <p className="text-xs font-medium text-slate-700">No inbound replies yet</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Responses logged on prospects appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {repliesList.slice(0, 3).map((rep) => (
                  <Link
                    key={rep._id}
                    to={rep.prospect?._id ? `/app/prospects/${rep.prospect._id}` : '/app/prospects'}
                    className="block p-3 rounded-xl border border-slate-200/80 hover:border-indigo-300 transition-all"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {rep.prospect?.domain || 'Prospect Reply'}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">
                        {new Date(rep.loggedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                      {rep.body}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Compact 2x2 Quick Shortcuts */}
          <div className="pt-3 border-t border-slate-100">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Quick Access
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: 'Prospects', to: '/app/prospects', icon: Users },
                { label: 'Pipeline', to: '/app/pipeline', icon: Briefcase },
                { label: 'Templates', to: '/app/templates', icon: Mail },
                { label: 'Won Links', to: '/app/links', icon: Link2 },
              ].map(({ label, to, icon: Icon }) => (
                <Link
                  key={label}
                  to={to}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-xl border border-slate-200/70 hover:border-indigo-300 hover:bg-indigo-50/40 text-xs font-medium text-slate-700 transition-colors"
                >
                  <Icon size={13} className="text-indigo-600 shrink-0" />
                  <span className="truncate">{label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
