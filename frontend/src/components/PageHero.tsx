
import type { ReactNode } from 'react'
import { MiniSparkBars } from '@/components/OverviewCharts'

export interface HeroKpiItem {
  label: string
  value: string | number
  unit?: string
  badge?: string
  badgeTone?: 'positive' | 'danger' | 'neutral'
  icon: ReactNode
  spark: number[]
}

interface PageHeroProps {
  pillLabel?: string
  title: string
  subtitle: string
  actions?: ReactNode
  kpis?: HeroKpiItem[]
}

export function PageHero({
  pillLabel,
  title,
  subtitle,
  actions,
  kpis,
}: PageHeroProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          {pillLabel && (
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
              <span className="size-1.5 rounded-full bg-emerald-600" />
              <span>{pillLabel}</span>
            </div>
          )}

          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#193F32]">
            {title}
          </h1>

          <p className="mt-1 text-sm text-[#526B5D]">
            {subtitle}
          </p>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2.5">
            {actions}
          </div>
        )}
      </div>

      {kpis && kpis.length > 0 && (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((kpi) => {
            const badgeStyle =
              kpi.badgeTone === 'danger'
                ? 'bg-rose-100 text-rose-700 border border-rose-200'
                : kpi.badgeTone === 'neutral'
                  ? 'bg-slate-100 text-slate-700 border border-slate-200'
                  : 'bg-emerald-100 text-emerald-800 border border-emerald-200'

            return (
              <div
                key={kpi.label}
                className="rounded-2xl border border-[#C5DCC8] bg-[#EFF7EC] p-4 text-[#193F32] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#526B5D]">
                    <span className="flex size-7 items-center justify-center rounded-lg bg-[#DCEBD9] text-[#176B57]">
                      {kpi.icon}
                    </span>
                    <span>{kpi.label}</span>
                  </div>

                  {kpi.badge && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${badgeStyle}`}
                    >
                      {kpi.badge}
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-end justify-between gap-2">
                  <div>
                    <span className="text-2xl font-bold tabular-nums text-[#193F32]">
                      {kpi.value}
                    </span>

                    {kpi.unit && (
                      <span className="ml-1.5 text-xs text-[#64796B]">
                        {kpi.unit}
                      </span>
                    )}
                  </div>

                  <MiniSparkBars values={kpi.spark} />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
