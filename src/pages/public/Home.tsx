import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Sparkles,
  ArrowRight,
  Search,
  Table,
  KanbanSquare,
  CheckCircle2,
  Mail,
  Wand2,
  ShieldCheck,
  Clock,
  Folder,
  BarChart3,
  Quote,
} from 'lucide-react'

export default function Home() {
  const [activeTab, setActiveTab] = useState<'scraper' | 'cleaner' | 'pipeline'>('pipeline')

  return (
    <div className="bg-white text-slate-800 selection:bg-indigo-600 selection:text-white">
      {/* ─── Hero Section with Subtle Architectural Dot Grid ────────────────────── */}
      <section className="relative pt-12 pb-14 sm:pt-20 sm:pb-16 lg:pt-24 lg:pb-20 overflow-hidden">
        {/* Subtle dot grid & soft radial wash */}
        <div
          className="absolute inset-0 pointer-events-none opacity-60 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_15%,#000_55%,transparent_100%)]"
          style={{
            backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-full max-w-[760px] h-[360px] bg-gradient-to-b from-indigo-100/70 via-violet-50/40 to-transparent blur-[90px]" />
        </div>

        <div className="container mx-auto px-4 sm:px-6 max-w-5xl text-center relative z-10">
          {/* Eyebrow Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-slate-200/80 shadow-2xs text-slate-700 text-[11px] sm:text-xs font-medium mb-6 max-w-full">
            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-indigo-50 text-indigo-600 shrink-0">
              <Sparkles className="w-2.5 h-2.5" />
            </span>
            <span className="truncate">OutreachTracker 2.0 • Autonomous Link Acquisition</span>
          </div>

          {/* Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-[56px] font-semibold text-slate-900 tracking-tight leading-[1.12] mb-5 max-w-3xl mx-auto">
            Smart link building & outreach,{' '}
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-500">
              simplified.
            </span>
          </h1>

          {/* Concise Subtitle */}
          <p className="text-sm sm:text-lg text-slate-600 font-normal leading-relaxed max-w-2xl mx-auto mb-8">
            Find verified editorial contacts, clean messy lead lists with plain-English AI, and close high-authority backlinks in one crisp workspace.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-9">
            <Link
              to="/signup"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-indigo-600 text-white px-7 py-3 rounded-xl font-medium text-sm shadow-sm transition-all"
            >
              <span>Start Free Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/features"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 px-6 py-3 rounded-xl font-medium text-sm border border-slate-200/90 shadow-2xs transition-colors"
            >
              <span>Explore Features</span>
            </Link>
          </div>

          {/* Trust Pills */}
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>No credit card required</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>50 free prospect credits</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Full 9-stage Kanban included</span>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Elevated Interactive Workspace Showcase ───────────────────────────── */}
      <section className="pb-16 sm:pb-24 container mx-auto px-4 sm:px-6 max-w-5xl relative z-10">
        <div className="rounded-3xl p-1.5 sm:p-2 bg-gradient-to-b from-slate-200/70 via-slate-100/70 to-slate-200/40 shadow-[0_20px_60px_-15px_rgba(15,23,42,0.08)]">
          <div className="rounded-[20px] bg-white border border-slate-200/80 overflow-hidden">
            {/* Window Top Bar & Module Switcher */}
            <div className="bg-slate-50/80 px-3 sm:px-5 py-3 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="hidden sm:flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                <span className="ml-2.5 px-2.5 py-0.5 rounded-md bg-white border border-slate-200/70 text-[11px] text-slate-400 font-mono hidden md:inline">
                  app.outreachtracker.io
                </span>
              </div>

              <div className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/60 overflow-x-auto no-scrollbar w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab('pipeline')}
                  className={`flex-1 sm:flex-initial whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    activeTab === 'pipeline'
                      ? 'bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/60'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Outreach Pipeline
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('scraper')}
                  className={`flex-1 sm:flex-initial whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    activeTab === 'scraper'
                      ? 'bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/60'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Lead Finder
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('cleaner')}
                  className={`flex-1 sm:flex-initial whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    activeTab === 'cleaner'
                      ? 'bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/60'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  AI Data Cleaner
                </button>
              </div>
            </div>

            {/* Interactive Preview Canvas */}
            <div className="p-4 sm:p-6 bg-slate-50/30 min-h-[250px] sm:min-h-[290px]">
              {activeTab === 'pipeline' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 animate-in fade-in">
                  {/* Column 1 */}
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-700 px-0.5">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-indigo-500" />
                        Pitched
                      </span>
                      <span className="text-[10px] bg-white px-2 py-0.5 rounded-full border border-slate-200 text-slate-500">
                        18
                      </span>
                    </div>
                    <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-800 truncate">techcrunch.com</span>
                        <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-100 px-1.5 py-0.5 rounded font-mono shrink-0">
                          DR 92
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">Alex Wilhelm • Managing Editor</p>
                      <div className="pt-1.5 border-t border-slate-100 flex items-center gap-1 text-[10px] text-amber-700">
                        <Clock className="w-3 h-3" />
                        <span>Follow-up in 3d</span>
                      </div>
                    </div>
                  </div>

                  {/* Column 2 */}
                  <div className="rounded-2xl border border-amber-200/70 bg-amber-50/25 p-3 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-800 px-0.5">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-500" />
                        Negotiating
                      </span>
                      <span className="text-[10px] bg-white px-2 py-0.5 rounded-full border border-amber-200 text-amber-700">
                        6
                      </span>
                    </div>
                    <div className="bg-white rounded-xl p-3 border border-amber-200/80 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-800 truncate">zapier.com</span>
                        <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-100 px-1.5 py-0.5 rounded font-mono shrink-0">
                          DR 89
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">Reviewing guest post outline</p>
                      <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between text-[10px]">
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/60 font-medium">
                          Warm Reply
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Column 3 */}
                  <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/25 p-3 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-800 px-0.5">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        Link Live
                      </span>
                      <span className="text-[10px] bg-white px-2 py-0.5 rounded-full border border-emerald-200 text-emerald-700">
                        34
                      </span>
                    </div>
                    <div className="bg-white rounded-xl p-3 border border-emerald-200/80 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-800 truncate">hubspot.com/blog</span>
                        <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-100 px-1.5 py-0.5 rounded font-mono shrink-0">
                          DR 93
                        </span>
                      </div>
                      <p className="text-[11px] text-emerald-700 font-medium truncate">
                        Anchor: "Autonomous Outreach"
                      </p>
                      <div className="pt-1.5 border-t border-slate-100 flex items-center gap-1 text-[10px] text-emerald-700">
                        <ShieldCheck className="w-3 h-3" />
                        <span>DoFollow Verified</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'scraper' && (
                <div className="space-y-3.5 animate-in fade-in">
                  <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span className="text-slate-700 font-mono">cloudscale.io</span>
                    </div>
                    <span className="text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/70 font-medium text-[11px]">
                      4 Verified Contacts Found
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3.5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between gap-3 min-w-0">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900">Sarah Jenkins</p>
                        <p className="text-slate-500 text-[11px] truncate">Head of Content • sarah@cloudscale.io</p>
                      </div>
                      <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 shrink-0">
                        <Mail className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <div className="p-3.5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between gap-3 min-w-0">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900">Marcus Cole</p>
                        <p className="text-slate-500 text-[11px] truncate">Editor-in-Chief • marcus@cloudscale.io</p>
                      </div>
                      <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 shrink-0">
                        <Mail className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'cleaner' && (
                <div className="space-y-3 text-xs animate-in fade-in">
                  <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200/60 text-indigo-900 flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2 min-w-0">
                      <Wand2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <span>"Capitalize names, normalize domains, and strip generic info@ emails"</span>
                    </span>
                    <span className="text-[10px] bg-white text-emerald-700 px-2 py-0.5 rounded-full font-medium border border-emerald-200 shrink-0">
                      142 rows cleaned
                    </span>
                  </div>
                  <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs font-mono text-[11px] text-slate-600 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-2 border-b border-slate-100">
                      <span className="break-all sm:break-normal">JOHN DOE → <strong className="text-slate-900 font-medium">John Doe</strong></span>
                      <span className="text-emerald-600 shrink-0">Formatted Name</span>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <span className="break-all sm:break-normal">HTTPS://TECHCO.COM/BLOG → <strong className="text-slate-900 font-medium">techco.com</strong></span>
                      <span className="text-emerald-600 shrink-0">Normalized Domain</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ─── 3-Column Bento Capabilities ───────────────────────────────────────── */}
      <section className="py-16 sm:py-20 bg-slate-50/70 border-y border-slate-200/70">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
          <div className="text-center max-w-xl mx-auto mb-10 sm:mb-12">
            <span className="inline-block text-[11px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-200/60 px-3 py-1 rounded-full mb-3">
              Core Platform
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight mb-2">
              Everything your outreach needs
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Three focused workspaces replacing messy spreadsheets and scattered tools.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Card 1 */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-sm hover:border-indigo-200/80 transition-all flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center">
                  <Search size={18} />
                </div>
                <h3 className="text-base font-semibold text-slate-900">Autonomous Lead Finder</h3>
                <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed">
                  Scan target sites, discover editorial pages, and extract verified decision-maker contacts automatically.
                </p>
              </div>
              <Link to="/features" className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700">
                <span>Learn more</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {/* Card 2 */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-sm hover:border-violet-200/80 transition-all flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-100 text-violet-600 flex items-center justify-center">
                  <Table size={18} />
                </div>
                <h3 className="text-base font-semibold text-slate-900">AI Data Cleaning Studio</h3>
                <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed">
                  Clean CSVs with simple English instructions—deduplicate domains, standardize casing, and remove noise.
                </p>
              </div>
              <Link to="/features" className="inline-flex items-center gap-1 text-xs font-medium text-violet-600 hover:text-violet-700">
                <span>Learn more</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {/* Card 3 */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-sm hover:border-emerald-200/80 transition-all flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
                  <KanbanSquare size={18} />
                </div>
                <h3 className="text-base font-semibold text-slate-900">Visual Outreach Pipeline</h3>
                <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed">
                  Track every pitch across a 9-stage Kanban board with follow-up reminders and live link verification.
                </p>
              </div>
              <Link to="/features" className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:text-emerald-700">
                <span>Learn more</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Clean Metric Strip ────────────────────────────────────────────────── */}
      <section className="py-12 sm:py-14 bg-white border-b border-slate-100">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
          <p className="text-center text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-6">
            Trusted by SEO agencies &amp; digital PR teams worldwide
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8 text-center">
            <div className="p-3">
              <p className="text-2xl sm:text-3xl font-medium text-slate-900 tracking-tight">12M+</p>
              <p className="text-xs text-slate-500 mt-1">Pages Scanned</p>
            </div>
            <div className="p-3">
              <p className="text-2xl sm:text-3xl font-medium text-slate-900 tracking-tight">99.4%</p>
              <p className="text-xs text-slate-500 mt-1">Verified Contacts</p>
            </div>
            <div className="p-3">
              <p className="text-2xl sm:text-3xl font-medium text-slate-900 tracking-tight">3.8x</p>
              <p className="text-xs text-slate-500 mt-1">Faster Outreach</p>
            </div>
            <div className="p-3">
              <p className="text-2xl sm:text-3xl font-medium text-slate-900 tracking-tight">45k+</p>
              <p className="text-xs text-slate-500 mt-1">Backlinks Won</p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Deep-Dive Feature Highlights (Alternating Showcases) ─────────────── */}
      <section className="py-16 sm:py-24 bg-white">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl space-y-16 sm:space-y-24">
          {/* Showcase 1: Custom Named Prospect Lists */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-4">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-200/60 px-3 py-1 rounded-full">
                <Folder size={12} />
                Named Prospect Lists
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight leading-snug">
                Upload &amp; organize lists by niche—no more searching row by row
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Import CSV prospect spreadsheets and name every list—like &ldquo;Travel Sites&rdquo;, &ldquo;SaaS Blogs&rdquo;, or &ldquo;Finance Media&rdquo;. Filter any list in one click with live count badges.
              </p>
              <ul className="space-y-2 text-xs sm:text-[13px] text-slate-600 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                  <span>Name lists during CSV import or manual prospect entry</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                  <span>One-click list pills &amp; bulk list reassignment</span>
                </li>
              </ul>
              <div className="pt-2">
                <Link
                  to="/solutions"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                >
                  <span>Explore workflow solutions</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-3xl bg-slate-50/80 border border-slate-200/80 p-5 sm:p-6 space-y-3 shadow-2xs">
                <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                  <span className="flex items-center gap-1.5">
                    <Folder size={14} className="text-indigo-600" />
                    Prospect Lists
                  </span>
                  <span className="text-[11px] text-slate-400">4 active lists</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-medium shadow-2xs">
                    Travel Sites (48)
                  </span>
                  <span className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 text-xs font-medium">
                    SaaS Blogs (112)
                  </span>
                  <span className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 text-xs font-medium">
                    Finance Media (34)
                  </span>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="font-medium text-slate-800">lonelyplanet.com</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-medium">
                      Travel Sites
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-800">nomadicmatt.com</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-medium">
                      Travel Sites
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Showcase 2: Multi-Client ROI & Link Monitoring */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <div className="rounded-3xl bg-slate-50/80 border border-slate-200/80 p-5 sm:p-6 space-y-3 shadow-2xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white p-4 rounded-2xl border border-slate-200/80">
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">Reply Rate</p>
                    <p className="text-2xl font-medium text-violet-700 mt-1">28.4%</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">+9.2% vs last month</p>
                  </div>
                  <div className="bg-white p-4 rounded-2xl border border-slate-200/80">
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">Won Backlinks</p>
                    <p className="text-2xl font-medium text-emerald-700 mt-1">34</p>
                    <p className="text-[11px] text-emerald-600 mt-0.5">Avg DR 74 • DoFollow</p>
                  </div>
                </div>
                <div className="bg-white p-4 rounded-2xl border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium">Campaign Link Goal</span>
                    <span className="text-slate-800 font-medium">34 / 40 links</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full w-[85%]" />
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 space-y-4">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-3 py-1 rounded-full">
                <BarChart3 size={12} />
                Client ROI &amp; Link Verification
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight leading-snug">
                Prove outreach ROI with real cost-per-link &amp; DR reporting
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Switch between client workspaces from one dropdown. Track campaign spend against won backlinks, monitor anchor text diversity, and export clean reports anytime.
              </p>
              <ul className="space-y-2 text-xs sm:text-[13px] text-slate-600 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                  <span>Full conversion funnel from discovery to live placement</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                  <span>Track source URL, target URL, anchor text, cost &amp; rel attributes</span>
                </li>
              </ul>
              <div className="pt-2">
                <Link
                  to="/features"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:text-emerald-800"
                >
                  <span>See all analytics features</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 4-Step How It Works ─────────────────────────────────────────────── */}
      <section className="py-16 bg-slate-50/70 border-y border-slate-200/70">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
          <div className="text-center max-w-xl mx-auto mb-10">
            <span className="inline-block text-[11px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-200/60 px-3 py-1 rounded-full mb-3">
              How It Works
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight mb-2">
              From raw domains to live backlinks in 4 steps
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                step: '01',
                title: 'Upload or Discover',
                desc: 'Import a named CSV list or crawl target sites with our autonomous Lead Finder.',
              },
              {
                step: '02',
                title: 'Clean with AI',
                desc: 'Use plain-English instructions to standardize names, domains, and emails.',
              },
              {
                step: '03',
                title: 'Pitch & Follow Up',
                desc: 'Send personalized templates and stay on top of daily due-today tasks.',
              },
              {
                step: '04',
                title: 'Track Won Links',
                desc: 'Log live placements on the 9-stage Kanban and share clean ROI reports.',
              },
            ].map((item) => (
              <div key={item.step} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-2.5">
                <span className="inline-block font-mono text-[11px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md">
                  Step {item.step}
                </span>
                <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Customer Outcomes / Testimonials ─────────────────────────────────── */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight mb-2">
              Loved by link builders &amp; SEO directors
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              See why teams move off fragile spreadsheets into OutreachTracker.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                quote:
                  'Named prospect lists saved our team hours every week. Switching directly to our Travel Sites or SaaS lists makes campaign launches instant.',
                name: 'Hannah Brooks',
                role: 'Head of Link Building, Northstar SEO',
              },
              {
                quote:
                  'AI Data Cleaning replaced four separate Excel formulas. I literally type "clean domain URLs and remove info@ emails" and sync to Prospects.',
                name: 'Daniel Rivera',
                role: 'Growth Lead, ScaleCraft',
              },
              {
                quote:
                  'Having isolated client scopes, a 9-stage Kanban board, and cost-per-link ROI reports in one light UI makes client calls effortless.',
                name: 'Ayesha Khan',
                role: 'Founder, PeakReach Digital',
              },
            ].map((t) => (
              <div
                key={t.name}
                className="p-6 rounded-2xl border border-slate-200/80 bg-slate-50/40 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <Quote size={18} className="text-indigo-400" />
                  <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">{t.quote}</p>
                </div>
                <div className="pt-3 border-t border-slate-200/60">
                  <p className="text-xs font-semibold text-slate-900">{t.name}</p>
                  <p className="text-[11px] text-slate-500">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Framed Light Call to Action ───────────────────────────────────────── */}
      <section className="pb-16 sm:pb-20 pt-4 px-4 sm:px-6">
        <div className="container mx-auto max-w-5xl">
          <div className="relative overflow-hidden rounded-3xl border border-indigo-200/70 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/70 px-6 py-12 sm:px-12 sm:py-16 text-center shadow-2xs">
            <div className="relative z-10 max-w-2xl mx-auto space-y-4">
              <h2 className="text-2xl sm:text-4xl font-semibold text-slate-900 tracking-tight">
                Ready to streamline your outreach?
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
                Launch your free workspace in 30 seconds. Discover high-authority prospects and track every backlink cleanly.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-3">
                <Link
                  to="/signup"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-7 py-3 rounded-xl font-medium text-sm shadow-xs transition-colors"
                >
                  <span>Get Started Free</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/pricing"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 px-6 py-3 rounded-xl font-medium text-sm border border-slate-200 shadow-2xs transition-colors"
                >
                  <span>View Pricing</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
