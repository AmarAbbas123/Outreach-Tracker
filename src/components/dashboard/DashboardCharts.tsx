import { useState, useRef, useEffect } from 'react'

export interface TimelinePoint {
  date: string
  label: string
  sent: number
  replies: number
  won: number
}

/**
 * Compact 7-bar vertical pill sparkline for KPI stat cards.
 */
export function MiniSparkBars({
  values,
  barClass = 'bg-indigo-500',
  trackClass = 'bg-indigo-100/70 dark:bg-indigo-500/15',
}: {
  values: number[]
  barClass?: string
  trackClass?: string
}) {
  const slice = values.slice(-7)
  const padded = slice.length < 7 ? [...Array(7 - slice.length).fill(0), ...slice] : slice
  const max = Math.max(1, ...padded)

  return (
    <div className="flex items-end gap-1 h-9 shrink-0" aria-hidden="true">
      {padded.map((v, idx) => {
        const pct = v > 0 ? Math.max(22, Math.round((v / max) * 100)) : 18
        const isLast = idx === padded.length - 1
        return (
          <div
            key={idx}
            className={`w-1.5 h-full rounded-full ${trackClass} flex items-end overflow-hidden`}
          >
            <div
              className={`w-full rounded-full transition-all duration-300 ${
                v > 0 ? barClass : isLast ? `${barClass} opacity-45` : 'bg-transparent'
              }`}
              style={{ height: `${pct}%` }}
            />
          </div>
        )
      })}
    </div>
  )
}

/**
 * Smooth miniature SVG area spline for KPI stat cards.
 */
export function MiniSparkLine({
  values,
  stroke = '#10b981',
  id = 'spark',
}: {
  values: number[]
  stroke?: string
  id?: string
}) {
  const pts = values.slice(-10)
  const data = pts.length >= 2 ? pts : [0, ...(pts.length === 1 ? pts : [0]), 0]
  const w = 84
  const h = 34
  const padY = 4
  const max = Math.max(1, ...data)

  const coords = data.map((v, i) => ({
    x: (i / Math.max(1, data.length - 1)) * w,
    y: h - padY - (v / max) * (h - padY * 2),
  }))

  let lineD = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1]
    const curr = coords[i]
    const cx = ((prev.x + curr.x) / 2).toFixed(1)
    lineD += ` C ${cx} ${prev.y.toFixed(1)}, ${cx} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`
  }
  const areaD = `${lineD} L ${w} ${h} L 0 ${h} Z`
  const gradId = `mini-grad-${id}`

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0 overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#${gradId})`} />
      <path d={lineD} fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export interface DonutSegment {
  label: string
  value: number
  color: string
}

/**
 * Executive SVG Donut Chart with crisp rounded segments and center metric.
 */
