import { useState, useRef, useEffect, useMemo, type ChangeEvent, type FormEvent } from 'react'
import {
  Upload,
  Plus,
  Trash2,
  Copy,
  Download,
  RotateCcw,
  Sparkles,
  Search,
  Check,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  X,
  FileSpreadsheet,
  ArrowRight,
  Send,
  Loader2,
  History,
  Undo2,
  Redo2,
  Replace,
  Wand2,
  ExternalLink,
  BarChart3,
  Bookmark,
  Filter,
} from 'lucide-react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as XLSX from 'xlsx'
import api from '../../api/client'
import {
  computeColumnProfile,
  detectFuzzyDuplicates,
  type ColumnProfileStats,
  type FuzzyDuplicateMatch,
} from '../../workers/cleaningWorker'

// ─── Utilities ───────────────────────────────────────────────────────────────

/**
 * Client-side normalizeDomain: strips protocol, www, paths and returns
 * a clean root domain (e.g. "https://www.example.com/page" → "example.com").
 * Mirrors the server-side util so cleaning ops work without an API round-trip.
 */
function normalizeDomain(raw: string): string {
  if (!raw || typeof raw !== 'string') return ''
  let v = raw.trim()
  if (!v) return ''
  // Strip protocol
  v = v.replace(/^https?:\/\//i, '')
  // Strip www.
  v = v.replace(/^www\./i, '')
  // Keep only the host part (drop path, query, hash)
  v = v.split('/')[0].split('?')[0].split('#')[0].toLowerCase().trim()
  // Basic validity check
  if (!v.includes('.') || v.length < 3) return ''
  return v
}

// ─── Types ───────────────────────────────────────────────────────────────────

export interface DatasetColumn {
  id: string
  name: string
  type: 'text' | 'number' | 'date'
  order: number
  hidden: boolean
}

export interface DatasetStep {
  label: string
  operation?: any
  rowsAffected: number
  at: string
  byAI?: boolean
}

export interface Dataset {
  _id: string
  name: string
  originalFileName: string
  sheetName: string
  columns: DatasetColumn[]
  rowCount: number
  status: 'uploading' | 'ready' | 'sent'
  steps: DatasetStep[]
  sentToCampaign?: {
    _id: string
    name: string
  }
  lastSentAt?: string
  updatedAt: string
}

export interface DatasetRowData {
  _id: string
  index: number
  cells: Record<string, string>
  original: Record<string, string>
  isDeleted: boolean
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function DataCleaningWorkspace({
  onProspectsUpdated,
  initialDatasetId = null,
}: {
  onProspectsUpdated: () => void
  initialDatasetId?: string | null
}) {
  const queryClient = useQueryClient()
  const [activeDatasetId, setActiveDatasetId] = useState<string | null>(initialDatasetId)
  const [showUploadModal, setShowUploadModal] = useState(false)

  // Sync if initialDatasetId changes
  useEffect(() => {
    if (initialDatasetId) {
      setActiveDatasetId(initialDatasetId)
    }
  }, [initialDatasetId])

  // Fetch datasets list
  const { data: datasets = [], isLoading } = useQuery({
    queryKey: ['datasets-list'],
    queryFn: async () => {
      const res = await api.get('/datasets')
      return res.data.data.datasets as Dataset[]
    },
  })

  const activeDataset = datasets.find((d) => d._id === activeDatasetId) || null

  return (
    <div className="space-y-5">
      {!activeDataset ? (
        // ── View 1: Datasets List ──
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4 flex-wrap bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Data Cleaning Workspaces</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload raw scraped lists, CSVs, or Excel files without any template. Clean with AI and one-click tools before pushing to outreach.
              </p>
            </div>
            <button
              onClick={() => setShowUploadModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-medium rounded-xl transition-colors shadow-xs cursor-pointer"
            >
              <Upload size={14} /> Upload Raw File (No Template)
            </button>
          </div>

          {isLoading ? (
            <div className="bg-white rounded-xl border border-gray-200 p-12 text-center shadow-sm">
              <Loader2 className="animate-spin text-indigo-600 mx-auto mb-2" size={24} />
              <p className="text-sm text-gray-500">Loading datasets…</p>
            </div>
          ) : datasets.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-14 text-center shadow-sm">
              <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <FileSpreadsheet className="text-indigo-600" size={26} />
              </div>
              <h4 className="text-base font-semibold text-gray-900 mb-1">No datasets in cleaning</h4>
              <p className="text-sm text-gray-500 max-w-md mx-auto mb-5">
                Have a raw file from Apollo, Hunter, Ahrefs, or Google Sheets? Upload it here in any format to clean headers, emails, and domains with AI.
              </p>
              <button
                onClick={() => setShowUploadModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 transition-colors shadow-sm cursor-pointer"
              >
                <Upload size={15} /> Upload Dataset
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {datasets.map((dataset) => (
                <div
                  key={dataset._id}
                  className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
                          <FileSpreadsheet size={20} />
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-900 text-sm truncate max-w-[180px]" title={dataset.name}>
                            {dataset.name}
                          </h4>
                          <p className="text-[11px] text-gray-400 truncate max-w-[180px]">{dataset.originalFileName}</p>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          dataset.status === 'sent'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {dataset.status === 'sent' ? 'Sent to Outreach' : 'In Cleaning'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-gray-100 text-xs text-gray-600">
                      <div>
                        <span className="text-gray-400 block text-[10px] uppercase">Rows</span>
                        <span className="font-medium">{dataset.rowCount.toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-gray-400 block text-[10px] uppercase">Columns</span>
                        <span className="font-medium">{dataset.columns?.length || 0}</span>
                      </div>
                    </div>

                    {dataset.steps && dataset.steps.length > 0 && (
                      <p className="text-[11px] text-gray-500 mt-2 truncate">
                        Last: {dataset.steps[dataset.steps.length - 1].label}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between">
                    <button
                      onClick={() => setActiveDatasetId(dataset._id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-medium hover:bg-indigo-700 transition-colors cursor-pointer"
                    >
                      Open Grid <ArrowRight size={13} />
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={async () => {
                          if (window.confirm(`Delete dataset "${dataset.name}"?`)) {
                            await api.delete(`/datasets/${dataset._id}`)
                            queryClient.invalidateQueries({ queryKey: ['datasets-list'] })
                          }
                        }}
                        className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                        title="Delete dataset"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        // ── View 2: Excel-Like Grid Workspace ──
        <DatasetGrid
          dataset={activeDataset}
          onBack={() => setActiveDatasetId(null)}
          onProspectsUpdated={onProspectsUpdated}
        />
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <UploadDatasetModal
          onClose={() => setShowUploadModal(false)}
          onSuccess={(newId) => {
            setShowUploadModal(false)
            queryClient.invalidateQueries({ queryKey: ['datasets-list'] })
            setActiveDatasetId(newId)
          }}
        />
      )}
    </div>
  )
}

// ─── Dataset Grid Component ──────────────────────────────────────────────────

function DatasetGrid({
  dataset,
  onBack,
  onProspectsUpdated,
}: {
  dataset: Dataset
  onBack: () => void
  onProspectsUpdated: () => void
}) {
  const queryClient = useQueryClient()
  const [rows, setRows] = useState<DatasetRowData[]>([])
  const [columns, setColumns] = useState<DatasetColumn[]>(dataset.columns || [])
  const [loadingRows, setLoadingRows] = useState(true)

  // Clean / Grid States
  const [search, setSearch] = useState('')
  const [selectedColumnId, setSelectedColumnId] = useState<string>(dataset.columns[0]?.id || '')
  const [commandInput, setCommandInput] = useState('')
  const [commandLoading, setCommandLoading] = useState(false)
  const [applyingAI, setApplyingAI] = useState(false)
  const [commandPreview, setCommandPreview] = useState<any | null>(null)
  const [aiStatusMessage, setAiStatusMessage] = useState<string | null>(null)
  const [editingCell, setEditingCell] = useState<{ rowId: string; colId: string; val: string } | null>(null)

  // Helper: safely get cell value regardless of column ID casing or naming
  const getCellValue = (r: DatasetRowData, colId: string, colName?: string): string => {
    if (!r || !r.cells) return ''
    if (r.cells[colId] !== undefined) return String(r.cells[colId] ?? '')
    if (colName && r.cells[colName] !== undefined) return String(r.cells[colName] ?? '')
    const targetCol = columns.find((c) => c.id === colId)
    const nameToMatch = colName || targetCol?.name
    const lowerColId = colId.toLowerCase()
    for (const [k, v] of Object.entries(r.cells)) {
      if (k.toLowerCase() === lowerColId || (nameToMatch && k.toLowerCase() === nameToMatch.toLowerCase())) {
        return String(v ?? '')
      }
    }
    return ''
  }

  // Resolve any column identifier (col.id, col.name, or case-insensitive) to actual col.id
  const resolveColId = (idOrName?: string): string => {
    if (!idOrName) return selectedColumnId || columns[0]?.id || ''
    const clean = String(idOrName).trim()
    const exact = columns.find((c) => c.id === clean)
    if (exact) return exact.id
    const byName = columns.find((c) => c.name.toLowerCase() === clean.toLowerCase())
    if (byName) return byName.id
    const partial = columns.find(
      (c) =>
        c.name.toLowerCase().includes(clean.toLowerCase()) ||
        c.id.toLowerCase().includes(clean.toLowerCase())
    )
    return partial ? partial.id : clean
  }

  // Undo / Redo history stack (up to 50 states)
  const [history, setHistory] = useState<DatasetRowData[][]>([])
  const [future, setFuture] = useState<DatasetRowData[][]>([])

  // Drawers & Modals
  const [showSteps, setShowSteps] = useState(false)
  const [showSendModal, setShowSendModal] = useState(false)
  const [showFindReplace, setShowFindReplace] = useState(false)
  const [findText, setFindText] = useState('')
  const [replaceText, setReplaceText] = useState('')

  // Saved Column Filters
  type FilterOp = 'all' | 'contains' | 'equals' | 'is_empty' | 'not_empty' | 'starts_with'
  interface SavedFilter {
    id: string
    name: string
    colId: string
    op: FilterOp
    value: string
  }
  const [showFilterBar, setShowFilterBar] = useState(false)
  const [filterColId, setFilterColId] = useState<string>(dataset.columns[0]?.id || '')
  const [filterOp, setFilterOp] = useState<FilterOp>('all')
  const [filterValue, setFilterValue] = useState('')
  const [newFilterName, setNewFilterName] = useState('')
  const [savedFilters, setSavedFilters] = useState<SavedFilter[]>(() => {
    try {
      const raw = localStorage.getItem(`cleaning_saved_filters_${dataset._id}`)
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })

  // Column Stats & Fuzzy Dedup (via Web Worker)
  const [showStatsDrawer, setShowStatsDrawer] = useState(false)
  const [columnStats, setColumnStats] = useState<ColumnProfileStats | null>(null)
  const [statsLoading, setStatsLoading] = useState(false)
  const [showFuzzyModal, setShowFuzzyModal] = useState(false)
  const [fuzzyMatches, setFuzzyMatches] = useState<FuzzyDuplicateMatch[]>([])
  const [fuzzyLoading, setFuzzyLoading] = useState(false)

  // Virtualization Refs & Viewport Tracking
  const gridScrollRef = useRef<HTMLDivElement>(null)
  const [scrollTop, setScrollTop] = useState(0)
  const [viewportHeight, setViewportHeight] = useState(520)
  const workerRef = useRef<Worker | null>(null)

  useEffect(() => {
    const el = gridScrollRef.current
    if (!el) return
    const updateHeight = () => setViewportHeight(el.clientHeight || 520)
    updateHeight()
    const observer = new ResizeObserver(updateHeight)
    observer.observe(el)
    return () => observer.disconnect()
  }, [loadingRows])

  useEffect(() => {
    return () => {
      workerRef.current?.terminate()
      workerRef.current = null
    }
  }, [])

  const runCleaningWorker = <T,>(action: 'profile' | 'fuzzy_dedup', payload: any): Promise<T> => {
    return new Promise((resolve) => {
      const fallback = () => {
        if (action === 'profile') {
          resolve(computeColumnProfile(payload.rows, payload.colId, payload.colName) as T)
        } else {
          resolve(
            detectFuzzyDuplicates(
              payload.rows,
              payload.colId,
              payload.colName,
              payload.threshold ?? 0.85
            ) as T
          )
        }
      }

      if (typeof Worker === 'undefined') {
        return fallback()
      }

      try {
        if (!workerRef.current) {
          workerRef.current = new Worker(
            new URL('../../workers/cleaningWorker.ts', import.meta.url),
            { type: 'module' }
          )
        }
        const worker = workerRef.current
        const requestId = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
        const onMessage = (ev: MessageEvent) => {
          if (ev.data?.requestId !== requestId) return
          worker.removeEventListener('message', onMessage)
          worker.removeEventListener('error', onError)
          if (ev.data?.ok) resolve(ev.data.data as T)
          else fallback()
        }
        const onError = () => {
          worker.removeEventListener('message', onMessage)
          worker.removeEventListener('error', onError)
          fallback()
        }
        worker.addEventListener('message', onMessage)
        worker.addEventListener('error', onError)
        worker.postMessage({ requestId, action, payload })
      } catch {
        fallback()
      }
    })
  }

  // Load rows from backend
  useEffect(() => {
    let isMounted = true
    const fetchRows = async () => {
      setLoadingRows(true)
      try {
        const res = await api.get(`/datasets/${dataset._id}/rows`)
        if (isMounted && res.data.success) {
          setRows(res.data.data.rows)
          setHistory([])
          setFuture([])
        }
      } catch (err) {
        console.error('Failed to load dataset rows', err)
      } finally {
        if (isMounted) setLoadingRows(false)
      }
    }
    fetchRows()
    return () => {
      isMounted = false
    }
  }, [dataset._id])

  // Save changes helper with undo tracking and deletedRowIds support
  const applyRowChanges = async (newRows: DatasetRowData[], stepLabel: string) => {
    // Push current to history (max 50)
    setHistory((prev) => [...prev.slice(-49), rows])
    setFuture([])
    setRows(newRows)

    // Save batch to server in background
    try {
      const currentIds = new Set(rows.map((r) => r._id))
      const newIds = new Set(newRows.map((r) => r._id))
      const deletedRowIds = Array.from(currentIds).filter((id) => !newIds.has(id))
      const updatedRows = newRows.map((r) => ({ _id: r._id, cells: r.cells }))

      await api.patch(`/datasets/${dataset._id}/rows`, {
        updatedRows,
        deletedRowIds,
        stepLabel,
      })
      queryClient.invalidateQueries({ queryKey: ['datasets-list'] })
    } catch (err) {
      console.error('Failed to auto-save dataset changes', err)
    }
  }

  // Undo / Redo
  const handleUndo = () => {
    if (history.length === 0) return
    const prev = history[history.length - 1]
    setFuture((f) => [rows, ...f])
    setHistory((h) => h.slice(0, -1))
    setRows(prev)
  }

  const handleRedo = () => {
    if (future.length === 0) return
    const next = future[0]
    setHistory((h) => [...h, rows])
    setFuture((f) => f.slice(1))
    setRows(next)
  }

  // Helper: safely set a cell value on both col.id and col.name aliases
  const setRowCell = (cells: Record<string, any>, colId: string, val: string) => {
    cells[colId] = val
    const col = columns.find((c) => c.id === colId)
    if (col?.name) cells[col.name] = val
  }

  // Helper: safely delete a cell value on both col.id and col.name aliases
  const deleteRowCell = (cells: Record<string, any>, colId: string) => {
    delete cells[colId]
    const col = columns.find((c) => c.id === colId)
    if (col?.name) delete cells[col.name]
  }

  // Cell editing
  const handleCellChange = (rowId: string, colId: string, value: string) => {
    const col = columns.find((c) => c.id === colId)
    const updated = rows.map((r) => {
      if (r._id === rowId) {
        const newCells = { ...r.cells, [colId]: value }
        if (col?.name) newCells[col.name] = value
        return { ...r, cells: newCells }
      }
      return r
    })
    applyRowChanges(updated, 'Edited cell')
  }

  // ── Rule-Based Cleaning Actions ──

  const handleTrimWhitespace = () => {
    const updated = rows.map((r) => {
      const newCells = { ...r.cells }
      columns.forEach((c) => {
        const val = getCellValue(r, c.id, c.name)
        const trimmed = val.trim().replace(/\s+/g, ' ')
        newCells[c.id] = trimmed
        if (c.name) newCells[c.name] = trimmed
      })
      return { ...r, cells: newCells }
    })
    applyRowChanges(updated, 'Trimmed whitespace across all columns')
    setAiStatusMessage('Trimmed whitespace across all columns.')
    setTimeout(() => setAiStatusMessage(null), 4000)
  }

  const handleChangeCase = (mode: 'lower' | 'upper' | 'title') => {
    if (!selectedColumnId) return
    const col = columns.find((c) => c.id === selectedColumnId)
    const colName = col?.name || 'column'
    let count = 0
    const updated = rows.map((r) => {
      const val = getCellValue(r, selectedColumnId, col?.name)
      let res = val
      if (mode === 'lower') res = val.toLowerCase()
      if (mode === 'upper') res = val.toUpperCase()
      if (mode === 'title') {
        res = val.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.substr(1).toLowerCase())
      }
      if (res !== val) count++
      const newCells = { ...r.cells, [selectedColumnId]: res }
      if (col?.name) newCells[col.name] = res
      return { ...r, cells: newCells }
    })
    applyRowChanges(updated, `Changed case of "${colName}" to ${mode}`)
    setAiStatusMessage(`Changed case of "${colName}" to ${mode} (${count} cells updated).`)
    setTimeout(() => setAiStatusMessage(null), 4000)
  }

  const handleExtractDomain = () => {
    if (!selectedColumnId) return
    const col = columns.find((c) => c.id === selectedColumnId)
    const colName = col?.name || 'column'
    let count = 0
    const updated = rows.map((r) => {
      const val = getCellValue(r, selectedColumnId, col?.name)
      const domain = normalizeDomain(val)
      if (domain && domain !== val) count++
      const res = domain || val
      const newCells = { ...r.cells, [selectedColumnId]: res }
      if (col?.name) newCells[col.name] = res
      return { ...r, cells: newCells }
    })
    applyRowChanges(updated, `Extracted domain in "${colName}" (${count} normalized)`)
    setAiStatusMessage(`Extracted domains in "${colName}" (${count} normalized).`)
    setTimeout(() => setAiStatusMessage(null), 4000)
  }

  const handleRemoveDuplicates = () => {
    if (!selectedColumnId) return
    const col = columns.find((c) => c.id === selectedColumnId)
    const colName = col?.name || 'column'
    const seen = new Set<string>()
    const remaining: DatasetRowData[] = []
    let removed = 0

    rows.forEach((r) => {
      const val = getCellValue(r, selectedColumnId, col?.name).trim().toLowerCase()
      if (!val) {
        remaining.push(r)
      } else if (!seen.has(val)) {
        seen.add(val)
        remaining.push(r)
      } else {
        removed++
      }
    })

    if (removed === 0) {
      alert(`No duplicate rows found based on column "${colName}".`)
      return
    }

    applyRowChanges(remaining, `Removed ${removed} duplicates in "${colName}"`)
    setAiStatusMessage(`Removed ${removed} duplicates based on "${colName}".`)
    setTimeout(() => setAiStatusMessage(null), 4000)
  }

  const handleDeleteEmptyRows = () => {
    if (!selectedColumnId) return
    const col = columns.find((c) => c.id === selectedColumnId)
    const colName = col?.name || 'column'
    const remaining = rows.filter((r) => getCellValue(r, selectedColumnId, col?.name).trim().length > 0)
    const count = rows.length - remaining.length

    if (count === 0) {
      alert(`No empty rows found in column "${colName}".`)
      return
    }

    applyRowChanges(remaining, `Deleted ${count} rows where "${colName}" was empty`)
    setAiStatusMessage(`Deleted ${count} rows where "${colName}" was empty.`)
    setTimeout(() => setAiStatusMessage(null), 4000)
  }

  const handleFixEmailTypos = () => {
    if (!selectedColumnId) return
    const col = columns.find((c) => c.id === selectedColumnId)
    const colName = col?.name || 'column'
    const typos: Record<string, string> = {
      '@gmial.com': '@gmail.com',
      '@gmai.com': '@gmail.com',
      '@gamil.com': '@gmail.com',
      '@hotmial.com': '@hotmail.com',
      '@yaho.com': '@yahoo.com',
    }
    let fixed = 0
    const updated = rows.map((r) => {
      let val = getCellValue(r, selectedColumnId, col?.name).toLowerCase().trim()
      for (const [bad, good] of Object.entries(typos)) {
        if (val.includes(bad)) {
          val = val.replace(bad, good)
          fixed++
        }
      }
      const newCells = { ...r.cells, [selectedColumnId]: val }
      if (col?.name) newCells[col.name] = val
      return { ...r, cells: newCells }
    })
    if (fixed === 0) {
      alert(`No common email typos found in column "${colName}".`)
      return
    }
    applyRowChanges(updated, `Fixed ${fixed} common email typos in "${colName}"`)
    setAiStatusMessage(`Fixed ${fixed} common email typos in "${colName}".`)
    setTimeout(() => setAiStatusMessage(null), 4000)
  }

  const handleResetToOriginal = async () => {
    if (!window.confirm('Reset dataset to original uploaded version? All edits will be reverted.')) return
    try {
      const res = await api.post(`/datasets/${dataset._id}/reset`)
      if (res.data.success) {
        const rowsRes = await api.get(`/datasets/${dataset._id}/rows`)
        setRows(rowsRes.data.data.rows)
        setHistory([])
        setFuture([])
        alert('Dataset reset to original state.')
      }
    } catch (err) {
      alert('Failed to reset dataset.')
    }
  }

  // Find & Replace
  const handleFindReplaceSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!findText) return
    const col = columns.find((c) => c.id === selectedColumnId)
    const colName = col?.name || 'column'
    let count = 0
    const updated = rows.map((r) => {
      const val = getCellValue(r, selectedColumnId, col?.name)
      if (val.includes(findText)) {
        count++
        const replaced = val.replaceAll(findText, replaceText)
        const newCells = { ...r.cells }
        setRowCell(newCells, selectedColumnId, replaced)
        return {
          ...r,
          cells: newCells,
        }
      }
      return r
    })
    applyRowChanges(updated, `Replaced "${findText}" with "${replaceText}" in "${colName}" (${count} cells)`)
    setAiStatusMessage(`Replaced "${findText}" with "${replaceText}" in "${colName}" (${count} cells).`)
    setTimeout(() => setAiStatusMessage(null), 4000)
    setShowFindReplace(false)
    setFindText('')
    setReplaceText('')
  }

  // Export state
  const [exporting, setExporting] = useState(false)

  // Direct, reliable authenticated export with instant XLSX/CSV fallback
  const handleExport = async (format: 'xlsx' | 'csv') => {
    setExporting(true)
    try {
      const res = await api.get(`/datasets/${dataset._id}/export?format=${format}`, {
        responseType: 'blob',
      })
      const blob = new Blob([res.data], {
        type:
          format === 'xlsx'
            ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            : 'text/csv',
      })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${dataset.name.replace(/[^a-zA-Z0-9_-]/g, '_')}.${format}`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (err) {
      // Direct client-side export fallback using SheetJS
      const activeColumns = columns.filter((c) => !c.hidden)
      const sheetData = rows.map((r) => {
        const rowObj: Record<string, string> = {}
        activeColumns.forEach((c) => {
          rowObj[c.name] = getCellValue(r, c.id, c.name)
        })
        return rowObj
      })
      const ws = XLSX.utils.json_to_sheet(sheetData)
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'CleanedData')
      XLSX.writeFile(wb, `${dataset.name.replace(/[^a-zA-Z0-9_-]/g, '_')}.${format}`)
    } finally {
      setExporting(false)
    }
  }

  // ── AI Plain-Language Command ──

  const handleAICommandSubmit = async (e: FormEvent, autoApply = false) => {
    e.preventDefault()
    if (!commandInput.trim()) return

    setCommandLoading(true)
    try {
      const sampleRows = rows.slice(0, 5).map((r) => ({
        _id: r._id,
        cells: r.cells,
      }))

      const res = await api.post('/ai/clean/command', {
        command: commandInput.trim(),
        columns,
        sampleRows,
        selectedColumnId,
      })

      if (res.data.success && res.data.data.operations) {
        if (autoApply) {
          await executeOperations(res.data.data.operations, commandInput.trim())
        } else {
          setCommandPreview({
            command: commandInput.trim(),
            explanation: res.data.data.explanation,
            operations: res.data.data.operations,
          })
        }
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Could not interpret command.')
    } finally {
      setCommandLoading(false)
    }
  }

  // Execute an array of planned operations
  const executeOperations = async (ops: any[], commandText: string) => {
    setApplyingAI(true)
    let currentRows = [...rows]

    try {
      for (const op of ops) {
        if (op.type === 'trim') {
          const targetCols = (op.columns?.length ? op.columns : columns.map((c) => c.id)).map(resolveColId)
          currentRows = currentRows.map((r) => {
            const cells = { ...r.cells }
            targetCols.forEach((cId: string) => {
              const val = getCellValue(r, cId)
              setRowCell(cells, cId, val.trim().replace(/\s+/g, ' '))
            })
            return { ...r, cells }
          })
        } else if (op.type === 'change_case') {
          const targetCols = (op.columns?.length ? op.columns : columns.map((c) => c.id)).map(resolveColId)
          currentRows = currentRows.map((r) => {
            const cells = { ...r.cells }
            targetCols.forEach((cId: string) => {
              const val = getCellValue(r, cId)
              const res =
                op.mode === 'lower'
                  ? val.toLowerCase()
                  : op.mode === 'upper'
                  ? val.toUpperCase()
                  : val.replace(/\w\S*/g, (w: string) => w.charAt(0).toUpperCase() + w.substr(1).toLowerCase())
              setRowCell(cells, cId, res)
            })
            return { ...r, cells }
          })
        } else if (op.type === 'delete_rows') {
          currentRows = currentRows.filter((r) => {
            let keep = true
            ;(op.where || []).forEach((cond: any) => {
              const condColId = resolveColId(cond.column)
              const rawVal = getCellValue(r, condColId).trim()
              const val = rawVal.toLowerCase()
              const condVal = String(cond.value ?? '').trim().toLowerCase()
              const numVal = parseFloat(rawVal)
              const condNum = parseFloat(String(cond.value ?? ''))

              if (cond.op === 'is_empty' && rawVal.length === 0) keep = false
              if (cond.op === 'not_empty' && rawVal.length > 0) keep = false
              if (cond.op === 'equals' && val === condVal) keep = false
              if (cond.op === 'not_equals' && val !== condVal) keep = false
              if (cond.op === 'contains' && val.includes(condVal)) keep = false
              if (cond.op === 'does_not_contain' && !val.includes(condVal)) keep = false
              if (cond.op === 'starts_with' && val.startsWith(condVal)) keep = false
              if (cond.op === 'ends_with' && val.endsWith(condVal)) keep = false
              if ((cond.op === 'lt' || cond.op === 'less_than') && !isNaN(numVal) && !isNaN(condNum) && numVal < condNum) keep = false
              if ((cond.op === 'gt' || cond.op === 'greater_than') && !isNaN(numVal) && !isNaN(condNum) && numVal > condNum) keep = false
              if ((cond.op === 'lte' || cond.op === 'less_than_or_equal') && !isNaN(numVal) && !isNaN(condNum) && numVal <= condNum) keep = false
              if ((cond.op === 'gte' || cond.op === 'greater_than_or_equal') && !isNaN(numVal) && !isNaN(condNum) && numVal >= condNum) keep = false
            })
            return keep
          })
        } else if (op.type === 'keep_rows') {
          currentRows = currentRows.filter((r) => {
            let matchAll = true
            ;(op.where || []).forEach((cond: any) => {
              const condColId = resolveColId(cond.column)
              const rawVal = getCellValue(r, condColId).trim()
              const val = rawVal.toLowerCase()
              const condVal = String(cond.value ?? '').trim().toLowerCase()
              const numVal = parseFloat(rawVal)
              const condNum = parseFloat(String(cond.value ?? ''))

              if (cond.op === 'is_empty' && rawVal.length !== 0) matchAll = false
              if (cond.op === 'not_empty' && rawVal.length === 0) matchAll = false
              if (cond.op === 'equals' && val !== condVal) matchAll = false
              if (cond.op === 'not_equals' && val === condVal) matchAll = false
              if (cond.op === 'contains' && !val.includes(condVal)) matchAll = false
              if (cond.op === 'does_not_contain' && val.includes(condVal)) matchAll = false
              if (cond.op === 'starts_with' && !val.startsWith(condVal)) matchAll = false
              if (cond.op === 'ends_with' && !val.endsWith(condVal)) matchAll = false
              if ((cond.op === 'lt' || cond.op === 'less_than') && (isNaN(numVal) || isNaN(condNum) || numVal >= condNum)) matchAll = false
              if ((cond.op === 'gt' || cond.op === 'greater_than') && (isNaN(numVal) || isNaN(condNum) || numVal <= condNum)) matchAll = false
              if ((cond.op === 'lte' || cond.op === 'less_than_or_equal') && (isNaN(numVal) || isNaN(condNum) || numVal > condNum)) matchAll = false
              if ((cond.op === 'gte' || cond.op === 'greater_than_or_equal') && (isNaN(numVal) || isNaN(condNum) || numVal < condNum)) matchAll = false
            })
            return matchAll
          })
        } else if (op.type === 'rename_column') {
          const colId = resolveColId(op.column || selectedColumnId)
          const newName = String(op.newName || '').trim()
          if (newName) {
            const updatedColumns = columns.map((c) => (c.id === colId ? { ...c, name: newName } : c))
            setColumns(updatedColumns)
            api.patch(`/datasets/${dataset._id}/columns`, { columns: updatedColumns }).catch(console.error)
          }
        } else if (op.type === 'format_pattern') {
          const targetCols = (op.columns?.length ? op.columns : [op.column || selectedColumnId || columns[0]?.id]).map(resolveColId)
          currentRows = currentRows.map((r) => {
            const cells = { ...r.cells }
            targetCols.forEach((cId: string) => {
              let val = getCellValue(r, cId)
              if (op.pattern === 'digits_only') {
                val = val.replace(/\D/g, '')
              } else if (op.pattern === 'clean_number') {
                val = val.replace(/[^0-9.-]/g, '').trim()
              } else if (op.pattern === 'clean_phone') {
                val = val.replace(/[^0-9+]/g, '').trim()
              } else if (op.pattern === 'remove_symbols') {
                val = val.replace(/[^\w\s]/gi, '').replace(/\s+/g, ' ').trim()
              } else if (op.pattern === 'clean_url') {
                val = normalizeDomain(val)
              }
              setRowCell(cells, cId, val)
            })
            return { ...r, cells }
          })
        } else if (op.type === 'row_transform') {
          const targetColId = resolveColId(op.targetColumn || selectedColumnId || columns[0]?.id)
          const expr = String(op.expression || '').trim()
          if (expr) {
            try {
              const evalFn = new Function('row', 'col', 'normalizeDomain', `
                try {
                  ${columns.map((c) => `const ${c.id.replace(/[^a-zA-Z0-9_$]/g, '_')} = row['${c.id}'] ?? row['${c.name}'] ?? '';`).join('\n')}
                  return (${expr});
                } catch(e) {
                  return row['${targetColId}'] ?? '';
                }
              `)

              currentRows = currentRows.map((r) => {
                const rowScope: Record<string, string> = {}
                columns.forEach((c) => {
                  rowScope[c.id] = getCellValue(r, c.id, c.name)
                  rowScope[c.name] = getCellValue(r, c.id, c.name)
                })
                const computed = evalFn(rowScope, targetColId, normalizeDomain)
                const cells = { ...r.cells }
                setRowCell(cells, targetColId, computed !== undefined && computed !== null ? String(computed) : '')
                return {
                  ...r,
                  cells,
                }
              })
            } catch (evalErr) {
              console.error('row_transform evaluation error:', evalErr)
            }
          }
        } else if (op.type === 'remove_duplicates') {
          const targetCols = (op.columns?.length ? op.columns : [selectedColumnId || columns[0]?.id]).map(resolveColId)
          const seen = new Set<string>()
          const remaining: DatasetRowData[] = []
          for (const r of currentRows) {
            const key = targetCols.map((cId) => getCellValue(r, cId).trim().toLowerCase()).join('|||')
            if (!key || !seen.has(key)) {
              if (key) seen.add(key)
              remaining.push(r)
            }
          }
          currentRows = remaining
        } else if (op.type === 'extract_domain') {
          const colId = resolveColId(op.column || selectedColumnId || columns[0]?.id)
          const targetColId = resolveColId(op.target || colId)
          currentRows = currentRows.map((r) => {
            const val = getCellValue(r, colId)
            const d = normalizeDomain(val)
            const cells = { ...r.cells }
            setRowCell(cells, targetColId, d || val)
            return { ...r, cells }
          })
        } else if (op.type === 'copy_column') {
          const fromId = resolveColId(op.fromColumn)
          let toId = resolveColId(op.toColumn)
          const targetCol = columns.find(
            (c) => c.id === toId || c.name.toLowerCase() === String(op.toColumn).toLowerCase()
          )

          if (!targetCol && op.createIfMissing !== false) {
            const newColName = String(op.toColumn).trim()
            const newColId = `col_${columns.length}_${newColName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`
            const newCol: DatasetColumn = {
              id: newColId,
              name: newColName,
              type: 'text',
              order: columns.length,
              hidden: false,
            }
            const updatedCols = [...columns, newCol]
            setColumns(updatedCols)
            toId = newColId
            api.patch(`/datasets/${dataset._id}/columns`, { columns: updatedCols }).catch(console.error)
          }

          currentRows = currentRows.map((r) => {
            const val = getCellValue(r, fromId)
            const cells = { ...r.cells }
            setRowCell(cells, toId, val)
            return { ...r, cells }
          })
        } else if (op.type === 'set_column_value') {
          const colId = resolveColId(op.column || selectedColumnId || columns[0]?.id)
          const val = String(op.value ?? '')
          currentRows = currentRows.map((r) => {
            let matchAll = true
            if (op.where && op.where.length > 0) {
              op.where.forEach((cond: any) => {
                const condColId = resolveColId(cond.column)
                const cellVal = getCellValue(r, condColId).trim().toLowerCase()
                const condVal = String(cond.value ?? '').trim().toLowerCase()
                if (cond.op === 'equals' && cellVal !== condVal) matchAll = false
                if (cond.op === 'is_empty' && cellVal.length !== 0) matchAll = false
                if (cond.op === 'not_empty' && cellVal.length === 0) matchAll = false
              })
            }
            if (matchAll) {
              const cells = { ...r.cells }
              setRowCell(cells, colId, val)
              return { ...r, cells }
            }
            return r
          })
        } else if (op.type === 'merge_columns') {
          const srcIds = (op.sourceColumns || []).map(resolveColId)
          let toId = resolveColId(op.targetColumn)
          const targetCol = columns.find(
            (c) => c.id === toId || c.name.toLowerCase() === String(op.targetColumn).toLowerCase()
          )

          if (!targetCol) {
            const newColName = String(op.targetColumn).trim()
            const newColId = `col_${columns.length}_${newColName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`
            const newCol: DatasetColumn = {
              id: newColId,
              name: newColName,
              type: 'text',
              order: columns.length,
              hidden: false,
            }
            const updatedCols = [...columns, newCol]
            setColumns(updatedCols)
            toId = newColId
            api.patch(`/datasets/${dataset._id}/columns`, { columns: updatedCols }).catch(console.error)
          }

          const sep = op.separator !== undefined ? String(op.separator) : ' '
          currentRows = currentRows.map((r) => {
            const combined = srcIds
              .map((scId: string) => getCellValue(r, scId).trim())
              .filter(Boolean)
              .join(sep)
            const cells = { ...r.cells }
            setRowCell(cells, toId, combined)
            if (op.deleteSources) {
              srcIds.forEach((scId: string) => {
                if (scId !== toId) deleteRowCell(cells, scId)
              })
            }
            return { ...r, cells }
          })
        } else if (op.type === 'split_column') {
          const srcId = resolveColId(op.sourceColumn || selectedColumnId)
          const sep = op.separator || ' '
          const targets = (op.targetColumns || []).map((t: string) => String(t).trim())

          const updatedCols = [...columns]
          const targetColIds: string[] = []
          targets.forEach((tName: string) => {
            let existing = updatedCols.find(
              (c) => c.name.toLowerCase() === tName.toLowerCase() || c.id === tName
            )
            if (!existing) {
              const newColId = `col_${updatedCols.length}_${tName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`
              existing = { id: newColId, name: tName, type: 'text', order: updatedCols.length, hidden: false }
              updatedCols.push(existing)
            }
            targetColIds.push(existing.id)
          })

          if (updatedCols.length > columns.length) {
            setColumns(updatedCols)
            api.patch(`/datasets/${dataset._id}/columns`, { columns: updatedCols }).catch(console.error)
          }

          currentRows = currentRows.map((r) => {
            const val = getCellValue(r, srcId)
            const parts = val.split(sep)
            const cells = { ...r.cells }
            targetColIds.forEach((tId, idx) => {
              setRowCell(cells, tId, parts[idx]?.trim() || '')
            })
            return { ...r, cells }
          })
        } else if (op.type === 'prefix_suffix') {
          const targetCols = (
            op.columns?.length ? op.columns : [op.column || selectedColumnId || columns[0]?.id]
          ).map(resolveColId)
          const prefix = String(op.prefix || '')
          const suffix = String(op.suffix || '')
          currentRows = currentRows.map((r) => {
            const cells = { ...r.cells }
            targetCols.forEach((cId: string) => {
              const val = getCellValue(r, cId)
              if (val.trim()) {
                const newVal = `${prefix}${val}${suffix}`
                setRowCell(cells, cId, newVal)
              }
            })
            return { ...r, cells }
          })
        } else if (op.type === 'math_operation') {
          const colId = resolveColId(op.column || selectedColumnId || columns[0]?.id)
          const factor = Number(op.value) || 0
          const operator = op.operator
          currentRows = currentRows.map((r) => {
            const val = getCellValue(r, colId)
            const num = parseFloat(val.replace(/[^0-9.-]/g, ''))
            if (!isNaN(num)) {
              let result = num
              if (operator === 'add') result = num + factor
              if (operator === 'subtract') result = num - factor
              if (operator === 'multiply') result = num * factor
              if (operator === 'divide' && factor !== 0) result = num / factor
              const cells = { ...r.cells }
              setRowCell(cells, colId, String(Math.round(result * 100) / 100))
              return { ...r, cells }
            }
            return r
          })
        } else if (op.type === 'replace_values') {
          const targetCols = (op.columns?.length ? op.columns : [op.column || selectedColumnId]).filter(Boolean).map(resolveColId)
          const colsToProcess = targetCols.length > 0 ? targetCols : columns.map((c) => c.id)
          const from = String(op.from || '')
          const to = String(op.to || '')
          currentRows = currentRows.map((r) => {
            const cells = { ...r.cells }
            let didAnyChange = false
            colsToProcess.forEach((colId: string) => {
              const val = getCellValue(r, colId)
              let replacedVal = val
              let didReplace = false

              if (op.match === 'whole_cell') {
                if (op.matchCase ? val === from : val.toLowerCase() === from.toLowerCase()) {
                  replacedVal = to
                  didReplace = true
                }
              } else {
                if (op.matchCase ? val.includes(from) : val.toLowerCase().includes(from.toLowerCase())) {
                  const regex = new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), op.matchCase ? 'g' : 'gi')
                  replacedVal = val.replace(regex, to)
                  didReplace = true
                }
              }
              if (didReplace) {
                setRowCell(cells, colId, replacedVal)
                didAnyChange = true
              }
            })
            return didAnyChange ? { ...r, cells } : r
          })
        } else if (op.type === 'fill_empty') {
          const colId = resolveColId(op.column || selectedColumnId || columns[0]?.id)
          const fillVal = String(op.value ?? '')
          currentRows = currentRows.map((r) => {
            const val = getCellValue(r, colId).trim()
            if (val.length === 0) {
              const cells = { ...r.cells }
              setRowCell(cells, colId, fillVal)
              return { ...r, cells }
            }
            return r
          })
        } else if (op.type === 'clear_column') {
          const targetCols = (op.columns?.length ? op.columns : [op.column || selectedColumnId || columns[0]?.id]).map(resolveColId)
          currentRows = currentRows.map((r) => {
            const cells = { ...r.cells }
            targetCols.forEach((cId: string) => {
              setRowCell(cells, cId, '')
            })
            return { ...r, cells }
          })
        } else if (op.type === 'delete_column') {
          const targetCols = (op.columns?.length ? op.columns : [op.column || selectedColumnId]).map(resolveColId)
          const updatedColumns = columns.filter((c) => !targetCols.includes(c.id))
          setColumns(updatedColumns)
          currentRows = currentRows.map((r) => {
            const cells = { ...r.cells }
            targetCols.forEach((cId: string) => {
              deleteRowCell(cells, cId)
            })
            return { ...r, cells }
          })
          if (targetCols.includes(selectedColumnId)) {
            setSelectedColumnId(updatedColumns[0]?.id || '')
          }
          api.patch(`/datasets/${dataset._id}/columns`, { columns: updatedColumns }).catch(console.error)
        } else if (op.type === 'ai_rewrite') {
          const targetCols = (op.columns?.length ? op.columns : [selectedColumnId || columns[0]?.id]).map(resolveColId)
          for (const cId of targetCols) {
            const uniqueVals = Array.from(
              new Set(currentRows.map((r) => getCellValue(r, cId).trim()).filter(Boolean))
            ).slice(0, 100)
            if (uniqueVals.length > 0) {
              const res = await api.post('/ai/clean/standardize', {
                values: uniqueVals,
                instruction: op.instruction,
              })
              if (res.data.success && res.data.data.mappings) {
                const map = new Map<string, string>(
                  res.data.data.mappings.map((m: any) => [String(m.from).toLowerCase(), String(m.to)])
                )
                currentRows = currentRows.map((r) => {
                  let val = getCellValue(r, cId).trim()
                  let newVal = val
                  let didChange = false
                  if (map.has(val.toLowerCase())) {
                    newVal = map.get(val.toLowerCase())!
                    didChange = true
                  } else {
                    for (const [from, to] of map.entries()) {
                      if (val.toLowerCase().includes(from.toLowerCase())) {
                        const regex = new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')
                        newVal = val.replace(regex, to)
                        didChange = true
                        break
                      }
                    }
                  }
                  if (didChange) {
                    const cells = { ...r.cells }
                    setRowCell(cells, cId, newVal)
                    return { ...r, cells }
                  }
                  return r
                })
              }
            }
          }
        } else if (op.type === 'ai_new_column') {
          const newColName = String(op.name || 'New Column').trim()
          const newColId = `col_${columns.length}_${newColName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`
          const sourceColIds = (op.sourceColumns?.length ? op.sourceColumns : [selectedColumnId || columns[0]?.id]).map(resolveColId)

          const uniqueVals = Array.from(
            new Set(currentRows.map((r) => sourceColIds.map((scId) => getCellValue(r, scId).trim()).filter(Boolean).join(' ')).filter(Boolean))
          ).slice(0, 100)

          let map = new Map<string, string>()
          if (uniqueVals.length > 0) {
            const res = await api.post('/ai/clean/standardize', {
              values: uniqueVals,
              instruction: op.instruction,
            })
            if (res.data.success && res.data.data.mappings) {
              map = new Map(res.data.data.mappings.map((m: any) => [String(m.from).toLowerCase(), String(m.to)]))
            }
          }

          const newCol: DatasetColumn = {
            id: newColId,
            name: newColName,
            type: 'text',
            order: columns.length,
            hidden: false,
          }
          const updatedColumns = [...columns, newCol]
          setColumns(updatedColumns)

          currentRows = currentRows.map((r) => {
            const sourceVal = sourceColIds.map((scId) => getCellValue(r, scId).trim()).filter(Boolean).join(' ')
            const computedVal = map.get(sourceVal.toLowerCase()) || ''
            const cells = { ...r.cells }
            setRowCell(cells, newColId, computedVal)
            return { ...r, cells }
          })

          api.patch(`/datasets/${dataset._id}/columns`, { columns: updatedColumns }).catch(console.error)
        }
      }

      applyRowChanges(currentRows, `AI: ${commandText}`)
      setAiStatusMessage(`Successfully applied: "${commandText}" (${currentRows.length} rows remaining)`)
      setTimeout(() => setAiStatusMessage(null), 5000)
      setCommandPreview(null)
      setCommandInput('')
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to apply AI changes.')
    } finally {
      setApplyingAI(false)
    }
  }

  const applyAIOperations = async () => {
    if (!commandPreview) return
    await executeOperations(commandPreview.operations, commandPreview.command)
  }

  // Combined Quick Search + Column Filter (Memoized)
  const visibleRows = useMemo(() => {
    let result = rows
    if (filterOp !== 'all' && filterColId) {
      const targetCol = columns.find((c) => c.id === filterColId)
      const cmp = filterValue.toLowerCase().trim()
      result = result.filter((r) => {
        const cellVal = getCellValue(r, filterColId, targetCol?.name).trim()
        const lowerCell = cellVal.toLowerCase()
        if (filterOp === 'is_empty') return cellVal.length === 0
        if (filterOp === 'not_empty') return cellVal.length > 0
        if (filterOp === 'equals') return lowerCell === cmp
        if (filterOp === 'starts_with') return lowerCell.startsWith(cmp)
        if (filterOp === 'contains') return lowerCell.includes(cmp)
        return true
      })
    }

    if (!search.trim()) return result
    const q = search.toLowerCase().trim()
    return result.filter((r) =>
      columns.some((col) => getCellValue(r, col.id, col.name).toLowerCase().includes(q))
    )
  }, [rows, columns, search, filterColId, filterOp, filterValue])

  const ROW_HEIGHT = 33
  const OVERSCAN = 12
  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN)
  const endIndex = Math.min(
    visibleRows.length,
    Math.ceil((scrollTop + viewportHeight) / ROW_HEIGHT) + OVERSCAN
  )
  const virtualRows = useMemo(
    () => visibleRows.slice(startIndex, endIndex),
    [visibleRows, startIndex, endIndex]
  )
  const topSpacerHeight = startIndex * ROW_HEIGHT
  const bottomSpacerHeight = Math.max(0, (visibleRows.length - endIndex) * ROW_HEIGHT)

  const handleSaveCurrentFilter = (e: FormEvent) => {
    e.preventDefault()
    if (filterOp === 'all' || !newFilterName.trim()) return
    const next: SavedFilter[] = [
      ...savedFilters,
      {
        id: `${Date.now()}`,
        name: newFilterName.trim(),
        colId: filterColId,
        op: filterOp,
        value: filterValue,
      },
    ]
    setSavedFilters(next)
    setNewFilterName('')
    localStorage.setItem(`cleaning_saved_filters_${dataset._id}`, JSON.stringify(next))
  }

  const handleDeleteSavedFilter = (id: string) => {
    const next = savedFilters.filter((f) => f.id !== id)
    setSavedFilters(next)
    localStorage.setItem(`cleaning_saved_filters_${dataset._id}`, JSON.stringify(next))
  }

  const handleOpenColumnStats = async () => {
    const col = columns.find((c) => c.id === selectedColumnId) || columns[0]
    if (!col) return
    setShowStatsDrawer(true)
    setStatsLoading(true)
    const compactRows = rows.map((r) => ({ _id: r._id, cells: r.cells }))
    const stats = await runCleaningWorker<ColumnProfileStats>('profile', {
      rows: compactRows,
      colId: col.id,
      colName: col.name,
    })
    setColumnStats(stats)
    setStatsLoading(false)
  }

  const handleScanFuzzyDuplicates = async () => {
    const col = columns.find((c) => c.id === selectedColumnId) || columns[0]
    if (!col) return
    setShowFuzzyModal(true)
    setFuzzyLoading(true)
    const compactRows = rows.map((r) => ({ _id: r._id, cells: r.cells }))
    const matches = await runCleaningWorker<FuzzyDuplicateMatch[]>('fuzzy_dedup', {
      rows: compactRows,
      colId: col.id,
      colName: col.name,
      threshold: 0.85,
    })
    setFuzzyMatches(matches)
    setFuzzyLoading(false)
  }

  const handleRemoveFuzzyMatches = () => {
    if (fuzzyMatches.length === 0) return
    const col = columns.find((c) => c.id === selectedColumnId)
    const removeIds = new Set(fuzzyMatches.map((m) => m.rowId))
    const remaining = rows.filter((r) => !removeIds.has(r._id))
    const removedCount = rows.length - remaining.length
    applyRowChanges(
      remaining,
      `Fuzzy deduplicated "${col?.name || 'column'}" (${removedCount} near-duplicates removed)`
    )
    setAiStatusMessage(`Removed ${removedCount} fuzzy duplicate rows in "${col?.name || 'column'}".`)
    setTimeout(() => setAiStatusMessage(null), 4000)
    setShowFuzzyModal(false)
  }

  return (
    <div className="space-y-3 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-[82vh]">
      {/* ── Top Header Bar ── */}
      <div className="p-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="px-2.5 py-1.5 text-xs font-semibold text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
          >
            ← All Datasets
          </button>
          <div>
            <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
              {dataset.name}
              <span className="text-xs font-normal text-gray-500">
                ({visibleRows.length.toLocaleString()} rows)
              </span>
            </h3>
          </div>
        </div>

        {/* Export & Send to Outreach CTA */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-white border border-gray-300 rounded-lg overflow-hidden shadow-2xs">
            <button
              onClick={() => handleExport('xlsx')}
              disabled={exporting}
              className="flex items-center gap-1.5 px-3 py-1.5 text-gray-700 text-xs font-medium hover:bg-gray-50 transition-colors cursor-pointer"
              title="Download as Excel (.xlsx)"
            >
              <Download size={13} /> {exporting ? 'Exporting…' : 'Export Excel'}
            </button>
            <button
              onClick={() => handleExport('csv')}
              disabled={exporting}
              className="px-2.5 py-1.5 text-gray-700 text-xs font-medium hover:bg-gray-50 border-l border-gray-200 transition-colors cursor-pointer"
              title="Download as CSV"
            >
              CSV
            </button>
          </div>
          <button
            onClick={() => setShowSendModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition-colors shadow-sm cursor-pointer"
          >
            <Send size={13} /> Send to Outreach Database
          </button>
        </div>
      </div>

      {/* ── AI Command Bar ── */}
      <div className="px-3 pt-2">
        <form onSubmit={(e) => handleAICommandSubmit(e, false)} className="relative flex items-center gap-2">
          <div className="relative flex-1">
            <Sparkles size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-indigo-600" />
            <input
              type="text"
              placeholder='Tell AI what to clean… (e.g. "remove rows with no email and lowercase all domains", "change Managing Director to MD")'
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              className="w-full pl-9 pr-48 py-2 bg-indigo-50/50 border border-indigo-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-800 placeholder-indigo-400"
            />
            <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
              <button
                type="submit"
                disabled={commandLoading || applyingAI || !commandInput.trim()}
                className="px-2.5 py-1 bg-indigo-600 text-white rounded-md text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                title="Review plan before applying"
              >
                {commandLoading ? (
                  <>
                    <Loader2 size={12} className="animate-spin" /> Thinking…
                  </>
                ) : (
                  <>
                    <Sparkles size={12} /> Plan AI
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={(e) => handleAICommandSubmit(e, true)}
                disabled={commandLoading || applyingAI || !commandInput.trim()}
                className="px-2.5 py-1 bg-emerald-600 text-white rounded-md text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer flex items-center gap-1 shadow-2xs"
                title="Apply AI cleaning directly to the spreadsheet"
              >
                {applyingAI ? (
                  <>
                    <Loader2 size={12} className="animate-spin" /> Applying…
                  </>
                ) : (
                  <>
                    <ArrowRight size={12} /> Apply Directly
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* AI Command Preview Confirmation */}
        {commandPreview && (
          <div className="mt-2 p-3 bg-indigo-50 border border-indigo-200 rounded-lg text-xs space-y-2 animate-in fade-in">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-indigo-950 flex items-center gap-1.5">
                <Wand2 size={14} className="text-indigo-600" />
                AI Plan for: &quot;{commandPreview.command}&quot;
              </span>
              <button
                onClick={() => setCommandPreview(null)}
                className="text-gray-400 hover:text-gray-600 p-0.5 cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>

            {commandPreview.explanation && (
              <p className="text-indigo-900 font-medium text-xs bg-indigo-100/70 px-2.5 py-1.5 rounded-md flex items-center gap-1.5">
                <span>💡</span> {commandPreview.explanation}
              </p>
            )}

            <div className="space-y-1 text-gray-700 pl-2">
              {commandPreview.operations.map((op: any, i: number) => {
                let desc = `${op.type.toUpperCase()}`
                if (op.type === 'trim') {
                  desc = `Trim extra spaces in ${op.columns ? op.columns.map((c: string) => columns.find((col) => col.id === c)?.name || c).join(', ') : 'all columns'}`
                } else if (op.type === 'change_case') {
                  desc = `Convert to ${op.mode}case for ${op.columns ? op.columns.map((c: string) => columns.find((col) => col.id === c)?.name || c).join(', ') : 'column'}`
                } else if (op.type === 'delete_rows') {
                  desc = `Delete rows where ${op.where ? op.where.map((w: any) => `${columns.find((col) => col.id === w.column)?.name || w.column} ${String(w.op).replace(/_/g, ' ')} ${w.value ?? ''}`).join(' AND ') : 'condition matches'}`
                } else if (op.type === 'keep_rows') {
                  desc = `Keep only rows where ${op.where ? op.where.map((w: any) => `${columns.find((col) => col.id === w.column)?.name || w.column} ${String(w.op).replace(/_/g, ' ')} ${w.value ?? ''}`).join(' AND ') : 'condition matches'}`
                } else if (op.type === 'rename_column') {
                  desc = `Rename column ${columns.find((col) => col.id === op.column)?.name || op.column} to "${op.newName}"`
                } else if (op.type === 'format_pattern') {
                  desc = `Format ${op.pattern.replace(/_/g, ' ')} in ${op.columns ? op.columns.map((c: string) => columns.find((col) => col.id === c)?.name || c).join(', ') : columns.find((col) => col.id === op.column)?.name || op.column}`
                } else if (op.type === 'row_transform') {
                  desc = `Custom Row Formula on ${columns.find((col) => col.id === op.targetColumn)?.name || op.targetColumn}${op.explanation ? `: ${op.explanation}` : ''}`
                } else if (op.type === 'replace_values') {
                  desc = `Replace "${op.from}" with "${op.to}" in ${columns.find((col) => col.id === op.column)?.name || op.column}`
                } else if (op.type === 'extract_domain') {
                  desc = `Extract clean root domain in ${columns.find((col) => col.id === op.column)?.name || op.column}`
                } else if (op.type === 'remove_duplicates') {
                  desc = `Remove duplicates by ${op.columns ? op.columns.map((c: string) => columns.find((col) => col.id === c)?.name || c).join(', ') : 'column'}`
                } else if (op.type === 'fill_empty') {
                  desc = `Fill empty cells with "${op.value}" in ${columns.find((col) => col.id === op.column)?.name || op.column}`
                } else if (op.type === 'clear_column') {
                  desc = `Clear all values in ${op.columns ? op.columns.map((c: string) => columns.find((col) => col.id === c)?.name || c).join(', ') : columns.find((col) => col.id === op.column)?.name || op.column}`
                } else if (op.type === 'delete_column') {
                  desc = `Delete column ${op.columns ? op.columns.map((c: string) => columns.find((col) => col.id === c)?.name || c).join(', ') : columns.find((col) => col.id === op.column)?.name || op.column} from sheet`
                } else if (op.type === 'ai_rewrite') {
                  desc = `AI Transform: ${op.instruction}`
                } else if (op.type === 'ai_new_column') {
                  desc = `Add new column "${op.name}": ${op.instruction}`
                }

                return (
                  <div key={i} className="flex items-center gap-1.5 text-xs text-indigo-950">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></span>
                    <span>{desc}</span>
                  </div>
                )
              })}
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={applyAIOperations}
                disabled={applyingAI}
                className="px-3.5 py-1.5 bg-indigo-600 text-white rounded text-xs font-semibold hover:bg-indigo-700 cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-2xs"
              >
                {applyingAI ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    Applying to Sheet…
                  </>
                ) : (
                  'Approve & Apply to Sheet'
                )}
              </button>
              <button
                type="button"
                onClick={() => setCommandPreview(null)}
                className="px-3 py-1.5 bg-white border border-gray-300 text-gray-700 rounded text-xs font-medium hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* AI Success Message Banner */}
        {aiStatusMessage && (
          <div className="mt-2 p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center justify-between animate-in fade-in">
            <span className="flex items-center gap-1.5 font-medium">
              <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
              {aiStatusMessage}
            </span>
            <button
              onClick={() => setAiStatusMessage(null)}
              className="text-emerald-600 hover:text-emerald-800 cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        )}
      </div>

      {/* ── Toolbar & Rule-Based Tools ── */}
      <div className="px-3 py-2 border-y border-gray-200 bg-gray-50/60 flex items-center justify-between gap-3 text-xs flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Undo / Redo */}
          <div className="flex items-center bg-white border border-gray-300 rounded-lg overflow-hidden shadow-2xs">
            <button
              onClick={handleUndo}
              disabled={history.length === 0}
              className="p-1.5 hover:bg-gray-100 disabled:opacity-40 transition-colors cursor-pointer"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 size={13} />
            </button>
            <button
              onClick={handleRedo}
              disabled={future.length === 0}
              className="p-1.5 hover:bg-gray-100 disabled:opacity-40 transition-colors border-l border-gray-200 cursor-pointer"
              title="Redo (Ctrl+Y)"
            >
              <Redo2 size={13} />
            </button>
          </div>

          {/* Quick Search */}
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search sheet…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-7 pr-3 py-1.5 border border-gray-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500 w-36"
            />
          </div>

          {/* Active Target Column Selector for Tools */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 border border-indigo-200 bg-indigo-50/80 rounded-lg shadow-2xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">Active Col:</span>
            <select
              value={selectedColumnId}
              onChange={(e) => setSelectedColumnId(e.target.value)}
              className="bg-transparent text-xs font-semibold text-indigo-950 focus:outline-none cursor-pointer max-w-[140px] truncate"
            >
              {columns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* One-Click Clean Tools Dropdown */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={handleExtractDomain}
              className="px-2.5 py-1.5 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 font-medium transition-colors cursor-pointer"
              title="Strip URLs and emails to clean root domains in active column"
            >
              Extract Domain
            </button>
            <button
              onClick={handleTrimWhitespace}
              className="px-2.5 py-1.5 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 font-medium transition-colors cursor-pointer"
              title="Trim spaces and whitespace across all columns"
            >
              Trim Spaces
            </button>
            <div className="flex items-center bg-white border border-gray-300 rounded-lg overflow-hidden">
              <button
                onClick={() => handleChangeCase('lower')}
                className="px-2 py-1.5 hover:bg-gray-100 font-medium text-gray-700 transition-colors cursor-pointer text-xs"
                title="Convert active column to lowercase"
              >
                lowercase
              </button>
              <button
                onClick={() => handleChangeCase('upper')}
                className="px-1.5 py-1.5 hover:bg-gray-100 font-medium text-gray-500 border-l border-gray-200 transition-colors cursor-pointer text-[11px]"
                title="Convert active column to UPPERCASE"
              >
                UPPER
              </button>
              <button
                onClick={() => handleChangeCase('title')}
                className="px-1.5 py-1.5 hover:bg-gray-100 font-medium text-gray-500 border-l border-gray-200 transition-colors cursor-pointer text-[11px]"
                title="Convert active column to Title Case"
              >
                Title
              </button>
            </div>
            <button
              onClick={handleRemoveDuplicates}
              className="px-2.5 py-1.5 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 font-medium transition-colors cursor-pointer"
              title="Remove duplicate rows based on active column"
            >
              Deduplicate
            </button>
            <button
              onClick={handleDeleteEmptyRows}
              className="px-2.5 py-1.5 bg-white border border-rose-300 text-rose-700 hover:bg-rose-50 rounded-lg font-medium transition-colors cursor-pointer"
              title="Delete rows where active column is empty"
            >
              Delete Empty
            </button>
            <button
              onClick={handleFixEmailTypos}
              className="px-2.5 py-1.5 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 font-medium transition-colors cursor-pointer"
              title="Fix common email typos in active column"
            >
              Fix Email Typos
            </button>
            <button
              onClick={() => setShowFindReplace(true)}
              className="px-2.5 py-1.5 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 font-medium transition-colors cursor-pointer"
              title="Find and replace text in active column"
            >
              <Replace size={13} className="inline mr-1" /> Find & Replace
            </button>
            <button
              onClick={handleScanFuzzyDuplicates}
              className="px-2.5 py-1.5 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 font-medium transition-colors cursor-pointer"
              title="Detect subdomain and typo near-duplicate domains in active column"
            >
              Fuzzy Dedupe
            </button>
            <button
              onClick={() => setShowFilterBar((prev) => !prev)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 border rounded-lg font-medium transition-colors cursor-pointer ${
                showFilterBar || filterOp !== 'all'
                  ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                  : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100'
              }`}
              title="Column filter & saved views"
            >
              <Filter size={13} />
              <span>Filter</span>
              {savedFilters.length > 0 && (
                <span className="text-[10px] px-1 rounded bg-indigo-100 text-indigo-700 font-mono">
                  {savedFilters.length}
                </span>
              )}
            </button>
            <button
              onClick={handleOpenColumnStats}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 font-medium transition-colors cursor-pointer"
              title="Inspect fill rate, uniqueness, and top values for active column"
            >
              <BarChart3 size={13} className="text-indigo-600" />
              <span>Column Stats</span>
            </button>
          </div>
        </div>

        {/* Right Tools: Steps & Reset */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSteps(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 font-medium transition-colors cursor-pointer"
          >
            <History size={13} /> Steps ({dataset.steps?.length || 0})
          </button>
          <button
            onClick={handleResetToOriginal}
            className="flex items-center gap-1 px-2.5 py-1.5 text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg font-medium transition-colors cursor-pointer"
            title="Restore original uploaded data"
          >
            <RotateCcw size={13} /> Reset
          </button>
        </div>
      </div>

      {/* ── Find and Replace Bar ── */}
      {showFindReplace && (
        <form
          onSubmit={handleFindReplaceSubmit}
          className="px-3 py-2 bg-amber-50 border-b border-amber-200 flex items-center gap-2 text-xs"
        >
          <span className="font-semibold text-amber-900">Find & Replace:</span>
          <input
            type="text"
            placeholder="Text to find…"
            value={findText}
            onChange={(e) => setFindText(e.target.value)}
            className="px-2 py-1 bg-white border border-amber-300 rounded text-xs focus:outline-none"
            autoFocus
          />
          <span>with</span>
          <input
            type="text"
            placeholder="Replacement…"
            value={replaceText}
            onChange={(e) => setReplaceText(e.target.value)}
            className="px-2 py-1 bg-white border border-amber-300 rounded text-xs focus:outline-none"
          />
          <button
            type="submit"
            className="px-2.5 py-1 bg-amber-600 text-white rounded text-xs font-semibold hover:bg-amber-700"
          >
            Replace All
          </button>
          <button
            type="button"
            onClick={() => setShowFindReplace(false)}
            className="p-1 text-gray-500 hover:text-gray-700"
          >
            <X size={14} />
          </button>
        </form>
      )}

      {/* ── Saved Filters & Column Filter Bar ── */}
      {(showFilterBar || filterOp !== 'all' || savedFilters.length > 0) && (
        <div className="px-3 py-2 bg-slate-50 border-b border-gray-200 space-y-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-700">Filter:</span>
            <select
              value={filterColId}
              onChange={(e) => setFilterColId(e.target.value)}
              className="px-2 py-1 border border-gray-300 rounded-lg bg-white text-xs"
            >
              {columns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={filterOp}
              onChange={(e) => setFilterOp(e.target.value as FilterOp)}
              className="px-2 py-1 border border-gray-300 rounded-lg bg-white text-xs"
            >
              <option value="all">No condition</option>
              <option value="contains">Contains</option>
              <option value="equals">Equals</option>
              <option value="starts_with">Starts with</option>
              <option value="is_empty">Is empty</option>
              <option value="not_empty">Is not empty</option>
            </select>
            {filterOp !== 'all' && filterOp !== 'is_empty' && filterOp !== 'not_empty' && (
              <input
                type="text"
                placeholder="Match value…"
                value={filterValue}
                onChange={(e) => setFilterValue(e.target.value)}
                className="px-2.5 py-1 border border-gray-300 rounded-lg bg-white text-xs w-40 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            )}
            {filterOp !== 'all' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setFilterOp('all')
                    setFilterValue('')
                  }}
                  className="px-2 py-1 text-slate-500 hover:text-slate-800 border border-gray-200 rounded-lg bg-white cursor-pointer"
                >
                  Reset
                </button>
                <form onSubmit={handleSaveCurrentFilter} className="inline-flex items-center gap-1.5 ml-auto">
                  <input
                    type="text"
                    placeholder="Save filter name…"
                    value={newFilterName}
                    onChange={(e) => setNewFilterName(e.target.value)}
                    className="px-2 py-1 border border-gray-300 rounded-lg bg-white text-xs w-32"
                  />
                  <button
                    type="submit"
                    disabled={!newFilterName.trim()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-600 text-white rounded-lg text-xs font-medium hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
                  >
                    <Bookmark size={11} /> Save
                  </button>
                </form>
              </>
            )}
          </div>

          {savedFilters.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-400 font-medium">Saved views:</span>
              {savedFilters.map((sf) => (
                <div
                  key={sf.id}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] ${
                    filterColId === sf.colId && filterOp === sf.op && filterValue === sf.value
                      ? 'bg-indigo-100 border-indigo-300 text-indigo-800 font-semibold'
                      : 'bg-white border-gray-200 text-gray-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setShowFilterBar(true)
                      setFilterColId(sf.colId)
                      setFilterOp(sf.op)
                      setFilterValue(sf.value)
                    }}
                    className="hover:text-indigo-600 cursor-pointer"
                  >
                    {sf.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSavedFilter(sf.id)}
                    className="text-gray-400 hover:text-rose-600 cursor-pointer"
                    title="Remove saved filter"
                  >
                    <X size={10} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Virtualized / Scrollable Spreadsheet Grid ── */}
      <div
        ref={gridScrollRef}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
        className="flex-1 overflow-auto bg-white relative"
      >
        {loadingRows ? (
          <div className="p-16 text-center">
            <Loader2 className="animate-spin text-indigo-600 mx-auto mb-2" size={24} />
            <p className="text-xs text-gray-500">Loading dataset grid…</p>
          </div>
        ) : (
          <table className="w-full text-xs border-collapse">
            <thead className="sticky top-0 bg-gray-100 z-10 border-b border-gray-300 shadow-2xs">
              <tr>
                <th className="w-12 px-2 py-2 text-center text-gray-500 font-semibold border-r border-gray-200 bg-gray-100 select-none">
                  #
                </th>
                {columns.map((col) => (
                  <th
                    key={col.id}
                    className={`px-3 py-2 text-left font-semibold border-r border-gray-200 select-none cursor-pointer transition-colors ${
                      selectedColumnId === col.id
                        ? 'bg-indigo-100/90 text-indigo-950 border-b-2 border-b-indigo-600 font-bold'
                        : 'text-gray-700 hover:bg-gray-200'
                    }`}
                    onClick={() => setSelectedColumnId(col.id)}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate max-w-[160px]">{col.name}</span>
                      {selectedColumnId === col.id && (
                        <span className="text-[9px] px-1.5 py-0.5 bg-indigo-600 text-white rounded font-medium">
                          Active
                        </span>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {topSpacerHeight > 0 && (
                <tr aria-hidden="true">
                  <td
                    colSpan={columns.length + 1}
                    style={{ height: `${topSpacerHeight}px`, padding: 0, border: 0 }}
                  />
                </tr>
              )}
              {virtualRows.map((row, idx) => (
                <tr
                  key={row._id}
                  style={{ height: `${ROW_HEIGHT}px` }}
                  className="hover:bg-indigo-50/30 transition-colors"
                >
                  <td className="w-12 px-2 py-1.5 text-center text-[11px] text-gray-400 bg-gray-50/60 border-r border-gray-200 select-none font-mono">
                    {startIndex + idx + 1}
                  </td>
                  {columns.map((col) => (
                    <td
                      key={col.id}
                      onClick={() => setSelectedColumnId(col.id)}
                      className={`p-0 border-r border-gray-200 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:z-10 ${
                        selectedColumnId === col.id ? 'bg-indigo-50/20' : ''
                      }`}
                    >
                      <input
                        type="text"
                        value={
                          editingCell && editingCell.rowId === row._id && editingCell.colId === col.id
                            ? editingCell.val
                            : getCellValue(row, col.id, col.name)
                        }
                        onFocus={() => {
                          setSelectedColumnId(col.id)
                          setEditingCell({
                            rowId: row._id,
                            colId: col.id,
                            val: getCellValue(row, col.id, col.name),
                          })
                        }}
                        onChange={(e) =>
                          setEditingCell((prev) => (prev ? { ...prev, val: e.target.value } : null))
                        }
                        onBlur={() => {
                          if (editingCell && editingCell.rowId === row._id && editingCell.colId === col.id) {
                            if (editingCell.val !== getCellValue(row, col.id, col.name)) {
                              handleCellChange(row._id, col.id, editingCell.val)
                            }
                            setEditingCell(null)
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            ;(e.target as HTMLInputElement).blur()
                          }
                        }}
                        className="w-full px-2.5 py-1.5 text-xs text-gray-900 bg-transparent border-0 focus:outline-none truncate"
                      />
                    </td>
                  ))}
                </tr>
              ))}
              {bottomSpacerHeight > 0 && (
                <tr aria-hidden="true">
                  <td
                    colSpan={columns.length + 1}
                    style={{ height: `${bottomSpacerHeight}px`, padding: 0, border: 0 }}
                  />
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Bottom Status Bar ── */}
      <div className="px-3 py-1.5 bg-gray-100 border-t border-gray-200 flex items-center justify-between text-[11px] text-gray-500">
        <div>
          Showing {visibleRows.length.toLocaleString()} of {rows.length.toLocaleString()} rows • {columns.length} columns
        </div>
        <div>
          Autosaved on server • Undo buffer: {history.length}/50
        </div>
      </div>

      {/* ── Steps History Drawer ── */}
      {showSteps && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-xs">
          <div className="w-80 bg-white h-full shadow-2xl p-5 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 mb-4">
              <h4 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                <History size={16} /> Cleaning Steps History
              </h4>
              <button onClick={() => setShowSteps(false)} className="text-gray-400 hover:text-gray-600">
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-3">
              {dataset.steps && dataset.steps.length > 0 ? (
                dataset.steps.map((st, i) => (
                  <div key={i} className="p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs space-y-1">
                    <p className="font-semibold text-gray-900">{st.label}</p>
                    <div className="flex items-center justify-between text-[10px] text-gray-400">
                      <span>{new Date(st.at).toLocaleTimeString()}</span>
                      {st.rowsAffected > 0 && <span>{st.rowsAffected} rows affected</span>}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-gray-400 text-center py-8">No steps logged yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Column Profile Stats Drawer ── */}
      {showStatsDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-xs">
          <div className="w-96 max-w-full bg-white h-full shadow-2xl p-5 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 mb-4">
              <div>
                <h4 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                  <BarChart3 size={16} className="text-indigo-600" />
                  <span>Column Profile</span>
                </h4>
                <p className="text-[11px] text-gray-400 truncate max-w-[260px]">
                  {columns.find((c) => c.id === selectedColumnId)?.name || 'Column'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowStatsDrawer(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {statsLoading || !columnStats ? (
              <div className="py-12 text-center text-xs text-gray-400 animate-pulse">
                Profiling column in Web Worker…
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-5 text-xs">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] uppercase text-slate-400">Filled</span>
                    <p className="text-lg font-bold text-slate-900">
                      {columnStats.filled.toLocaleString()}
                    </p>
                    <span className="text-[10px] text-slate-500">
                      {columnStats.total > 0
                        ? Math.round((columnStats.filled / columnStats.total) * 100)
                        : 0}
                      % non-empty
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] uppercase text-slate-400">Empty</span>
                    <p className="text-lg font-bold text-rose-600">
                      {columnStats.empty.toLocaleString()}
                    </p>
                    <span className="text-[10px] text-slate-500">Missing cells</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] uppercase text-slate-400">Unique Values</span>
                    <p className="text-lg font-bold text-indigo-600">
                      {columnStats.unique.toLocaleString()}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] uppercase text-slate-400">Exact Repeats</span>
                    <p className="text-lg font-bold text-amber-600">
                      {columnStats.duplicates.toLocaleString()}
                    </p>
                  </div>
                </div>

                <div>
                  <h5 className="font-bold text-gray-800 mb-2">Top Values (click to filter)</h5>
                  {columnStats.topValues.length === 0 ? (
                    <p className="text-gray-400 italic">No non-empty values found.</p>
                  ) : (
                    <div className="space-y-2">
                      {columnStats.topValues.map((tv) => (
                        <button
                          key={tv.value}
                          type="button"
                          onClick={() => {
                            setShowFilterBar(true)
                            setFilterColId(selectedColumnId)
                            setFilterOp('equals')
                            setFilterValue(tv.value)
                            setShowStatsDrawer(false)
                          }}
                          className="w-full text-left p-2 rounded-lg border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-medium text-gray-800 truncate">{tv.value}</span>
                            <span className="text-[11px] font-mono text-gray-500 shrink-0">
                              {tv.count} ({tv.pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-indigo-500 rounded-full"
                              style={{ width: `${Math.min(100, tv.pct)}%` }}
                            />
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Fuzzy Domain Duplicates Modal ── */}
      {showFuzzyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-5 sm:p-6 space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-bold text-gray-900 text-sm">Fuzzy Duplicate Review</h4>
                <p className="text-xs text-gray-500">
                  Subdomain &amp; near-spelling matches in &ldquo;
                  {columns.find((c) => c.id === selectedColumnId)?.name || 'active column'}&rdquo;
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFuzzyModal(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {fuzzyLoading ? (
              <div className="py-10 text-center text-xs text-gray-400 animate-pulse">
                Scanning for fuzzy domain duplicates in Web Worker…
              </div>
            ) : fuzzyMatches.length === 0 ? (
              <div className="py-8 text-center text-xs text-gray-500 border border-dashed border-gray-200 rounded-xl">
                No near-duplicate domains detected in this column.
              </div>
            ) : (
              <>
                <p className="text-xs text-gray-600">
                  Found <strong>{fuzzyMatches.length}</strong> near-duplicate row
                  {fuzzyMatches.length === 1 ? '' : 's'}. Removing them keeps the first occurrence.
                </p>
                <div className="flex-1 overflow-y-auto border border-gray-200 rounded-xl divide-y divide-gray-100 text-xs">
                  {fuzzyMatches.slice(0, 100).map((m) => (
                    <div key={m.rowId} className="p-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-rose-700 truncate">{m.value}</p>
                        <p className="text-[11px] text-gray-500 truncate">
                          Matches: <span className="text-gray-800">{m.matchedWithValue}</span>
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-mono shrink-0">
                        {Math.round(m.similarity * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setShowFuzzyModal(false)}
                className="px-4 py-2 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Close
              </button>
              {fuzzyMatches.length > 0 && (
                <button
                  type="button"
                  onClick={handleRemoveFuzzyMatches}
                  className="px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold hover:bg-rose-700 cursor-pointer"
                >
                  Remove {fuzzyMatches.length} Fuzzy Duplicate{fuzzyMatches.length === 1 ? '' : 's'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Send to Outreach Database Modal ── */}
      {showSendModal && (
        <SendToOutreachModal
          dataset={dataset}
          columns={columns}
          onClose={() => setShowSendModal(false)}
          onSuccess={() => {
            setShowSendModal(false)
            onProspectsUpdated()
            alert('Cleaned prospects successfully pushed to the Outreach Database!')
          }}
        />
      )}
    </div>
  )
}

// ─── Send to Outreach Modal ──────────────────────────────────────────────────

function SendToOutreachModal({
  dataset,
  columns,
  onClose,
  onSuccess,
}: {
  dataset: Dataset
  columns: DatasetColumn[]
  onClose: () => void
  onSuccess: () => void
}) {
  const [campaigns, setCampaigns] = useState<any[]>([])
  const [selectedCampaign, setSelectedCampaign] = useState('')
  const [newCampaignName, setNewCampaignName] = useState('')
  const [duplicateAction, setDuplicateAction] = useState<'skip' | 'update'>('skip')
  const [mapping, setMapping] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 1. Fetch campaigns
  useEffect(() => {
    api.get('/campaigns?limit=100').then((res) => {
      if (res.data.success) {
        setCampaigns(res.data.data.campaigns)
        if (res.data.data.campaigns.length > 0) {
          setSelectedCampaign(res.data.data.campaigns[0]._id)
        }
      }
    })
  }, [])

  // 2. Auto-detect columns via AI
  useEffect(() => {
    api
      .post('/ai/clean/detect-columns', { columns })
      .then((res) => {
        if (res.data.success && res.data.data.mapping) {
          setMapping(res.data.data.mapping)
        }
      })
      .catch(() => {})
  }, [columns])

  const handleQuickCreateCampaign = async () => {
    if (!newCampaignName.trim()) return
    try {
      const res = await api.post('/campaigns', {
        name: newCampaignName.trim(),
        type: 'guest_post',
      })
      if (res.data.success) {
        setCampaigns((prev) => [...prev, res.data.data.campaign])
        setSelectedCampaign(res.data.data.campaign._id)
        setNewCampaignName('')
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Could not create campaign.')
    }
  }

  const handleSend = async (e: FormEvent) => {
    e.preventDefault()
    if (!selectedCampaign) {
      setError('Please select or create a campaign.')
      return
    }
    if (!mapping.domain) {
      setError('You must map the Domain column.')
      return
    }

    setLoading(true)
    setError(null)
    try {
      const res = await api.post(`/datasets/${dataset._id}/send-to-outreach`, {
        campaign: selectedCampaign,
        mapping,
        duplicateAction,
      })

      if (res.data.success) {
        onSuccess()
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send to outreach database.')
    } finally {
      setLoading(false)
    }
  }

  const outreachFields = [
    { key: 'domain', label: 'Domain *', required: true },
    { key: 'page_url', label: 'Specific Page URL', required: false },
    { key: 'contact_name', label: 'Contact Name', required: false },
    { key: 'contact_email', label: 'Contact Email', required: false },
    { key: 'dr', label: 'Domain Rating (DR)', required: false },
    { key: 'traffic', label: 'Monthly Traffic', required: false },
    { key: 'niche', label: 'Niche / Category', required: false },
    { key: 'country', label: 'Country', required: false },
    { key: 'tags', label: 'Tags', required: false },
    { key: 'notes', label: 'Notes', required: false },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl p-6 overflow-y-auto max-h-[90vh]">
        <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100">
          <div>
            <h3 className="font-bold text-gray-900 text-base">Send to Outreach Database</h3>
            <p className="text-xs text-gray-500">Map your cleaned dataset columns to outreach prospect fields.</p>
          </div>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600 rounded">
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSend} className="space-y-4">
          {/* Campaign Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
              Target Campaign *
            </label>
            {campaigns.length === 0 ? (
              <div className="p-2.5 bg-indigo-50 border border-indigo-200 rounded-lg text-xs space-y-1.5">
                <p className="text-indigo-900">Create a campaign to receive these prospects:</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Campaign name…"
                    value={newCampaignName}
                    onChange={(e) => setNewCampaignName(e.target.value)}
                    className="flex-1 px-2.5 py-1 bg-white border border-gray-300 rounded text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleQuickCreateCampaign}
                    className="px-3 py-1 bg-indigo-600 text-white rounded text-xs font-semibold"
                  >
                    Create
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <select
                  value={selectedCampaign}
                  onChange={(e) => setSelectedCampaign(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {campaigns.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Or type new campaign name…"
                    value={newCampaignName}
                    onChange={(e) => setNewCampaignName(e.target.value)}
                    className="flex-1 px-2.5 py-1 bg-white border border-gray-200 rounded text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleQuickCreateCampaign}
                    className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-xs font-medium"
                  >
                    + Add
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Column Mapping Grid */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold uppercase text-gray-600">
                Column Mapping (AI Pre-Filled)
              </label>
              <span className="text-[11px] text-indigo-600 font-medium">Smart detection applied</span>
            </div>
            <div className="grid grid-cols-2 gap-2 bg-gray-50 p-3 rounded-xl border border-gray-200 max-h-56 overflow-y-auto text-xs">
              {outreachFields.map((f) => (
                <div key={f.key} className="space-y-1">
                  <label className="text-gray-700 font-medium block">
                    {f.label}
                  </label>
                  <select
                    value={mapping[f.key] || ''}
                    onChange={(e) => setMapping((m) => ({ ...m, [f.key]: e.target.value }))}
                    className="w-full px-2 py-1.5 bg-white border border-gray-300 rounded text-xs focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="">(None)</option>
                    {columns.map((col) => (
                      <option key={col.id} value={col.id}>
                        {col.name}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* Duplicate handling */}
          <div>
            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
              Duplicate Handling
            </label>
            <div className="flex gap-4 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="dup"
                  checked={duplicateAction === 'skip'}
                  onChange={() => setDuplicateAction('skip')}
                  className="text-indigo-600"
                />
                <span>Skip duplicates (Recommended)</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="dup"
                  checked={duplicateAction === 'update'}
                  onChange={() => setDuplicateAction('update')}
                  className="text-indigo-600"
                />
                <span>Update existing prospects</span>
              </label>
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-xs font-medium hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !selectedCampaign}
              className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? 'Pumping into Pipeline…' : 'Send to Outreach Database'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Upload Raw Dataset Modal ────────────────────────────────────────────────

function UploadDatasetModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void
  onSuccess: (datasetId: string) => void
}) {
  const [file, setFile] = useState<File | null>(null)
  const [name, setName] = useState('')
  const [sheetNames, setSheetNames] = useState<string[]>([])
  const [selectedSheet, setSelectedSheet] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelected = async (chosen: File) => {
    setFile(chosen)
    setSheetNames([])
    setSelectedSheet('')
    if (!name) {
      setName(chosen.name.replace(/\.[^/.]+$/, ''))
    }
    const lower = chosen.name.toLowerCase()
    if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
      try {
        const buffer = await chosen.arrayBuffer()
        const wb = XLSX.read(buffer, { type: 'array', bookSheets: true })
        if (wb.SheetNames && wb.SheetNames.length > 0) {
          setSheetNames(wb.SheetNames)
          setSelectedSheet(wb.SheetNames[0])
        }
      } catch {
        // Ignore preview error; backend validates workbook on upload
      }
    }
  }

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault()
    if (!file) {
      setError('Please select a file.')
      return
    }

    setLoading(true)
    setError(null)
    const formData = new FormData()
    formData.append('file', file)
    if (name.trim()) formData.append('name', name.trim())
    if (selectedSheet) formData.append('sheetName', selectedSheet)

    try {
      const res = await api.post('/datasets/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      if (res.data.success && res.data.data.dataset) {
        onSuccess(res.data.data.dataset._id)
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to upload dataset.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-900 text-base">Upload Raw Dataset</h3>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600 rounded">
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
              Dataset Name (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Apollo Scrape - Q1 SaaS"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
              Select File (CSV, TSV, XLSX, XLS) *
            </label>
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-gray-300 hover:border-indigo-500 rounded-xl p-6 text-center cursor-pointer transition-colors bg-gray-50/50 hover:bg-indigo-50/30"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.tsv,.xlsx,.xls"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileSelected(e.target.files[0])
                  }
                }}
              />
              <FileSpreadsheet className="mx-auto text-indigo-600 mb-2" size={28} />
              {file ? (
                <div>
                  <p className="text-xs font-semibold text-gray-900">{file.name}</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {(file.size / 1024).toFixed(1)} KB — Click to change
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-xs font-medium text-gray-800">
                    Click to browse or drag & drop raw spreadsheet
                  </p>
                  <p className="text-[11px] text-gray-400 mt-1">Accepts any columns, up to 20,000 rows & 20 MB</p>
                </div>
              )}
            </div>
          </div>

          {sheetNames.length > 1 && (
            <div>
              <label className="block text-xs font-semibold uppercase text-gray-600 mb-1">
                Select Worksheet ({sheetNames.length} found)
              </label>
              <select
                value={selectedSheet}
                onChange={(e) => setSelectedSheet(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs bg-white focus:ring-1 focus:ring-indigo-500"
              >
                {sheetNames.map((sheet) => (
                  <option key={sheet} value={sheet}>
                    {sheet}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-xs font-medium hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !file}
              className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {loading ? 'Uploading…' : 'Open in Cleaning Grid'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

