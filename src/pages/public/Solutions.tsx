import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Building2,
  Rocket,
  Megaphone,
  Target,
  CheckCircle2,
  ArrowRight,
  Layers,
  TrendingUp,
  FolderKanban,
  ShieldCheck,
} from 'lucide-react'

type RoleId = 'agencies' | 'growth' | 'specialists' | 'pr'

interface RoleSolution {
  id: RoleId
  label: string
  icon: typeof Building2
  headline: string
  summary: string
  metrics: { value: string; label: string }[]
  before: string[]
  after: string[]
}

const roleSolutions: RoleSolution[] = [
  {
    id: 'agencies',
    label: 'SEO Agencies',
    icon: Building2,
    headline: 'Run 20+ client link campaigns without cross-client data leaks',
    summary:
      'Switch global client scope in one click from the topbar. Keep client prospects, backlink budgets, won links, and ROI reports neatly isolated inside one workspace.',
    metrics: [
      { value: '4.2x', label: 'Faster client reporting' },
      { value: '100%', label: 'Client scope isolation' },
      { value: '-65%', label: 'Manual CSV cleanup time' },
    ],
    before: [
      'Separate Google Sheets per client that break every month',
      'Hours wasted exporting link statuses for client calls',
      'Duplicate pitches sent to the same publisher across teams',
    ],
    after: [
      'Instant global client switcher across Dashboard, Pipeline, and Reports',
      'One-click CSV/PDF-ready ROI metrics with cost-per-link & DR averages',
      'Shared named prospect lists (e.g., Travel, SaaS, Finance) ready anytime',
    ],
  },
  {
    id: 'growth',
    label: 'SaaS Growth Teams',
    icon: Rocket,
    headline: 'Scale authoritative backlinks for competitive product keywords',
    summary:
      'Combine targeted prospect discovery with reusable sequence templates and daily follow-up queues so high-intent editorial links convert predictably.',
    metrics: [
      { value: '3.8x', label: 'Reply rate improvement' },
      { value: '99.4%', label: 'Verified contact emails' },
      { value: '24/7', label: 'Live link verification' },
    ],
    before: [
      'Manual hunting through author bios and contact pages',
      'Cold replies forgotten in crowded personal inboxes',
      'No visibility into which anchor text or landing page converts best',
    ],
    after: [
      'Autonomous Lead Finder crawls editorial pages & extracts contacts',
      'Daily Focus Tasks surface due-today & overdue follow-ups automatically',
      'Full funnel conversion analytics from discovery to live placement',
    ],
  },
  {
    id: 'specialists',
    label: 'Link Builders',
    icon: Target,
    headline: 'Move seamlessly from messy site lists to closed placements',
    summary:
      'Upload niche spreadsheets (like Travel Sites or Health Blogs), name your list, clean formatting with AI prompts, and drag deals across a 9-stage Kanban board.',
    metrics: [
      { value: '10x', label: 'Faster CSV preparation' },
      { value: '9', label: 'Visual Kanban stages' },
      { value: '1-Click', label: 'List & status filtering' },
    ],
    before: [
      'Searching through thousands of unsorted rows domain by domain',
      'Messy capitalization, duplicate URLs, and generic info@ addresses',
      'Losing track of negotiated prices and live publication dates',
    ],
    after: [
      'Custom Named Lists with instant pill filters & count badges',
      'Natural-language AI Cleaner formats, deduplicates & enriches lists',
      'Automatic Won Backlinks logging when prospects hit Link Live',
    ],
  },
  {
    id: 'pr',
    label: 'Digital PR & Content',
    icon: Megaphone,
    headline: 'Turn data studies and guest features into lasting editorial links',
    summary:
      'Organize journalist outreach lists by beat, tailor dynamic pitch templates with merge tags, and verify live attribution links automatically.',
    metrics: [
      { value: '50+', label: 'Templates & merge variables' },
      { value: 'Zero', label: 'Lost negotiation threads' },
      { value: 'Real-time', label: 'Anchor & rel tracking' },
    ],
    before: [
      'Bounced pitches to outdated editor emails',
      'Copy-pasting {{domain}} and {{name}} manually into every pitch',
      'No record if a publisher quietly changed rel="dofollow" later',
    ],
    after: [
      'Polite multi-page scraping finds current editors & social profiles',
      'Live template preview renders exact personalization before sending',
      'Won Backlinks inventory tracks source URL, anchor, cost & rel tags',
    ],
  },
]

