import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '../../utils/format'
import ChartCard from './ChartCard'
import { axisProps, COLORS, tooltipProps } from './chartTheme'

export default function FeedChart({ batch, records }) {
  const { t } = useTranslation()
  const rows = records
    .filter((r) => r.batchId === batch?.id)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14)
    .map((r) => ({ id: r.id, date: r.date, feed: r.feedKg }))

  return (
    <ChartCard
      title={t('charts.feed')}
      subtitle={t('charts.feedSubtitle')}
      rows={rows}
      columns={[
        { key: 'date', label: t('fields.date') },
        { key: 'feed', label: t('fields.feedKg'), align: 'right', render: (r) => formatNumber(r.feed, 1) },
      ]}
    >
      <BarChart data={rows} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
        <CartesianGrid stroke={COLORS.grid} vertical={false} />
        <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} minTickGap={12} {...axisProps} />
        <YAxis width={52} {...axisProps} />
        <Tooltip formatter={(v) => [`${formatNumber(v, 1)} kg`, t('fields.feedKg')]} cursor={{ fill: '#F1F4F2' }} {...tooltipProps} />
        <Bar dataKey="feed" fill={COLORS.green} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
      </BarChart>
    </ChartCard>
  )
}
