import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, ArrowRight, ChevronDown, ChevronUp, Sparkles, Building2 } from 'lucide-react'

interface PricingTier {
  name: string
  price: { monthly: string; annual: string }
  period: string
  description: string
  features: string[]
  cta: string
  ctaHref: string
  highlighted: boolean
  badge?: string
}

const tiers: PricingTier[] = [
  {
    name: 'Starter',
    price: { monthly: '$0', annual: '$0' },
    period: '/month',
    description: 'For solo founders testing outreach workflows.',
    features: [
      '1 active campaign',
      'Up to 50 prospects & custom lists',
      '9-stage visual Kanban pipeline',
      'Personalized email templates',
      'Won backlink logging',
    ],
    cta: 'Get started free',
    ctaHref: '/signup',
    highlighted: false,
  },
  {
    name: 'Pro',
    price: { monthly: '$29', annual: '$23' },
    period: '/month',
    description: 'For growing brands and outreach specialists.',
    features: [
      'Unlimited campaigns & prospects',
      'Autonomous lead finder crawler',
      'AI data cleaning studio',
      'Automated follow-up reminders',
      'Live backlink verification checks',
      'Full ROI & performance reports',
    ],
    cta: 'Start 14-day free trial',
    ctaHref: '/signup',
    highlighted: true,
    badge: 'Most Popular',
  },
  {
    name: 'Agency',
    price: { monthly: '$79', annual: '$63' },
    period: '/month',
    description: 'For SEO agencies managing multiple clients.',
    features: [
      'Everything in Pro tier',
      'Up to 5 team member seats',
      'Multi-client isolated scopes',
      'Custom webhook integrations',
      'Priority support & CSV exports',
    ],
    cta: 'Choose Agency',
    ctaHref: '/signup',
    highlighted: false,
  },
]

const planMatrix = [
  { feature: 'Active Campaigns', starter: '1', pro: 'Unlimited', agency: 'Unlimited' },
  { feature: 'Prospect Database & Named Lists', starter: '50 prospects', pro: 'Unlimited', agency: 'Unlimited' },
  { feature: 'AI Data Cleaning Rows / mo', starter: '250 rows', pro: '15,000 rows', agency: 'Unlimited' },
  { feature: 'Autonomous Lead Finder Runs', starter: '10 / mo', pro: '500 / mo', agency: '2,500 / mo' },
  { feature: 'Multi-Client Isolated Scopes', starter: '1 client', pro: '3 clients', agency: 'Unlimited' },
  { feature: 'Team Member Seats', starter: '1 seat', pro: '1 seat', agency: 'Up to 5 seats' },
  { feature: 'ROI Reports & CSV Export', starter: 'Basic', pro: 'Full', agency: 'Full + Priority' },
]

const faqs = [
  {
    q: 'Is there a free trial?',
    a: 'Yes. The Pro plan includes a 14-day free trial with no upfront credit card required.',
  },
  {
    q: 'Can I cancel or switch plans anytime?',
    a: 'Yes, you can upgrade, downgrade, or cancel directly from your workspace settings anytime.',
  },
  {
    q: 'How does the annual discount work?',
    a: 'Annual billing saves 20% across all paid plans ($23/mo for Pro, $63/mo for Agency).',
  },
  {
    q: 'Can I upload and organize my own prospect CSV lists?',
    a: 'Yes! Every plan supports uploading custom CSV lists and naming them (such as "Travel Sites" or "SaaS Blogs") for instant one-click filtering.',
  },
  {
    q: 'Is my outreach data private?',
    a: 'Yes. Workspaces are fully isolated and secured with JWT authentication, rate limiting, and SSRF protections.',
  },
  {
    q: 'Do you offer custom plans for larger SEO agencies?',
    a: 'Yes. Agencies needing 10+ seats, higher crawl quotas, or custom onboarding can contact sales for tailored pricing.',
  },
]

