import { useState } from 'react'

export function MiniSparkBars({ values }: { values: number[] }) {
  const max = Math.max(...values, 1)
  return (
    <div className="flex h-6 items-end gap-[3px]" aria-hidden="true">
      {values.map((v, i) => {
        const pct = Math.max(20, Math.round((v / max) * 100))
        const isLast = i === values.length - 1
        return (
          <span
            key={i}
            style={{ height: `${pct}%` }}
            className={`w-[3px] rounded-full ${isLast ? 'bg-white' : 'bg-white/45'}`}
          />
        )
      })}
    </div>
  )
}

export interface AdmissionPoint {
  label: string
  value: number
  category: 'Inpatient' | 'Emergency' | 'Outpatient'
  isPeak?: boolean
}

const CATEGORY_COLORS: Record<AdmissionPoint['category'], string> = {
  Inpatient: '#0d9488',
  Emergency: '#8b5cf6',
  Outpatient: '#d97706',
}

export function AdmissionsLollipopChart({ points }: { points: AdmissionPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)
  const peakIdx = points.findIndex((p) => p.isPeak)
  const activeIdx = hoveredIdx ?? (peakIdx >= 0 ? peakIdx : 0)

  const maxVal = Math.max(...points.map((p) => p.value), 450)
  const chartHeight = 148
  const topPad = 24

  return (
    <div className="relative select-none pt-3">
      <div className="flex items-stretch gap-3">
        <div className="flex flex-col justify-between pb-6 text-[11px] font-mono text-slate-400 tabular-nums">
          <span>{Math.round(maxVal * 0.9)}</span>
          <span>{Math.round(maxVal * 0.45)}</span>
          <span>0</span>
        </div>

        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-x-0 top-2 bottom-6 flex flex-col justify-between">
            <div className="border-b border-dashed border-slate-200" />
            <div className="border-b border-dashed border-slate-200" />
            <div className="border-b border-slate-200" />
          </div>

          <div
            className="relative grid items-end gap-1"
            style={{
              gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))`,
              height: `${chartHeight + topPad}px`,
            }}
          >
            {points.map((pt, idx) => {
              const barH = Math.max(12, Math.round((pt.value / maxVal) * (chartHeight - 16)))
              const color = CATEGORY_COLORS[pt.category]
              const isActive = idx === activeIdx

              return (
                <button
                  key={pt.label}
                  type="button"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="group relative flex h-full flex-col items-center justify-end pb-6 focus:outline-none"
                >
                  {isActive && (
                    <div
                      style={{ bottom: `${barH + 34}px` }}
                      className="absolute z-10 whitespace-nowrap rounded-full bg-[#0f2a2e] px-2.5 py-0.5 text-[11px] font-medium text-white shadow-sm"
                    >
                      {pt.value} admitted{pt.isPeak ? ' · Peak' : ''}
                    </div>
                  )}

                  <div
                    style={{
                      height: `${barH}px`,
                      background: `linear-gradient(180deg, ${color} 0%, ${color}22 100%)`,
                    }}
                    className={`relative w-[3px] rounded-full transition-opacity ${
                      isActive ? 'opacity-100' : 'opacity-80 group-hover:opacity-100'
                    }`}
                  >
                    <span
                      style={{
                        backgroundColor: color,
                        boxShadow: isActive ? `0 0 0 4px ${color}26` : undefined,
                      }}
                      className={`absolute -top-1.5 left-1/2 -translate-x-1/2 rounded-full border-2 border-white ${
                        isActive ? 'size-3.5' : 'size-2.5'
                      }`}
                    />
                  </div>

                  <span
                    className={`absolute bottom-0 text-[10px] font-mono tabular-nums ${
                      isActive ? 'font-semibold text-[#0f2a2e]' : 'text-slate-400'
                    }`}
                  >
                    {pt.label}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

export function BedOccupancyArcGauge({
  percentage,
}: {
  percentage: number
}) {
  const totalSegments = 28
  const clamped = Math.max(0, Math.min(100, percentage))
  const filledCount = Math.round((clamped / 100) * totalSegments)

  const cx = 110
  const cy = 104
  const rInner = 64
  const rOuter = 86
  const startDeg = -205
  const endDeg = 25

  const segments = Array.from({ length: totalSegments }, (_, i) => {
    const t = i / (totalSegments - 1)
    const angle = ((startDeg + t * (endDeg - startDeg)) * Math.PI) / 180
    const x1 = cx + rInner * Math.cos(angle)
    const y1 = cy + rInner * Math.sin(angle)
    const x2 = cx + rOuter * Math.cos(angle)
    const y2 = cy + rOuter * Math.sin(angle)
    const filled = i < filledCount
    return { x1, y1, x2, y2, filled, i }
  })

  return (
    <div className="relative mx-auto flex w-full max-w-[230px] flex-col items-center">
      <svg viewBox="0 0 220 135" className="w-full overflow-visible" role="img" aria-label={`Bed occupancy ${clamped}%`}>
        {segments.map((seg) => (
          <line
            key={seg.i}
            x1={seg.x1}
            y1={seg.y1}
            x2={seg.x2}
            y2={seg.y2}
            stroke={seg.filled ? '#14848a' : '#e2e8f0'}
            strokeWidth={4.5}
            strokeLinecap="round"
          />
        ))}
      </svg>
      <div className="-mt-12 text-center">
        <div className="text-3xl font-semibold tracking-tight tabular-nums text-[#0f2a2e]">
          {clamped}%
        </div>
        <div className="text-xs text-slate-500">occupied today</div>
      </div>
    </div>
  )
}

export interface FlowPoint {
  label: string
  admitted: number
  discharged: number
  highlight?: boolean
}

export function InpatientFlowBarChart({ points }: { points: FlowPoint[] }) {
  const maxVal = Math.max(
    ...points.flatMap((p) => [p.admitted, p.discharged]),
    1500
  )

  return (
    <div className="flex items-stretch gap-3 pt-2">
      <div className="flex flex-col justify-between pb-5 text-[11px] font-mono text-slate-400 tabular-nums">
        <span>1.5k</span>
        <span>750</span>
        <span>0</span>
      </div>

      <div className="relative flex-1">
        <div className="pointer-events-none absolute inset-x-0 top-2 bottom-5 flex flex-col justify-between">
          <div className="border-b border-dashed border-slate-200" />
          <div className="border-b border-dashed border-slate-200" />
          <div className="border-b border-slate-200" />
        </div>

        <div
          className="relative grid h-[138px] items-end gap-2"
          style={{ gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))` }}
        >
          {points.map((pt) => {
            const admH = Math.max(14, Math.round((pt.admitted / maxVal) * 102))
            const disH = Math.max(10, Math.round((pt.discharged / maxVal) * 102))
            return (
              <div
                key={pt.label}
                className="relative flex h-full flex-col items-center justify-end pb-5"
              >
                {pt.highlight && (
                  <div className="mb-1 rounded-full bg-[#0f2a2e] px-2 py-0.5 text-[10px] font-medium tabular-nums text-white">
                    {pt.admitted.toLocaleString()}
                  </div>
                )}
                <div className="flex items-end gap-1">
                  <div
                    style={{ height: `${admH}px` }}
                    className={`w-3 rounded-t-full ${
                      pt.highlight ? 'bg-[#0f766e]' : 'bg-[#0f766e]/25'
                    }`}
                  />
                  <div
                    style={{ height: `${disH}px` }}
                    className={`w-3 rounded-t-full ${
                      pt.highlight ? 'bg-[#8b5cf6]' : 'bg-[#8b5cf6]/25'
                    }`}
                  />
                </div>
                <span
                  className={`absolute bottom-0 text-[10px] font-mono tabular-nums ${
                    pt.highlight ? 'font-semibold text-[#0f2a2e]' : 'text-slate-400'
                  }`}
                >
                  {pt.label}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
