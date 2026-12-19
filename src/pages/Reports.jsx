import { useState } from 'react'
import { Bird, Coins, Egg, Skull, TrendingUp, Utensils, Wallet, Users, Layers } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import { useTranslation } from 'react-i18next'
import Card from '../components/common/Card'
import DataTable from '../components/common/DataTable'
import ChartCard from '../components/dashboard/ChartCard'
import { axisProps, COLORS, tooltipProps } from '../components/dashboard/chartTheme'
import StatCard from '../components/dashboard/StatCard'
import PageHeader from '../components/layout/PageHeader'
import { BatchFilter, DateFilter } from '../components/records/Toolbar'
import { useFarmData } from '../context/FarmDataContext'
import { buildReport } from '../../shared/reports'
import { formatMoney, formatMoneyShort, formatNumber } from '../utils/format'

export default function Reports() {
  const { t } = useTranslation()
  const { data } = useFarmData()
  const [filter, setFilter] = useState({ batchId: '', from: '', to: '' })
  const set = (key) => (value) => setFilter((f) => ({ ...f, [key]: value }))
  const layer = data.farmType === 'layer'
  const { rows, totals } = buildReport(data, filter)

  const categories = [
    ['chicks', 'chicks'], ['feedCost', 'feed'], ['medicine', 'medicine'], ['electricity', 'electricity'],
    ['water', 'water'], ['transport', 'transport'], ['other', 'other'],
  ].map(([key, name]) => ({ id: key, label: t(`categories.${name}`), amount: totals[key] }))

  const money = (key, label) => ({ key, label, align: 'right', render: (r) => formatMoney(r[key]) })
  const count = (key, label) => ({ key, label, align: 'right', render: (r) => formatNumber(r[key], 1) })

  return (
    <div className="space-y-4">
      <PageHeader title={t('pages.reportsTitle')} subtitle={t('pages.reportsSubtitle')} />
      <Card>
        <div className="grid gap-3 sm:grid-cols-3">
          <BatchFilter value={filter.batchId} onChange={set('batchId')} />
          <DateFilter label={t('fields.from')} value={filter.from} onChange={set('from')} />
          <DateFilter label={t('fields.to')} value={filter.to} onChange={set('to')} />
        </div>
      </Card>
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4">
        {layer ? (
          <StatCard icon={Egg} label={t('stats.eggsCollected')} value={formatNumber(totals.eggs)} detail={t('common.filtered')} />
        ) : (
          <StatCard icon={Layers} label={t('stats.batches')} value={formatNumber(rows.length)} detail={t('common.filtered')} />
        )}
        <StatCard icon={Users} label={t('stats.received')} value={formatNumber(totals.received)} detail={t('common.filtered')} />
        <StatCard icon={Skull} tone="danger" label={t('stats.totalDeaths')} value={formatNumber(totals.deaths)} detail={t('common.filtered')} />
        <StatCard icon={Bird} label={t('fields.liveChickens')} value={formatNumber(totals.live)} detail={t('stats.atEndDate')} />
        <StatCard icon={Utensils} label={t('stats.feedUsed')} value={`${formatNumber(totals.feedKg, 1)} kg`} detail={t('common.filtered')} />
        <StatCard icon={Wallet} label={t('stats.totalExpenses')} value={formatMoney(totals.expenses)} detail={t('common.filtered')} />
        <StatCard icon={Coins} label={t('stats.totalSales')} value={formatMoney(totals.sales)} detail={t('common.filtered')} />
        <StatCard icon={TrendingUp} tone={totals.profit < 0 ? 'danger' : 'default'} label={t('fields.profit')} value={formatMoney(totals.profit)} detail={t('stats.incomeMinusExpenses')} />
      </div>
      <ChartCard
        title={t('pages.byCategory')}
        rows={rows.length ? categories : []}
        columns={[{ key: 'label', label: t('fields.category') }, money('amount', t('fields.amount'))]}
      >
        <BarChart data={categories} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
          <CartesianGrid stroke={COLORS.grid} horizontal={false} />
          <XAxis type="number" tickFormatter={formatMoneyShort} {...axisProps} />
          <YAxis type="category" dataKey="label" width={100} {...axisProps} />
          <Tooltip formatter={(v) => [formatMoney(v), t('fields.amount')]} cursor={{ fill: 'var(--color-page)' }} {...tooltipProps} />
          <Bar dataKey="amount" fill={COLORS.green} radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false} />
        </BarChart>
      </ChartCard>
      <Card title={t('pages.batchSummary')}>
        <DataTable
          caption={t('pages.batchSummary')}
          rows={rows}
          columns={[
            { key: 'code', label: t('fields.batch') },
            count('received', t('stats.received')),
            count('deaths', t('fields.deaths')),
            count('live', t('fields.liveChickens')),
            ...(layer ? [count('eggs', t('fields.eggs')), count('brokenEggs', t('fields.brokenEggs'))] : []),
            count('feedKg', t('fields.feedKg')),
            money('expenses', t('fields.expenses')),
            money('sales', t('fields.income')),
            money('profit', t('fields.profit')),
          ]}
        />
      </Card>
    </div>
  )
}
