import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '../../utils/format'
import ChartCard from './ChartCard'
import { animate, axisProps, COLORS, tooltipProps } from './chartTheme'

const DAYS = 14

/** Eggs collected on each recorded day, for one flock. */
export default function EggChart({ batch, records }) {
  const { t } = useTranslation()
  const rows = records
    .filter((r) => r.batchId === batch?.id)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-DAYS)
    .map((r) => ({ id: r.id, date: r.date, eggs: r.eggs ?? 0, broken: r.brokenEggs ?? 0 }))

  return (
    <ChartCard
      title={t('charts.eggs')}
      subtitle={t('charts.eggsSubtitle', { days: DAYS })}
      rows={rows}
      columns={[
        { key: 'date', label: t('fields.date') },
        { key: 'eggs', label: t('fields.eggs'), align: 'right', render: (r) => formatNumber(r.eggs) },
        { key: 'broken', label: t('fields.brokenEggs'), align: 'right', render: (r) => formatNumber(r.broken) },
      ]}
    >
      <BarChart data={rows} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
        <CartesianGrid stroke={COLORS.grid} strokeDasharray="4 4" vertical={false} />
        <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} minTickGap={12} {...axisProps} />
        <YAxis width={52} {...axisProps} />
        <Tooltip formatter={(v) => [formatNumber(v), t('fields.eggs')]} cursor={{ fill: 'var(--color-page)' }} {...tooltipProps} />
        <Bar dataKey="eggs" fill={COLORS.green} radius={[8, 8, 8, 8]} maxBarSize={26} isAnimationActive={animate} />
      </BarChart>
    </ChartCard>
  )
}
