import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Mail,
  Sparkles,
  Copy,
  Check,
  Clock,
  ArrowRight,
  Search,
  ShieldCheck,
  FileSpreadsheet,
} from 'lucide-react'

type Category = 'all' | 'playbooks' | 'templates' | 'hygiene' | 'seo'

interface ResourceArticle {
  id: string
  category: Exclude<Category, 'all'>
  tag: string
  readTime: string
  title: string
  summary: string
  takeaways: string[]
}

interface EmailBlueprint {
  id: string
  name: string
  useCase: string
  subject: string
  body: string
}

const articles: ResourceArticle[] = [
  {
    id: 'editorial-outreach',
    category: 'playbooks',
    tag: 'Playbook',
    readTime: '5 min read',
    title: 'The High-Reply Editorial Outreach Framework',
    summary:
      'Why short, value-first pitches outperform 4-paragraph templates—and how to personalize hooks around recent articles on the target domain.',
    takeaways: [
      'Keep cold pitches under 95 words with one clear value proposition',
      'Reference a specific article URL or recent post from the publisher',
      'Schedule a polite 3-day and 7-day follow-up cadence automatically',
    ],
  },
  {
    id: 'named-lists',
    category: 'hygiene',
    tag: 'Data Hygiene',
    readTime: '4 min read',
    title: 'Segmenting Prospect Databases by Niche & Intent',
    summary:
      'Stop searching giant unorganized spreadsheets. Learn how naming lists (Travel Sites, SaaS Blogs, Finance Media) speeds up campaign launches.',
    takeaways: [
      'Group imported CSVs by vertical and link type before pitching',
      'Use AI Data Cleaning to standardize contact names and strip role@ emails',
      'Track DR >= 40 and organic traffic floors consistently per list',
    ],
  },
  {
    id: 'broken-link-building',
    category: 'seo',
    tag: 'Technical SEO',
    readTime: '6 min read',
    title: 'Broken Link & Resource Page Acquisition Checklist',
    summary:
      'A step-by-step SOP for finding dead outbound links on authoritative resource pages and pitching your fresh replacement guide.',
    takeaways: [
      'Verify the target anchor context before reaching out to webmasters',
      'Highlight the exact broken URL location to save the editor time',
      'Monitor won placements in Won Backlinks to ensure DoFollow status sticks',
    ],
  },
  {
    id: 'ai-cleaning-prompts',
    category: 'hygiene',
    tag: 'AI Prompts',
    readTime: '3 min read',
    title: '10 Natural-Language AI Prompts for Messy Lead CSVs',
    summary:
      'Copy-and-run prompt patterns for normalizing domains, extracting first names, removing duplicates, and flagging invalid emails.',
    takeaways: [
      '"Extract root domain from URLs and lowercase everything"',
      '"Split full name into First and Last Name with proper title case"',
      '"Flag rows with info@, support@, or noreply@ email addresses"',
    ],
  },
  {
    id: 'anchor-diversity',
    category: 'seo',
    tag: 'Link Strategy',
    readTime: '5 min read',
    title: 'Balancing Branded, Partial-Match & Natural Anchors',
    summary:
      'Protect organic rankings while scaling link velocity by planning anchor ratios across campaigns and tracking live links per target URL.',
    takeaways: [
      'Track anchor distribution per client landing page in Campaign Details',
      'Combine editorial brand mentions with contextual partial-match links',
      'Audit cost-per-link vs domain rating in ROI Reports monthly',
    ],
  },
  {
    id: 'follow-up-cadence',
    category: 'templates',
    tag: 'Sequences',
    readTime: '4 min read',
    title: 'When & How to Follow Up Without Sounding Automated',
    summary:
      'More than half of link placements close on follow-up #1 or #2. Use short bump replies that add context rather than "just checking in".',
    takeaways: [
      'Wait 3–4 business days before the first bump reply',
      'Offer two concrete article angles on follow-up #2',
      'Mark unresponsive prospects as Lost after 3 touches to keep pipelines clean',
    ],
  },
]

const blueprints: EmailBlueprint[] = [
  {
    id: 'guest-post',
    name: 'Value-First Guest Contribution Pitch',
    useCase: 'Editorial Blogs & SaaS Sites',
    subject: 'Content idea for {{domain}}',
    body: `Hi {{name}},\n\nI enjoyed your recent piece on {{domain}}—especially how you broke down practical workflow bottlenecks.\n\nI'd love to contribute an original, data-backed guide for your readers. Here are two angles that fit your audience:\n1. [Specific Topic #1]\n2. [Specific Topic #2]\n\nHappy to share a short outline first if either sounds useful.\n\nBest,\n[Your Name]`,
  },
  {
    id: 'resource-mention',
    name: 'Resource Page Addition',
    useCase: 'Curated Guides & Resource Hubs',
    subject: 'Quick resource suggestion for {{domain}}',
    body: `Hi {{name}},\n\nWhile researching [Topic], I came across your curated guide on {{domain}}—super helpful roundup.\n\nWe recently published an interactive guide/checklist on [Specific Subtopic] that covers [Unique Value]. Thought it might be a useful addition for your readers.\n\nEither way, thanks for keeping such a solid resource updated!\n\nBest,\n[Your Name]`,
  },
  {
    id: 'follow-up',
    name: 'Polite 3-Day Follow-Up Bump',
    useCase: 'Unopened or Busy Editors',
    subject: 'Re: Content idea for {{domain}}',
    body: `Hi {{name}},\n\nQuick follow-up in case my earlier note got buried this week.\n\nIf you're open to it, I already sketched a concise outline for [Topic #1] tailored for {{domain}}'s readers—happy to send it over.\n\nBest,\n[Your Name]`,
  },
]