export function GoalDonutRing({
  segments,
  centerValue,
  centerLabel,
  size = 116,
  strokeWidth = 12,
}: {
  segments: DonutSegment[]
  centerValue: string
  centerLabel: string
  size?: number
  strokeWidth?: number
}) {
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const total = segments.reduce((acc, s) => acc + Math.max(0, s.value), 0)

  let accumulated = 0

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-100 dark:text-slate-800"
        />
        {total > 0 &&
          segments
            .filter((s) => s.value > 0)
            .map((seg) => {
              const frac = seg.value / total
              const dash = frac * circumference
              const offset = -(accumulated * circumference)
              accumulated += frac
              return (
                <circle
                  key={seg.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${Math.max(2, dash - 2)} ${circumference}`}
                  strokeDashoffset={offset}
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />
              )
            })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-2">
        <span className="text-lg font-bold text-slate-900 leading-none tabular-nums">{centerValue}</span>
        <span className="text-[11px] font-medium text-slate-400 mt-1 leading-none">{centerLabel}</span>
      </div>
    </div>
  )
}

/**
 * Build a smooth cubic SVG path clamped cleanly to the baseline.
 */
function buildSplinePath(points: { x: number; y: number }[]) {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]
    const curr = points[i]
    const midX = ((prev.x + curr.x) / 2).toFixed(1)
    d += ` C ${midX} ${prev.y.toFixed(1)}, ${midX} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`
  }
  return d
}

/**
 * 1:1 Pixel-measured Interactive Outreach Velocity Chart (Area Splines or Pill Bars).
 * Uses ResizeObserver so axis labels, dots, and bars stay sharp CSS pixels at every width.
 */
export function OutreachVelocityChart({
  timeline,
  mode = 'area',
}: {
  timeline: TimelinePoint[]
  mode?: 'area' | 'bars'
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 520, height: 268 })
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const updateSize = () => {
      const rect = el.getBoundingClientRect()
      if (rect.width > 120) {
        setSize({
          width: Math.round(rect.width),
          height: Math.max(250, Math.round(rect.height || 268)),
        })
      }
    }
    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  if (!timeline || timeline.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-2xl">
        No outreach activity in this window yet.
      </div>
    )
  }

  const w = size.width
  const h = size.height
  const padLeft = 34
  const padRight = 14
  const padTop = 18
  const padBottom = 30
  const plotW = Math.max(80, w - padLeft - padRight)
  const plotH = Math.max(100, h - padTop - padBottom)

  const maxRaw = Math.max(
    1,
    ...timeline.map((pt) => Math.max(pt.sent || 0, pt.replies || 0, pt.won || 0))
  )
  const maxVal = maxRaw <= 4 ? 4 : Math.ceil(maxRaw / 4) * 4
  const ticks = [0, Math.round(maxVal / 2), maxVal]

  const getX = (i: number) =>
    timeline.length === 1
      ? padLeft + plotW / 2
      : padLeft + (i / (timeline.length - 1)) * plotW
  const getY = (v: number) => padTop + plotH - (v / maxVal) * plotH

  const sentCoords = timeline.map((pt, i) => ({ x: getX(i), y: getY(pt.sent || 0) }))
  const replyCoords = timeline.map((pt, i) => ({ x: getX(i), y: getY(pt.replies || 0) }))
  const wonCoords = timeline.map((pt, i) => ({ x: getX(i), y: getY(pt.won || 0) }))

  const sentLine = buildSplinePath(sentCoords)
  const replyLine = buildSplinePath(replyCoords)
  const sentArea =
    sentCoords.length > 0
      ? `${sentLine} L ${sentCoords[sentCoords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${sentCoords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : ''
  const replyArea =
    replyCoords.length > 0
      ? `${replyLine} L ${replyCoords[replyCoords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${replyCoords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : ''

  // Pick up to 5 evenly-spaced X-axis labels
  const labelIndices: number[] = []
  const count = Math.min(5, timeline.length)
  for (let i = 0; i < count; i++) {
    const idx =
      count === 1 ? 0 : Math.round((i / (count - 1)) * (timeline.length - 1))
    if (!labelIndices.includes(idx)) labelIndices.push(idx)
  }

  const activePoint = hoverIdx !== null ? timeline[hoverIdx] : null

  return (
    <div className="space-y-2.5 select-none">
      {/* Compact Legend Bar */}
      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
            <span>Sent</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
            <span>Replies</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span>Won</span>
          </span>
        </div>
        <span className="text-[11px] font-mono text-slate-400">
          {timeline.length}d window
        </span>
      </div>

      {/* Measured 1:1 Chart Container */}
      <div ref={containerRef} className="relative w-full h-[268px]">
        {/* Floating Hover Tooltip */}
        {activePoint && hoverIdx !== null && (
          <div
            className="pointer-events-none absolute top-0 z-20 -translate-x-1/2 px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white shadow-lg border border-slate-700/80 text-xs whitespace-nowrap"
            data-theme-preserve
            style={{
              left: `${Math.min(82, Math.max(18, (getX(hoverIdx) / w) * 100))}%`,
            }}
          >
            <p className="font-semibold text-slate-100 mb-1">{activePoint.label}</p>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-indigo-400" />
                Sent: <strong>{activePoint.sent}</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-sky-400" />
                Replies: <strong>{activePoint.replies}</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Won: <strong>{activePoint.won}</strong>
              </span>
            </div>
          </div>
        )}

        <svg
          width={w}
          height={h}
          viewBox={`0 0 ${w} ${h}`}
          className="overflow-visible block"
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="velocity-sent-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="velocity-reply-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal dashed gridlines & crisp 12px Y-axis ticks */}
          {ticks.map((tick) => {
            const y = getY(tick)
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={w - padRight}
                  y2={y}
                  stroke="currentColor"
                  strokeDasharray="4 4"
                  className="text-slate-200/80 dark:text-slate-700/65"
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  style={{ fontSize: '11px', fontWeight: 500 }}
                  className="fill-slate-400 font-mono"
                >
                  {tick}
                </text>
              </g>
            )
          })}

          {mode === 'area' ? (
            <>
              {sentArea && <path d={sentArea} fill="url(#velocity-sent-fill)" />}
              {replyArea && <path d={replyArea} fill="url(#velocity-reply-fill)" />}
              <path d={sentLine} fill="none" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" />
              <path d={replyLine} fill="none" stroke="#0ea5e9" strokeWidth="2.2" strokeLinecap="round" />
              {/* Subtle points on non-zero sent days */}
              {sentCoords.map((pt, i) =>
                timeline[i].sent > 0 ? (
                  <circle
                    key={`sent-pt-${i}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={hoverIdx === i ? 5 : 3}
                    fill="#6366f1"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                ) : null
              )}
              {/* Emerald markers where links were won */}
              {wonCoords.map((pt, i) =>
                timeline[i].won > 0 ? (
                  <circle
                    key={`won-${i}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={4.5}
                    fill="#10b981"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                ) : null
              )}
            </>
          ) : (
            <>
              {timeline.map((pt, i) => {
                const xCenter = getX(i)
                const barW = Math.min(11, Math.max(5, plotW / (timeline.length * 3.4)))
                const sentH = pt.sent > 0 ? Math.max(5, (pt.sent / maxVal) * plotH) : 2
                const repH = pt.replies > 0 ? Math.max(5, (pt.replies / maxVal) * plotH) : 0
                const wonH = pt.won > 0 ? Math.max(5, (pt.won / maxVal) * plotH) : 0
                return (
                  <g key={pt.date}>
                    <rect
                      x={xCenter - barW - 1.5}
                      y={padTop + plotH - sentH}
                      width={barW}
                      height={sentH}
                      rx={barW / 2}
                      className={hoverIdx === i ? 'fill-indigo-500' : 'fill-indigo-500/85'}
                    />
                    {repH > 0 && (
                      <rect
                        x={xCenter}
                        y={padTop + plotH - repH}
                        width={barW}
                        height={repH}
                        rx={barW / 2}
                        className={hoverIdx === i ? 'fill-sky-400' : 'fill-sky-400/90'}
                      />
                    )}
                    {wonH > 0 && (
                      <rect
                        x={xCenter + barW + 1.5}
                        y={padTop + plotH - wonH}
                        width={Math.max(4, barW - 2)}
                        height={wonH}
                        rx={barW / 2}
                        className="fill-emerald-500"
                      />
                    )}
                  </g>
                )
              })}
            </>
          )}

          {/* Active hover guideline */}
          {hoverIdx !== null && (
            <g className="pointer-events-none">
              <line
                x1={getX(hoverIdx)}
                y1={padTop}
                x2={getX(hoverIdx)}
                y2={padTop + plotH}
                stroke="#6366f1"
                strokeWidth="1.2"
                strokeDasharray="3 3"
                opacity="0.7"
              />
              {mode === 'area' && (
                <>
                  <circle cx={sentCoords[hoverIdx].x} cy={sentCoords[hoverIdx].y} r={5} fill="#6366f1" stroke="#fff" strokeWidth="2" />
                  <circle cx={replyCoords[hoverIdx].x} cy={replyCoords[hoverIdx].y} r={4.5} fill="#0ea5e9" stroke="#fff" strokeWidth="2" />
                </>
              )}
            </g>
          )}

          {/* Crisp 11px X-axis date ticks */}
          {labelIndices.map((idx) => (
            <text
              key={`xlab-${idx}`}
              x={getX(idx)}
              y={h - 6}
              textAnchor={
                idx === 0
                  ? 'start'
                  : idx === timeline.length - 1
                  ? 'end'
                  : 'middle'
              }
              style={{ fontSize: '11px', fontWeight: 500 }}
              className="fill-slate-400 font-mono"
            >
              {timeline[idx].label}
            </text>
          ))}

          {/* Invisible hover hit targets */}
          {timeline.map((pt, i) => {
            const stepW = timeline.length <= 1 ? plotW : plotW / (timeline.length - 1)
            const rectX = i === 0 ? padLeft : getX(i) - stepW / 2
            const rectW = i === 0 || i === timeline.length - 1 ? stepW / 2 : stepW
            return (
              <rect
                key={`hit-${pt.date}`}
                x={rectX}
                y={padTop}
                width={Math.max(10, rectW)}
                height={plotH}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoverIdx(i)}
              />
            )
          })}
        </svg>
      </div>
    </div>
  )
}
