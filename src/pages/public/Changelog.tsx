import { Link } from 'react-router-dom'
import { Sparkles, CheckCircle2, Clock, ArrowRight, Folder, Globe, Wand2, KanbanSquare, BarChart3 } from 'lucide-react'

const releases = [
  {
    version: 'v2.4',
    date: 'November 2026',
    badge: 'Latest',
    badgeStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: Folder,
    title: 'Named Prospect Lists & Instant Category Filtering',
    summary:
      'Upload custom CSV prospect lists and name them by niche (e.g., "Travel Sites", "SaaS Blogs"). Filter any list in one click with live count badges.',
    highlights: [
      'Custom list naming during CSV import and manual prospect creation',
      'Horizontal Prospect Lists strip with live counts and active list banner',
      'Bulk "Assign to List" action to reorganize existing leads effortlessly',
    ],
  },
  {
    version: 'v2.3',
    date: 'November 2026',
    badge: 'Feature',
    badgeStyle: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    icon: Globe,
    title: 'Autonomous Web Scraper & Contact Enrichment',
    summary:
      'Discover editorial contacts, social profiles, and contact pages directly inside OutreachTracker with built-in robots.txt and SSRF safety controls.',
    highlights: [
      'Single-domain and bulk-selected scraping from Prospects',
      'Reusable scrape recipes and live task progress monitoring',
      'Confidence-scored email extraction with domain favicon previews',
    ],
  },
  {
    version: 'v2.2',
    date: 'October 2026',
    badge: 'AI Studio',
    badgeStyle: 'bg-violet-50 text-violet-700 border-violet-200',
    icon: Wand2,
    title: 'Natural-Language AI Data Cleaning Workspace',
    summary:
      'Import messy spreadsheets and transform columns with plain-English prompts before syncing clean domains into your Outreach Database.',
    highlights: [
      'Split columns, normalize URLs, fix casing, and deduplicate rows in seconds',
      'Safe transformation preview with one-click reset and CSV/XLSX export',
      'Direct one-click sync from cleaned dataset rows into Prospects',
    ],
  },
  {
    version: 'v2.1',
    date: 'October 2026',
    badge: 'Core CRM',
    badgeStyle: 'bg-sky-50 text-sky-700 border-sky-200',
    icon: KanbanSquare,
    title: '9-Stage Visual Pipeline & Daily Focus Tasks',
    summary:
      'Drag prospects smoothly from discovery to Link Live, automatically log won backlinks, and manage due-today & overdue follow-ups from the Dashboard.',
    highlights: [
      '9 stages: New → Contact Found → Email Sent → Follow-up → Replied → Negotiating → Agreed → Link Live → Lost',
      'Interactive Daily Focus Tasks widget with quick add, complete, and +3d snooze',
      'Dual Kanban board and sortable Table views',
    ],
  },
  {
    version: 'v2.0',
    date: 'September 2026',
    badge: 'Platform',
    badgeStyle: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: BarChart3,
    title: 'Multi-Client Workspaces & ROI Analytics',
    summary:
      'Global client scope selector across the entire app, live won-link inventory tracking, and executive ROI & funnel conversion reports.',
    highlights: [
      'Isolated client scopes with dedicated campaign goals and budgets',
      'Cost-per-link, average DR, reply rate, and funnel conversion metrics',
      'Reusable email templates with dynamic merge variable previews',
    ],
  },
]

const roadmap = [
  {
    status: 'In Progress',
    statusClass: 'bg-amber-50 text-amber-700 border-amber-200',
    title: 'Workspace Activity & Real-Time Notifications',
    description: 'Real-time workspace bell notifications when team members add, update, or delete prospects, clients, or won links.',
  },
  {
    status: 'Planned',
    statusClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    title: 'Automated Link Health Alerts',
    description: 'Scheduled background checks that alert you if a won backlink changes rel="nofollow" or goes offline.',
  },
  {
    status: 'Planned',
    statusClass: 'bg-slate-100 text-slate-700 border-slate-200',
    title: 'Direct Gmail & Outlook Reply Sync',
    description: 'Two-way inbox syncing to move prospects automatically to Replied when a publisher answers.',
  },
]

export default function Changelog() {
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
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200/60 px-3.5 py-1 rounded-full mb-4">
            <Sparkles size={12} />
            Product Updates & Roadmap
          </span>
          <h1 className="text-3xl sm:text-5xl font-semibold text-slate-900 tracking-tight leading-tight mb-4">
            What&apos;s new in OutreachTracker
          </h1>
          <p className="text-sm sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Follow our latest platform releases, workflow improvements, and upcoming features.
          </p>
        </div>
      </section>

      {/* ─── Release Timeline ────────────────────────────────────────────────── */}
      <section className="pb-16 sm:pb-20">
        <div className="container mx-auto px-4 sm:px-6 max-w-4xl space-y-6">
          {releases.map((rel) => {
            const Icon = rel.icon
            return (
              <div
                key={rel.version}
                className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-7 shadow-2xs hover:border-indigo-200 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                      <Icon size={18} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-semibold text-slate-900">{rel.version}</span>
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${rel.badgeStyle}`}>
                          {rel.badge}
                        </span>
                      </div>
                      <h2 className="text-base sm:text-lg font-semibold text-slate-900 mt-0.5">{rel.title}</h2>
                    </div>
                  </div>
                  <span className="text-xs text-slate-400 font-medium shrink-0">{rel.date}</span>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">{rel.summary}</p>

                <ul className="space-y-2 text-xs text-slate-600">
                  {rel.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </section>

      {/* ─── Upcoming Roadmap ────────────────────────────────────────────────── */}
      <section className="py-14 sm:py-16 bg-slate-50/70 border-y border-slate-200/70">
        <div className="container mx-auto px-4 sm:px-6 max-w-4xl space-y-8">
          <div className="text-center">
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight mb-2">
              Coming up next
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Features actively being engineered based on agency & link-builder feedback.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {roadmap.map((item) => (
              <div
                key={item.title}
                className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-2.5"
              >
                <span className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border ${item.statusClass}`}>
                  <Clock size={10} />
                  {item.status}
                </span>
                <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>

          <div className="text-center pt-2">
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              <span>Have a feature request? Let us know</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
