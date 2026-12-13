import { CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts'
import { useTranslation } from 'react-i18next'
import { daysBetween } from '../../utils/format'
import ChartCard from './ChartCard'
import { axisProps, COLORS, tooltipProps, animate } from './chartTheme'

export default function ChickenGrowthChart({ batch, records }) {
  const { t } = useTranslation()
  const rows = records
    .filter((r) => r.batchId === batch?.id && r.avgWeightKg != null)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((r) => ({ id: r.id, date: r.date, day: daysBetween(batch.receivedDate, r.date), weight: r.avgWeightKg }))

  return (
    <ChartCard
      title={t('charts.growth')}
      subtitle={t('charts.growthSubtitle')}
      rows={rows}
      columns={[
        { key: 'date', label: t('fields.date') },
        { key: 'day', label: t('fields.ageDays'), align: 'right' },
        { key: 'weight', label: t('fields.avgWeight'), align: 'right' },
      ]}
    >
      <LineChart data={rows} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={COLORS.grid} vertical={false} />
        <XAxis dataKey="day" type="number" domain={['dataMin', 'dataMax']} ticks={rows.map((r) => r.day)} tickFormatter={(day) => t('charts.day', { day })} {...axisProps} />
        <YAxis unit=" kg" width={68} tickCount={5} {...axisProps} />
        <Tooltip formatter={(v) => [`${v} kg`, t('fields.avgWeight')]} labelFormatter={(day) => t('charts.day', { day })} {...tooltipProps} />
        <Line type="monotone" dataKey="weight" stroke={COLORS.green} strokeWidth={2} dot={{ r: 4, fill: COLORS.green }} isAnimationActive={animate} />
      </LineChart>
    </ChartCard>
  )
}
