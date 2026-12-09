export interface WorkerRow {
  _id: string
  cells: Record<string, string>
}

export interface ColumnProfileStats {
  total: number
  filled: number
  empty: number
  unique: number
  duplicates: number
  topValues: Array<{ value: string; count: number; pct: number }>
}

export interface FuzzyDuplicateMatch {
  rowId: string
  value: string
  matchedWithId: string
  matchedWithValue: string
  similarity: number
  reason: 'root_domain' | 'fuzzy_match'
}

export function normalizeDomainHost(raw: string): string {
  if (!raw || typeof raw !== 'string') return ''
  let v = raw.trim().toLowerCase()
  if (!v) return ''
  v = v.replace(/^https?:\/\//i, '').replace(/^www\./i, '')
  v = v.split('/')[0].split('?')[0].split('#')[0].trim()
  return v.includes('.') && v.length >= 3 ? v : ''
}

export function getRegistrableBase(host: string): string {
  const parts = host.split('.').filter(Boolean)
  if (parts.length <= 2) return parts[0] || host
  // Handle common 2-level TLDs like co.uk, com.au
  const lastTwo = parts.slice(-2).join('.')
  if (/^(co|com|org|net|gov|edu)\.[a-z]{2}$/.test(lastTwo) && parts.length >= 3) {
    return parts[parts.length - 3]
  }
  return parts[parts.length - 2]
}

export function levenshteinSimilarity(a: string, b: string): number {
  if (a === b) return 1
  if (!a || !b) return 0
  const maxLen = Math.max(a.length, b.length)
  if (maxLen === 0) return 1

  const prev = new Array(b.length + 1)
  const curr = new Array(b.length + 1)
  for (let j = 0; j <= b.length; j++) prev[j] = j

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost)
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j]
  }

  return 1 - prev[b.length] / maxLen
}

export function computeColumnProfile(
  rows: WorkerRow[],
  colId: string,
  colName?: string
): ColumnProfileStats {
  const freq = new Map<string, number>()
  let filled = 0
  let empty = 0

  for (const r of rows) {
    const raw =
      r.cells?.[colId] ?? (colName ? r.cells?.[colName] : undefined) ?? ''
    const val = String(raw).trim()
    if (!val) {
      empty++
    } else {
      filled++
      freq.set(val, (freq.get(val) || 0) + 1)
    }
  }

  const unique = freq.size
  const duplicates = Math.max(0, filled - unique)
  const topValues = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([value, count]) => ({
      value,
      count,
      pct: filled > 0 ? Math.round((count / filled) * 1000) / 10 : 0,
    }))

  return {
    total: rows.length,
    filled,
    empty,
    unique,
    duplicates,
    topValues,
  }
}

export function detectFuzzyDuplicates(
  rows: WorkerRow[],
  colId: string,
  colName?: string,
  threshold = 0.85
): FuzzyDuplicateMatch[] {
  const matches: FuzzyDuplicateMatch[] = []
  const seenHosts = new Map<string, { id: string; value: string; core: string }>()
  const seenCores: Array<{ id: string; value: string; core: string }> = []

  for (const r of rows) {
    const raw = String(
      r.cells?.[colId] ?? (colName ? r.cells?.[colName] : undefined) ?? ''
    ).trim()
    if (!raw) continue

    const host = normalizeDomainHost(raw) || raw.toLowerCase()
    const base = normalizeDomainHost(raw) ? getRegistrableBase(host) : host
    const compactCore = base.replace(/[-_.\s]/g, '')

    // Exact normalized host match (e.g. https://www.a.com/x vs a.com)
    const exactHost = seenHosts.get(host)
    if (exactHost) {
      matches.push({
        rowId: r._id,
        value: raw,
        matchedWithId: exactHost.id,
        matchedWithValue: exactHost.value,
        similarity: 1,
        reason: 'root_domain',
      })
      continue
    }

    // Subdomain / punctuation / near-typo fuzzy match
    let matched: { entry: { id: string; value: string; core: string }; sim: number; reason: 'root_domain' | 'fuzzy_match' } | null =
      null

    for (const prev of seenCores) {
      if (!compactCore || !prev.core) continue
      if (compactCore === prev.core) {
        matched = { entry: prev, sim: 0.96, reason: 'root_domain' }
        break
      }
      if (Math.abs(compactCore.length - prev.core.length) <= 2 && compactCore.length >= 4) {
        const sim = levenshteinSimilarity(compactCore, prev.core)
        if (sim >= threshold) {
          matched = { entry: prev, sim: Math.round(sim * 100) / 100, reason: 'fuzzy_match' }
          break
        }
      }
    }

    if (matched) {
      matches.push({
        rowId: r._id,
        value: raw,
        matchedWithId: matched.entry.id,
        matchedWithValue: matched.entry.value,
        similarity: matched.sim,
        reason: matched.reason,
      })
    } else {
      const entry = { id: r._id, value: raw, core: compactCore }
      seenHosts.set(host, entry)
      seenCores.push(entry)
    }
  }

  return matches
}

// Web Worker message handler (only runs inside DedicatedWorkerGlobalScope)
if (typeof self !== 'undefined' && typeof (self as any).postMessage === 'function' && typeof window === 'undefined') {
  self.onmessage = (event: MessageEvent) => {
    const { requestId, action, payload } = event.data || {}
    try {
      if (action === 'profile') {
        const stats = computeColumnProfile(payload.rows, payload.colId, payload.colName)
        ;(self as any).postMessage({ requestId, ok: true, data: stats })
      } else if (action === 'fuzzy_dedup') {
        const matches = detectFuzzyDuplicates(
          payload.rows,
          payload.colId,
          payload.colName,
          payload.threshold ?? 0.85
        )
        ;(self as any).postMessage({ requestId, ok: true, data: matches })
      }
    } catch (err: any) {
      ;(self as any).postMessage({
        requestId,
        ok: false,
        error: err?.message || 'Worker error',
      })
    }
  }
}
