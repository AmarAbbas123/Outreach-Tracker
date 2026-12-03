import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Globe,
  KanbanSquare,
  Mail,
  BellRing,
  Link2,
  Sparkles,
  ArrowRight,
  Folder,
  Building2,
  BarChart3,
  Check,
  X,
  type LucideIcon,
} from 'lucide-react'

type FeatureCategory = 'all' | 'prospecting' | 'ai' | 'crm' | 'analytics'

interface FeatureCard {
  icon: LucideIcon
  category: Exclude<FeatureCategory, 'all'>
  tag: string
  iconStyle: string
  title: string
  description: string
}

const coreFeatures: FeatureCard[] = [
  {
    icon: Globe,
    category: 'prospecting',
    tag: 'Discovery',
    iconStyle: 'bg-sky-50 border-sky-100 text-sky-600',
    title: 'Autonomous Lead Finder',
    description:
      'Scan target sites to extract verified editorial emails, contact pages, social links, and authority metrics.',
  },
  {
    icon: Folder,
    category: 'prospecting',
    tag: 'Organization',
    iconStyle: 'bg-indigo-50 border-indigo-100 text-indigo-600',
    title: 'Named Prospect Lists',
    description:
      'Upload custom CSV files and name each list (e.g. "Travel Sites"). Filter any list in one click with count badges.',
  },
  {
    icon: Sparkles,
    category: 'ai',
    tag: 'AI Studio',
    iconStyle: 'bg-violet-50 border-violet-100 text-violet-600',
    title: 'AI Data Cleaning Studio',
    description:
      'Standardize names, split columns, strip generic emails, and deduplicate CSVs using plain English.',
  },
  {
    icon: KanbanSquare,
    category: 'crm',
    tag: 'Pipeline',
    iconStyle: 'bg-indigo-50 border-indigo-100 text-indigo-600',
    title: 'Visual 9-Stage Pipeline',
    description:
      'Drag and drop prospects from discovery to Link Live, or switch to the sortable Table view anytime.',
  },
  {
    icon: Mail,
    category: 'crm',
    tag: 'Templates',
    iconStyle: 'bg-amber-50 border-amber-100 text-amber-600',
    title: 'Personalized Sequences',
    description:
      'Build reusable pitch templates with dynamic merge variables ({{name}}, {{domain}}) and live previews.',
  },
  {
    icon: BellRing,
    category: 'crm',
    tag: 'Tasks',
    iconStyle: 'bg-orange-50 border-orange-100 text-orange-600',
    title: 'Daily Focus Follow-ups',
    description:
      'Track due-today and overdue follow-up tasks directly on your dashboard with one-click completion and +3d snooze.',
  },
  {
    icon: Building2,
    category: 'crm',
    tag: 'Multi-Client',
    iconStyle: 'bg-slate-100 border-slate-200 text-slate-700',
    title: 'Isolated Client Scopes',
    description:
      'Switch global client context in the topbar to keep campaigns, prospects, budgets, and reports cleanly separated.',
  },
  {
    icon: Link2,
    category: 'analytics',
    tag: 'Monitoring',
    iconStyle: 'bg-emerald-50 border-emerald-100 text-emerald-600',
    title: 'Won Backlinks Inventory',
    description:
      'Automatically log won placements when prospects hit Link Live, tracking anchor text, rel tags, and cost.',
  },
  {
    icon: BarChart3,
    category: 'analytics',
    tag: 'Reporting',
    iconStyle: 'bg-purple-50 border-purple-100 text-purple-600',
    title: 'ROI & Conversion Funnel',
    description:
      'Measure reply rates, win rates, average Domain Rating, and cost-per-link across campaigns and clients.',
  },
]

const workflowSteps = [
  { step: '01', label: 'Discover Leads' },
  { step: '02', label: 'Clean with AI' },
  { step: '03', label: 'Pitch & Track' },
  { step: '04', label: 'Verify Links' },
]

const comparisonRows = [
  { capability: 'Named niche prospect lists (CSV upload & filter)', outreachTracker: true, spreadsheets: false },
  { capability: 'Natural-language AI column cleaning & deduplication', outreachTracker: true, spreadsheets: false },
  { capability: 'Autonomous editorial contact & page discovery', outreachTracker: true, spreadsheets: false },
  { capability: '9-stage drag-and-drop Kanban + Table pipeline', outreachTracker: true, spreadsheets: false },
  { capability: 'Automated due-today & overdue follow-up queue', outreachTracker: true, spreadsheets: false },
  { capability: 'Multi-client global scope & cost-per-link ROI', outreachTracker: true, spreadsheets: false },
]

