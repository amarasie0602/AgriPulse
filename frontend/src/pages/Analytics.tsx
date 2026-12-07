import { FarmFilter } from '@/components/ui/FarmFilter'
import { useFarmDirectory } from '@/hooks/useFarmDirectory'
import { scopeResourceEntries } from '@/utils/reportScope'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, Droplets, Sprout } from 'lucide-react'
import { PageHeader, PageAction, MetricCard } from '@/components/ui/Workspace'
import { LandUse } from '@/components/ui/LandUse'
import { TextField } from '@/components/ui/TextField'
import { Select } from '@/components/ui/Select'
import { Alert } from '@/components/ui/Alert'
import { ContourLines } from '@/components/layout/ContourLines'
import { DonutChart } from '@/components/ui/DonutChart'
import { EmptyState } from '@/components/ui/EmptyState'
import { Sparkline, TrendChart } from '@/components/ui/TrendChart'
import { useDocumentTitle, useResourceEntries, useTheme } from '@/hooks'
import type { ResourceType } from '@/types'
import { monthlyCarbonTrend, monthlyResourceTrends } from '@/utils/analytics'
import { estimateCarbon, formatCo2e } from '@/utils/carbon'
import { RESOURCE_TYPE_COLORS } from '@/utils/resourceColors'
import { TrendChart } from '@/components/ui/TrendChart'
import { ResourceHistorySection } from '@/components/ui/ResourceHistorySection'
import { RESOURCE_TYPES, RESOURCE_TYPE_LABELS } from '@/types'
import { useDocumentTitle, useResourceEntries, useTheme } from '@/hooks'
import { monthlyCarbonTrend } from '@/utils/analytics'
import { formatCo2e } from '@/utils/carbon'

