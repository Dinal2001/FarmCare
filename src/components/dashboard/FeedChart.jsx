import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Rectangle, Tooltip, XAxis, YAxis } from 'recharts'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '../../utils/format'
import ChartCard from './ChartCard'
import { animate, axisProps, COLORS, tooltipProps } from './chartTheme'

const PERIODS = [7, 14, 30]

export default function FeedChart({ batch, records, className }) {
  const { t } = useTranslation()
  const [days, setDays] = useState(14)
  const rows = records
    .filter((r) => r.batchId === batch?.id)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-days)
    .map((r) => ({ id: r.id, date: r.date, feed: r.feedKg }))

  return (
    <ChartCard
      className={className}
      title={t('charts.feed')}
      subtitle={t('charts.feedPeriod', { days })}
      rows={rows}
      columns={[
        { key: 'date', label: t('fields.date') },
        { key: 'feed', label: t('fields.feedKg'), align: 'right', render: (r) => formatNumber(r.feed, 1) },
      ]}
      controls={
        <select
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          aria-label={t('charts.period')}
          className="min-h-9 cursor-pointer rounded-lg border border-line bg-card px-2 text-xs font-medium"
        >
          {PERIODS.map((n) => (
            <option key={n} value={n}>{t('charts.lastDays', { days: n })}</option>
          ))}
        </select>
      }
    >
      <BarChart data={rows} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
        <CartesianGrid stroke={COLORS.grid} strokeDasharray="4 4" vertical={false} />
        <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} minTickGap={12} {...axisProps} />
        <YAxis width={52} {...axisProps} />
        <Tooltip formatter={(v) => [`${formatNumber(v, 1)} kg`, t('fields.feedKg')]} cursor={{ fill: 'var(--color-page)' }} {...tooltipProps} />
        {/* The most recent day is drawn darker. */}
        <Bar
          dataKey="feed"
          maxBarSize={26}
          isAnimationActive={animate}
          shape={(props) => <Rectangle {...props} radius={[8, 8, 8, 8]} fill={props.index === rows.length - 1 ? 'var(--chart-latest)' : 'var(--chart-bar)'} />}
        />
      </BarChart>
    </ChartCard>
  )
}