export default function Features() {
  const [filter, setFilter] = useState<FeatureCategory>('all')

  const visibleFeatures =
    filter === 'all' ? coreFeatures : coreFeatures.filter((f) => f.category === filter)

  return (
    <div className="bg-white text-slate-800">
      {/* ─── Hero Section ────────────────────────────────────────────────────── */}
      <section className="relative pt-12 pb-10 sm:pt-20 sm:pb-14 text-center overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-55 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_15%,#000_50%,transparent_100%)]"
          style={{
            backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
          aria-hidden="true"
        />

        <div className="container mx-auto px-4 sm:px-6 max-w-4xl relative z-10">
          <span className="inline-block text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200/60 px-3.5 py-1 rounded-full mb-4">
            Product Capabilities
          </span>
          <h1 className="text-3xl sm:text-5xl font-semibold text-slate-900 tracking-tight leading-tight mb-4">
            Engineered for high-conversion outreach
          </h1>
          <p className="text-sm sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed mb-8">
            Replace messy spreadsheets with autonomous prospecting, instant AI list cleaning, and a unified pipeline built for link builders.
          </p>

          {/* Compact 4-step workflow strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-2xl mx-auto">
            {workflowSteps.map((w) => (
              <div
                key={w.step}
                className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-50/90 border border-slate-200/80 text-xs font-medium text-slate-700"
              >
                <span className="font-mono text-[10px] text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded">
                  {w.step}
                </span>
                <span className="truncate">{w.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Filterable 9-Card Bento Grid ────────────────────────────────────── */}
      <section className="pb-16 sm:pb-20 pt-2">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl space-y-6">
          {/* Category Filter Bar */}
          <div className="flex items-center justify-start sm:justify-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {[
              { id: 'all', label: 'All Capabilities (9)' },
              { id: 'prospecting', label: 'Prospecting & Lists' },
              { id: 'ai', label: 'AI Studio' },
              { id: 'crm', label: 'Pipeline & CRM' },
              { id: 'analytics', label: 'Links & ROI' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id as FeatureCategory)}
                className={`shrink-0 px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                  filter === tab.id
                    ? 'bg-slate-900 text-white border-slate-900 shadow-2xs'
                    : 'bg-white text-slate-600 border-slate-200/80 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {visibleFeatures.map(({ icon: Icon, tag, iconStyle, title, description }) => (
              <div
                key={title}
                className="p-6 rounded-2xl border border-slate-200/80 bg-white hover:border-indigo-200 hover:shadow-sm transition-all space-y-3.5 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${iconStyle}`}>
                      <Icon size={18} />
                    </div>
                    <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full border border-slate-200/70">
                      {tag}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{title}</h3>
                  <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Comparison Table: OutreachTracker vs Spreadsheets ───────────────── */}
      <section className="py-16 bg-slate-50/70 border-y border-slate-200/70">
        <div className="container mx-auto px-4 sm:px-6 max-w-4xl space-y-8">
          <div className="text-center max-w-xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight mb-2">
              Why teams upgrade from spreadsheets
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              See how a dedicated link acquisition CRM compares to manual CSV tracking.
            </p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200/90 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-[13px]">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/80">
                    <th className="py-3.5 px-4 sm:px-6 font-semibold text-slate-700">Capability</th>
                    <th className="py-3.5 px-4 text-center font-semibold text-indigo-700 w-36">
                      OutreachTracker
                    </th>
                    <th className="py-3.5 px-4 text-center font-medium text-slate-500 w-36">
                      Spreadsheets
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {comparisonRows.map((row) => (
                    <tr key={row.capability} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4 sm:px-6 text-slate-700 font-medium">{row.capability}</td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200/70">
                          <Check size={13} />
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-slate-100 text-slate-400">
                          <X size={13} />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Framed Light CTA ────────────────────────────────────────────────── */}
      <section className="py-16 px-4 sm:px-6">
        <div className="container mx-auto max-w-5xl">
          <div className="rounded-3xl border border-indigo-200/70 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/60 px-6 py-12 sm:px-12 sm:py-14 text-center space-y-4">
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
              Start closing more backlink opportunities
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
              Launch your workspace free for 14 days. No credit card required.
            </p>
            <div className="pt-2">
              <Link
                to="/signup"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-indigo-600 text-white px-7 py-3 rounded-xl font-medium text-sm shadow-xs transition-colors"
              >
                <span>Get Started Free</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