export default function Pricing() {
  const [annual, setAnnual] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(0)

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
            Simple Pricing
          </span>
          <h1 className="text-3xl sm:text-5xl font-semibold text-slate-900 tracking-tight leading-tight mb-4">
            Transparent plans that scale with you
          </h1>
          <p className="text-sm sm:text-lg text-slate-600 max-w-xl mx-auto mb-8">
            Start free with zero friction. Upgrade only when your outreach volume grows.
          </p>

          {/* Segmented Billing Switcher */}
          <div className="inline-flex flex-wrap items-center justify-center gap-1 bg-slate-100/90 p-1 rounded-2xl border border-slate-200/70 max-w-full">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={`px-4 py-1.5 rounded-xl text-xs font-medium transition-all ${
                !annual ? 'bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/60' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={`px-4 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 ${
                annual ? 'bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/60' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>Annual</span>
              <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200/80 px-1.5 py-0.5 rounded-full font-medium">
                Save 20%
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* ─── Pricing Cards ───────────────────────────────────────────────────── */}
      <section className="pb-16 sm:pb-20 pt-2">
        <div className="container mx-auto px-4 sm:px-6 max-w-5xl space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-5 lg:gap-6 items-stretch">
            {tiers.map((tier) => (
              <div
                key={tier.name}
                className={`relative rounded-3xl p-6 sm:p-7 flex flex-col justify-between border transition-all ${
                  tier.highlighted
                    ? 'border-indigo-300 bg-gradient-to-b from-indigo-50/50 via-white to-white shadow-[0_12px_36px_-12px_rgba(79,70,229,0.18)] ring-1 ring-indigo-200/70'
                    : 'border-slate-200/90 bg-white shadow-2xs hover:border-slate-300'
                }`}
              >
                {tier.badge && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 bg-indigo-600 text-white text-[11px] font-medium px-3 py-0.5 rounded-full shadow-xs whitespace-nowrap">
                    <Sparkles className="w-3 h-3 text-indigo-200" />
                    {tier.badge}
                  </span>
                )}

                <div>
                  <h3 className="text-base font-semibold text-slate-900 mb-1">{tier.name}</h3>
                  <p className="text-xs text-slate-500 mb-5 leading-relaxed">{tier.description}</p>

                  <div className="flex items-baseline gap-1 pb-6 mb-6 border-b border-slate-100">
                    <span className="text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight">
                      {annual ? tier.price.annual : tier.price.monthly}
                    </span>
                    <span className="text-xs text-slate-400">{tier.period}</span>
                  </div>

                  <ul className="space-y-3 mb-8 text-xs sm:text-[13px] text-slate-600">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <span className="w-4 h-4 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                          <Check className="w-2.5 h-2.5" />
                        </span>
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={tier.ctaHref}
                  className={`w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-[13px] font-medium transition-colors ${
                    tier.highlighted
                      ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                      : 'bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-700'
                  }`}
                >
                  <span>{tier.cta}</span>
                  {tier.highlighted && <ArrowRight className="w-3.5 h-3.5" />}
                </Link>
              </div>
            ))}
          </div>

          {/* Detailed Feature Comparison Matrix */}
          <div className="space-y-4">
            <div className="text-center">
              <h2 className="text-lg sm:text-xl font-semibold text-slate-900 tracking-tight">
                Compare plan limits &amp; quotas
              </h2>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200/90 overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-[13px]">
                  <thead>
                    <tr className="border-b border-slate-200/80 bg-slate-50/80">
                      <th className="py-3.5 px-4 sm:px-6 font-semibold text-slate-700">Feature</th>
                      <th className="py-3.5 px-4 font-semibold text-slate-700">Starter</th>
                      <th className="py-3.5 px-4 font-semibold text-indigo-700">Pro</th>
                      <th className="py-3.5 px-4 font-semibold text-slate-700">Agency</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {planMatrix.map((row) => (
                      <tr key={row.feature} className="hover:bg-slate-50/60">
                        <td className="py-3.5 px-4 sm:px-6 font-medium text-slate-700 whitespace-nowrap">
                          {row.feature}
                        </td>
                        <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">{row.starter}</td>
                        <td className="py-3.5 px-4 text-indigo-700 font-medium whitespace-nowrap">{row.pro}</td>
                        <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">{row.agency}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Enterprise / Custom Agency Banner */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-indigo-600 flex items-center justify-center shrink-0">
                <Building2 size={18} />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-slate-900">
                  Managing 20+ client retainers or large link-building teams?
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Get custom crawl limits, dedicated onboarding, and volume seat pricing.
                </p>
              </div>
            </div>
            <Link
              to="/contact"
              className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 text-xs font-medium text-slate-800 shadow-2xs transition-colors"
            >
              <span>Contact Sales</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </section>

      {/* ─── Compact FAQs ────────────────────────────────────────────────────── */}
      <section className="py-14 sm:py-16 bg-slate-50/70 border-t border-slate-200/80">
        <div className="container mx-auto px-4 sm:px-6 max-w-3xl">
          <div className="text-center mb-8 sm:mb-10">
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
              Frequently asked questions
            </h2>
          </div>

          <div className="space-y-2.5">
            {faqs.map((faq, idx) => (
              <div
                key={faq.q}
                className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between p-4 sm:px-5 text-left text-xs sm:text-sm font-medium text-slate-800 hover:text-indigo-600 transition-colors gap-3"
                >
                  <span>{faq.q}</span>
                  {openFaq === idx ? (
                    <ChevronUp size={16} className="text-indigo-600 shrink-0" />
                  ) : (
                    <ChevronDown size={16} className="text-slate-400 shrink-0" />
                  )}
                </button>
                {openFaq === idx && (
                  <div className="px-4 sm:px-5 pb-4 text-xs sm:text-[13px] text-slate-500 leading-relaxed border-t border-slate-100 pt-3 animate-in fade-in">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
