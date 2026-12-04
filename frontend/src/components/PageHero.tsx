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
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs text-white/90">
              <span className="size-1.5 rounded-full bg-emerald-400" />
              <span>{pillLabel}</span>
            </div>
          )}
          <h1 className="mt-3 text-3xl font-normal tracking-tight text-white">
            {title}
          </h1>
          <p className="mt-1 text-sm text-white/75">{subtitle}</p>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
        )}
      </div>

      {kpis && kpis.length > 0 && (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((kpi) => {
            const badgeStyle =
              kpi.badgeTone === 'danger'
                ? 'bg-rose-500/85 text-white'
                : kpi.badgeTone === 'neutral'
                  ? 'bg-white/15 text-white/90'
                  : 'bg-white/15 text-emerald-200'

            return (
              <div
                key={kpi.label}
                className="rounded-2xl border border-white/20 bg-white/12 p-4 text-white backdrop-blur-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-white/85">
                    <span className="flex size-6 items-center justify-center rounded-lg bg-white/15">
                      {kpi.icon}
                    </span>
                    <span>{kpi.label}</span>
                  </div>
                  {kpi.badge && (
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${badgeStyle}`}>
                      {kpi.badge}
                    </span>
                  )}
                </div>
                <div className="mt-3 flex items-end justify-between gap-2">
                  <div>
                    <span className="text-2xl font-semibold tabular-nums">
                      {kpi.value}
                    </span>
                    {kpi.unit && (
                      <span className="ml-1.5 text-xs text-white/70">{kpi.unit}</span>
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