const workflows = [
  {
    icon: FolderKanban,
    title: 'Guest Post & Editorial Outreach',
    description:
      'Build curated niche prospect lists, pitch relevant topic ideas with dynamic templates, and manage draft reviews through Agreed and Link Live stages.',
  },
  {
    icon: Layers,
    title: 'Broken Link & Resource Campaigns',
    description:
      'Organize high-DR resource pages by campaign, assign custom target URLs, and prioritize high-authority domains with built-in DR sorting.',
  },
  {
    icon: TrendingUp,
    title: 'Skyscraper & Digital PR Distribution',
    description:
      'Clean massive media lists in seconds with AI prompts, filter out generic inboxes, and measure exact cost-per-link and reply conversion rates.',
  },
  {
    icon: ShieldCheck,
    title: 'Multi-Client Agency Retainers',
    description:
      'Keep budgets, link goals, and target URLs cleanly separated per client while giving leadership an executive overview across the entire agency.',
  },
]

export default function Solutions() {
  const [activeRole, setActiveRole] = useState<RoleId>('agencies')
  const current = roleSolutions.find((r) => r.id === activeRole) || roleSolutions[0]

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
            Solutions by Team & Workflow
          </span>
          <h1 className="text-3xl sm:text-5xl font-semibold text-slate-900 tracking-tight leading-tight mb-4">
            Built for every team earning high-authority links
          </h1>
          <p className="text-sm sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Whether you manage 30 agency retainers or run focused in-house campaigns, OutreachTracker adapts to how you prospect, pitch, and report.
          </p>
        </div>
      </section>

      {/* ─── Interactive Role Switcher Showcase ──────────────────────────────── */}
      <section className="pb-16 sm:pb-20">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl space-y-6">
          {/* Role Tabs */}
          <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {roleSolutions.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveRole(id)}
                className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-[13px] font-medium border transition-all cursor-pointer ${
                  activeRole === id
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-white text-slate-600 border-slate-200/90 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon size={15} className={activeRole === id ? 'text-indigo-300' : 'text-slate-400'} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Active Solution Card */}
          <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-8 lg:p-10 shadow-[0_12px_40px_-15px_rgba(15,23,42,0.06)] space-y-8 animate-in fade-in">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 space-y-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200/60">
                  {current.label}
                </span>
                <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight leading-snug">
                  {current.headline}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{current.summary}</p>
              </div>

              <div className="lg:col-span-5 grid grid-cols-3 gap-2.5 sm:gap-3">
                {current.metrics.map((m) => (
                  <div
                    key={m.label}
                    className="p-3.5 sm:p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80 text-center"
                  >
                    <p className="text-lg sm:text-2xl font-medium text-indigo-600 tracking-tight">{m.value}</p>
                    <p className="text-[10px] sm:text-[11px] text-slate-500 mt-1 leading-tight">{m.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Before vs After Comparison */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div className="p-5 rounded-2xl bg-rose-50/35 border border-rose-200/60 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-rose-700">
                  Before OutreachTracker
                </p>
                <ul className="space-y-2.5 text-xs sm:text-[13px] text-slate-600">
                  {current.before.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-400 mt-1.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-5 rounded-2xl bg-emerald-50/35 border border-emerald-200/70 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  With OutreachTracker 2.0
                </p>
                <ul className="space-y-2.5 text-xs sm:text-[13px] text-slate-700">
                  {current.after.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Link Building Campaigns Grid ────────────────────────────────────── */}
      <section className="py-14 sm:py-16 bg-slate-50/70 border-y border-slate-200/70">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight mb-2">
              Every outreach strategy supported out of the box
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Dedicated campaign types, goal tracking, and target URL reporting for every link-building playbook.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {workflows.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-2xs hover:border-indigo-200 transition-all space-y-3"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center">
                  <Icon size={18} />
                </div>
                <h3 className="text-base font-semibold text-slate-900">{title}</h3>
                <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA Banner ──────────────────────────────────────────────────────── */}
      <section className="py-14 sm:py-16 px-4 sm:px-6">
        <div className="container mx-auto max-w-5xl">
          <div className="rounded-3xl border border-indigo-200/70 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/60 px-6 py-12 text-center space-y-4">
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
              See how OutreachTracker fits your workflow
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
              Start a free workspace today or talk with our team about multi-client agency rollouts.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                to="/signup"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-indigo-600 text-white px-7 py-3 rounded-xl font-medium text-sm shadow-xs transition-colors"
              >
                <span>Start Free Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/contact"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 px-6 py-3 rounded-xl font-medium text-sm border border-slate-200 shadow-2xs transition-colors"
              >
                <span>Talk to Sales</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