export default function Resources() {
  const [category, setCategory] = useState<Category>('all')
  const [search, setSearch] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const filtered = articles.filter((a) => {
    if (category !== 'all' && a.category !== category) return false
    if (search.trim()) {
      const q = search.toLowerCase()
      return (
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.tag.toLowerCase().includes(q)
      )
    }
    return true
  })

  const handleCopyTemplate = (id: string, subject: string, body: string) => {
    navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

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
            Outreach Playbooks & Templates
          </span>
          <h1 className="text-3xl sm:text-5xl font-semibold text-slate-900 tracking-tight leading-tight mb-4">
            Resources to help you win better links
          </h1>
          <p className="text-sm sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Proven outreach playbooks, AI list-cleaning prompts, and ready-to-use email blueprints built from high-converting link campaigns.
          </p>
        </div>
      </section>

      {/* ─── Filter & Playbooks Grid ─────────────────────────────────────────── */}
      <section className="pb-16 sm:pb-20">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl space-y-6">
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/80 p-3 rounded-2xl border border-slate-200/80">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { id: 'all', label: 'All Guides' },
                { id: 'playbooks', label: 'Playbooks' },
                { id: 'hygiene', label: 'Data Hygiene' },
                { id: 'seo', label: 'Link Strategy' },
                { id: 'templates', label: 'Sequences' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCategory(t.id as Category)}
                  className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                    category === t.id
                      ? 'bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/80'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-60 shrink-0">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search playbooks..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Articles Grid */}
          {filtered.length === 0 ? (
            <div className="p-10 rounded-2xl border border-dashed border-slate-200 text-center space-y-2">
              <BookOpen size={22} className="text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-700">No matching guides found</p>
              <button
                type="button"
                onClick={() => {
                  setCategory('all')
                  setSearch('')
                }}
                className="text-xs text-indigo-600 font-medium hover:underline"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map((article) => (
                <div
                  key={article.id}
                  className="p-6 rounded-2xl border border-slate-200/80 bg-white hover:border-indigo-200 hover:shadow-sm transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60 font-medium">
                        {article.tag}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-400">
                        <Clock size={11} />
                        {article.readTime}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 leading-snug">
                      {article.title}
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">{article.summary}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Key Takeaways
                    </p>
                    <ul className="space-y-1.5 text-[11px] text-slate-600">
                      {article.takeaways.map((tip) => (
                        <li key={tip} className="flex items-start gap-1.5">
                          <span className="w-1 h-1 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ─── Copy-Ready Email Blueprints ─────────────────────────────────────── */}
      <section className="py-16 bg-slate-50/70 border-y border-slate-200/70">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl space-y-8">
          <div className="text-center max-w-xl mx-auto">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-200/60 px-3 py-1 rounded-full mb-3">
              <Mail size={12} />
              Ready-to-Copy Templates
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight mb-2">
              High-converting outreach email blueprints
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Copy directly into OutreachTracker&apos;s Email Templates module with built-in dynamic merge variables.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {blueprints.map((bp) => (
              <div
                key={bp.id}
                className="rounded-2xl bg-white border border-slate-200/90 p-5 flex flex-col justify-between space-y-4 shadow-2xs"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{bp.name}</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">{bp.useCase}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyTemplate(bp.id, bp.subject, bp.body)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-medium text-slate-600 hover:text-indigo-600 hover:border-indigo-200 bg-slate-50 transition-colors shrink-0 cursor-pointer"
                    >
                      {copiedId === bp.id ? (
                        <>
                          <Check size={12} className="text-emerald-600" />
                          <span className="text-emerald-700">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy size={12} />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-[11px] font-mono text-slate-700 space-y-2">
                    <p className="text-slate-500 border-b border-slate-200/60 pb-1.5">
                      <span className="text-slate-400">Subject:</span> {bp.subject}
                    </p>
                    <pre className="whitespace-pre-wrap font-sans text-xs text-slate-600 leading-relaxed">
                      {bp.body}
                    </pre>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Quick Checklist & CTA ───────────────────────────────────────────── */}
      <section className="py-16 px-4 sm:px-6">
        <div className="container mx-auto max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-6 items-center rounded-3xl border border-indigo-200/70 bg-gradient-to-br from-indigo-50/70 via-white to-violet-50/60 p-6 sm:p-10">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-indigo-700 bg-white px-2.5 py-1 rounded-full border border-indigo-200/60">
              <Sparkles size={12} />
              Launch Faster
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
              Put these playbooks to work in 30 seconds
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Import your first CSV prospect list, name it by niche, and launch a structured sequence inside your free workspace.
            </p>
            <div className="pt-2">
              <Link
                to="/signup"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-medium text-sm transition-colors"
              >
                <span>Create Free Workspace</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 space-y-1.5">
              <FileSpreadsheet size={17} className="text-indigo-600" />
              <p className="text-xs font-semibold text-slate-900">Named CSV Lists</p>
              <p className="text-[11px] text-slate-500">
                Download our strict CSV template and organize domains by category.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 space-y-1.5">
              <ShieldCheck size={17} className="text-emerald-600" />
              <p className="text-xs font-semibold text-slate-900">Verified Contacts</p>
              <p className="text-[11px] text-slate-500">
                Enrich domains automatically with confidence-scored emails.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