export default function Analytics() {
  useDocumentTitle('Analytics')
  const { theme } = useTheme()
  const { entries, loading, error } = useResourceEntries()

  const carbonTrend = monthlyCarbonTrend(entries)
  const resourceTrends = monthlyResourceTrends(entries)
  const totalCo2eKg = carbonTrend.reduce((sum, point) => sum + point.value, 0)
  const estimate = estimateCarbon(entries)
  const sourceRows = estimate.rows.filter((row) => row.matchedQuantity > 0)

  return (
    <div className="animate-slide-up max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-3xl leading-tight font-medium tracking-tight text-app-heading sm:text-4xl">
          Analytics
        </h1>
        <p className="mt-1.5 text-app-ink-soft">Trends across your resource usage and estimated carbon impact.</p>
      </div>

      {error && (
        <Alert tone="error" surface={theme}>
          {error}
        </Alert>
      )}

      {loading ? (
        <p className="text-app-ink-soft">Loading…</p>
      ) : entries.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          color={RESOURCE_TYPE_COLORS.ENERGY}
          title="No trends yet"
          description="Log some resource usage first — trends build up as entries come in."
          action={
            <Link
              to="/resources"
              className="shrink-0 rounded text-sm font-semibold text-app-link underline-offset-4 hover:text-app-heading hover:underline"
            >
              Go to Resource Tracking
            </Link>
          }
        />
      ) : (
        <>
          <div className="relative overflow-hidden rounded-2xl border border-forest-700/60 shadow-card">
            <div
              className="pointer-events-none absolute inset-0"
              style={{ background: 'radial-gradient(90% 90% at 0% 0%, rgba(91,156,95,0.16), transparent 60%)' }}
              aria-hidden="true"
            />
            <ContourLines className="pointer-events-none absolute inset-0 size-full opacity-50" />

            <div className="relative grid lg:grid-cols-5">
              <div className="p-5 sm:p-6 lg:col-span-3">
                <p className="text-xs font-semibold tracking-[0.08em] text-moss-300 uppercase">
                  Carbon impact over time
                </p>
                <p className="mt-1 font-display text-2xl font-medium text-bone-50">{formatCo2e(totalCo2eKg)}</p>
                <p className="text-sm text-moss-300">total estimated across {carbonTrend.length} month(s)</p>
                {carbonTrend.some((point) => point.value > 0) ? (
                  <TrendChart points={carbonTrend} tone="dark" unit="kg CO₂e" className="mt-3" />
                ) : (
                  <p className="mt-3 flex items-center gap-1.5 text-sm text-moss-300">
                    <Info className="size-3.5 shrink-0" aria-hidden="true" />
                    No fuel, energy, fertilizer or pesticide entries yet — see the Carbon Calculator for details.
                  </p>
                )}
              </div>

              <div className="border-t border-white/10 p-5 sm:p-6 lg:col-span-2 lg:border-t-0 lg:border-l">
                <p className="text-xs font-semibold tracking-[0.08em] text-moss-300 uppercase">Carbon sources</p>
                {sourceRows.length > 0 ? (
                  <div className="mt-3 flex items-center justify-center gap-4">
                    <DonutChart
                      segments={sourceRows.map((row) => ({
                        label: row.label,
                        value: row.co2eKg,
                        color: RESOURCE_TYPE_COLORS[row.type],
                      }))}
                      centerValue={`${sourceRows.length}`}
                      centerCaption={sourceRows.length === 1 ? 'source' : 'sources'}
                      tone="dark"
                      size={128}
                      className="shrink-0"
                    />
                    <ul className="flex min-w-0 flex-col gap-1.5">
                      {sourceRows.map((row) => (
                        <li key={row.type} className="flex items-center gap-2 text-sm">
                          <span
                            className="size-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: RESOURCE_TYPE_COLORS[row.type] }}
                            aria-hidden="true"
                          />
                          <span className="truncate text-moss-300">{row.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="mt-3 flex items-center gap-1.5 text-sm text-moss-300">
                    <Info className="size-3.5 shrink-0" aria-hidden="true" />
                    No carbon-relevant entries yet.
                  </p>
                )}
              </div>
            </div>
          </div>

          {resourceTrends.length > 0 && (
            <div>
              <h2 className="mb-3 text-sm font-semibold tracking-[0.08em] text-app-ink-soft uppercase">
                Resource usage trends
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {resourceTrends.map((trend) => {
                  const Icon = RESOURCE_TYPE_ICONS[trend.type]
                  const color = RESOURCE_TYPE_COLORS[trend.type]
                  return (
                    <div
                      key={trend.type}
                      className="rounded-2xl border border-app-border/70 border-l-[3px] bg-app-surface/70 p-4 shadow-card transition-transform hover:-translate-y-0.5"
                      style={{ borderLeftColor: color }}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="grid size-9 place-items-center rounded-lg text-white" style={{ backgroundColor: color }}>
                          <Icon className="size-4.5" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-app-ink-soft">{trend.label}</p>
                          <p className="font-display text-lg font-medium text-app-heading">
                            {trend.total} {trend.unit} total
                          </p>
                        </div>
                      </div>
                      <Sparkline points={trend.points} tone={theme} unit={trend.unit} className="mt-3" />
                      {trend.excludedCount > 0 && (
                        <p className="mt-1.5 flex items-center gap-1 text-xs text-app-ink-soft">
                          <Info className="size-3 shrink-0" aria-hidden="true" />
                          {trend.excludedCount} {trend.excludedCount === 1 ? 'entry' : 'entries'} in a different unit,
                          not shown
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
  const directory = useFarmDirectory()
  const [farm, setFarm] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [category, setCategory] = useState('')
  const selectedEntries = scopeResourceEntries(entries, farm, from, to).filter(entry => !category || entry.resourceType === category)
  const carbonTrend = monthlyCarbonTrend(selectedEntries)
  const totalCo2eKg = carbonTrend.reduce((sum, point) => sum + (point.value ?? 0), 0)
  return <div className="app-page analytics-page">
    <PageHeader eyebrow="MEASURE & UNDERSTAND" title="Farm analytics" description="Review recorded resource consumption and estimated environmental impact." action={<PageAction to="/resources">Log resource usage</PageAction>} />
    <section aria-label="Resource analytics filters" className="resource-filters"><FarmFilter farms={directory.farms} tone={theme} value={farm} onChange={setFarm} loading={directory.loading}/><TextField label="From date" tone={theme} type="date" value={from} max={to || undefined} onChange={event => setFrom(event.target.value)} /><TextField label="To date" tone={theme} type="date" value={to} min={from || undefined} onChange={event => setTo(event.target.value)} /><Select label="Resource category" tone={theme} value={category} onChange={event => setCategory(event.target.value)}><option value="">All resources</option>{RESOURCE_TYPES.map(type => <option key={type} value={type}>{RESOURCE_TYPE_LABELS[type]}</option>)}</Select></section>
    <p className="report-scope">Resource metrics and charts use the selected dates within the latest 200 loaded records. Land and crop distribution show current directory areas within the farm scope.</p>
    <div className="metrics-grid"><MetricCard icon={Sprout} label="Estimated emissions" value={loading ? '...' : error ? 'Unavailable' : formatCo2e(totalCo2eKg)} detail="Illustrative estimate from selected records" accent /><MetricCard icon={BarChart3} label="Tracked resources" value={loading ? '...' : error ? 'Unavailable' : new Set(selectedEntries.map(entry => entry.resourceType)).size} detail="Categories in selected records" /><MetricCard icon={Droplets} label="Resource records" value={loading ? '...' : error ? 'Unavailable' : selectedEntries.length} detail="Selected from the latest 200 records" /></div>
    <LandUse farmId={farm} farms={directory.farms} crops={directory.crops} loading={directory.loading} error={directory.error} />
    {directory.error && <Alert tone="error" surface={theme}>{directory.error}</Alert>}
    {error ? <Alert tone="error" surface={theme}>{error}</Alert> : loading ? <p role="status">Loading resource history...</p> : <>
      {!selectedEntries.length && <div className="history-no-results"><p>{entries.length ? 'No records match these filters.' : 'No resource records yet.'}</p>{entries.length ? <button type="button" onClick={() => { setFrom(''); setTo(''); setCategory(''); setFarm('') }}>Clear filters</button> : <Link to="/resources#resource-entry">Record resource usage</Link>}</div>}
      <ResourceHistorySection entries={selectedEntries} category={category} totalLoaded={entries.length} />
      <section className="analytics-carbon-history"><header><h2>Carbon impact over time</h2><strong>{formatCo2e(totalCo2eKg)}</strong><p>Monthly estimates using the same factors as the carbon calculator. Missing months are gaps.</p></header>{carbonTrend.some(point => (point.value ?? 0) > 0) ? <TrendChart points={carbonTrend} unit="kg CO2e" label="Monthly estimated emissions" /> : <p>No supported inputs available for an emissions estimate. <Link to="/carbon">Review calculation details</Link></p>}</section>
    </>}
  </div>
}
