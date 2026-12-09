import api from '../api/client'

export type TemplateCategory =
  | 'guest_post'
  | 'broken_link'
  | 'resource_page'
  | 'link_insertion'
  | 'digital_pr'
  | 'follow_up'
  | 'thank_you'
  | 'partnership'
  | 'newsletter'
  | 'other'
  | 'general'

export type TemplateStyle = 'plain' | 'simple_html' | 'designed_html'

export interface EmailTemplateItem {
  _id: string
  kind: 'system' | 'user'
  slug?: string
  name: string
  category: TemplateCategory
  campaignType: string
  style: TemplateStyle
  tags?: string[]
  subject: string
  preheader?: string
  html?: string
  text?: string
  body?: string
  basedOn?: string | null
  stats: {
    used: number
    replied: number
  }
  createdAt?: string
  updatedAt?: string
}

export const CATEGORY_LABELS: Record<string, string> = {
  guest_post: 'Guest Post',
  broken_link: 'Broken Link',
  resource_page: 'Resource Page',
  link_insertion: 'Link Insertion',
  digital_pr: 'Digital PR',
  follow_up: 'Follow-up',
  thank_you: 'Thank You',
  partnership: 'Partnership',
  newsletter: 'Newsletter',
  other: 'Other',
  general: 'General',
}

export const TEMPLATE_STYLES: TemplateStyle[] = ['plain', 'simple_html', 'designed_html']

export const STYLE_LABELS: Record<TemplateStyle, string> = {
  plain: 'Plain Text Style',
  simple_html: 'Simple HTML',
  designed_html: 'Designed HTML',
}

export const STYLE_BADGES: Record<TemplateStyle, string> = {
  plain: 'bg-slate-100 text-slate-700 border-slate-200',
  simple_html: 'bg-sky-50 text-sky-700 border-sky-200',
  designed_html: 'bg-violet-50 text-violet-700 border-violet-200',
}

export const TEMPLATE_VARIABLES = [
  { key: 'first_name', label: 'First Name', desc: "Contact's first name" },
  { key: 'contact_name', label: 'Full Name', desc: "Contact's full name" },
  { key: 'domain', label: 'Domain', desc: 'Prospect domain' },
  { key: 'page_url', label: 'Page URL', desc: 'Target article URL' },
  { key: 'target_url', label: 'Target URL', desc: 'Your pitched link URL' },
  { key: 'client_name', label: 'Client Name', desc: 'Your client name' },
  { key: 'my_name', label: 'My Name', desc: 'Sender account name' },
  { key: 'preheader', label: 'Preheader', desc: 'Inbox preview snippet' },
  { key: 'unsubscribe_url', label: 'Unsubscribe URL', desc: 'Opt-out link URL' },
]

const KNOWN_VARS = [
  ...TEMPLATE_VARIABLES.map((v) => v.key),
  'subject',
]

export function runClientEmailChecks({
  subject = '',
  preheader = '',
  html = '',
  text = '',
  style = 'plain',
}: {
  subject?: string
  preheader?: string
  html?: string
  text?: string
  style?: TemplateStyle
}) {
  const warnings: string[] = []
  const combined = `${subject}\n${preheader}\n${html}\n${text}`

  const matches = combined.match(/{{([^}]+)}}/g) || []
  const unknownVars = Array.from(
    new Set(
      matches
        .map((m) => m.replace(/[{}]/g, '').trim())
        .filter((k) => k && !KNOWN_VARS.includes(k))
    )
  )
  if (unknownVars.length > 0) {
    warnings.push(`Unknown variable(s): ${unknownVars.map((v) => `{{${v}}}`).join(', ')}`)
  }

  if (!text.trim()) {
    warnings.push('Missing plain text version: recommended for mailto: and inbox compatibility.')
  }

  if (html.trim()) {
    const byteSize = new Blob([html]).size
    if (byteSize > 100 * 1024) {
      warnings.push(
        `HTML size is ${(byteSize / 1024).toFixed(1)} KB (above 100 KB; may be clipped by Gmail).`
      )
    }

    const imgs = html.match(/<img\b[^>]*>/gi) || []
    let missingAlt = 0
    let nonHttpsImg = 0
    for (const tag of imgs) {
      const altM = tag.match(/\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
      const altVal = altM ? (altM[1] ?? altM[2] ?? '').trim() : ''
      if (!altM || !altVal) missingAlt++

      const srcM = tag.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
      const srcVal = srcM ? (srcM[1] ?? srcM[2] ?? '').trim() : ''
      if (srcVal && !/^https:\/\//i.test(srcVal) && !srcVal.startsWith('{{')) {
        nonHttpsImg++
      }
    }
    if (missingAlt > 0) warnings.push(`${missingAlt} image(s) missing alt text.`)
    if (nonHttpsImg > 0) warnings.push(`${nonHttpsImg} image(s) do not use an https:// URL.`)

    const links = Array.from(html.matchAll(/<a\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>/gi))
    let nonHttpsLinks = 0
    for (const m of links) {
      const href = (m[1] ?? m[2] ?? '').trim()
      if (
        href &&
        !href.startsWith('{{') &&
        !/^https:\/\//i.test(href) &&
        !/^(mailto:|tel:|#)/i.test(href)
      ) {
        nonHttpsLinks++
      }
    }
    if (nonHttpsLinks > 0) warnings.push(`${nonHttpsLinks} link(s) do not use https://.`)

    if (
      style === 'designed_html' &&
      !html.includes('{{unsubscribe_url}}') &&
      !/unsubscribe/i.test(html)
    ) {
      warnings.push('Designed HTML template should include an {{unsubscribe_url}} opt-out link.')
    }
  }

  return warnings
}

export function buildPreviewHtml(html: string, text: string, subject = '') {
  if (html && html.trim()) return html
  const escaped = (text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>')
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${subject}</title></head><body style="margin:0;padding:24px;background:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:24px;color:#222222;"><div style="max-width:600px;">${escaped}</div></body></html>`
}

export async function downloadTemplateHtmlFile(
  templateId: string,
  slugOrName: string,
  prospectId?: string
) {
  const params: Record<string, string> = {}
  if (prospectId) params.prospect = prospectId
  const res = await api.get(`/templates/${templateId}/download`, {
    params,
    responseType: 'blob',
  })
  const blob = new Blob([res.data], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const safeName = (slugOrName || 'email-template')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/(^-|-$)/g, '')
  a.href = url
  a.download = `${safeName || 'email-template'}.html`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function formatSimpleHtml(rawHtml: string): string {
  const tokens = rawHtml
    .replace(/>\s+</g, '>\n<')
    .split('\n')
  let indent = 0
  const lines: string[] = []
  for (const rawLine of tokens) {
    const line = rawLine.trim()
    if (!line) continue
    if (/^<\//.test(line)) {
      indent = Math.max(0, indent - 1)
    }
    lines.push(`${'  '.repeat(indent)}${line}`)
    if (
      /^<[^!/][^>]*>$/.test(line) &&
      !/\/>$/.test(line) &&
      !/^<(meta|link|br|hr|img|input)\b/i.test(line) &&
      !/<\/[^>]+>$/.test(line)
    ) {
      indent++
    }
  }
  return lines.join('\n')
}
