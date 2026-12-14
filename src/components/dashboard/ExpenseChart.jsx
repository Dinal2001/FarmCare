import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import { useTranslation } from 'react-i18next'
import { batchFinance } from '../../../shared/calculations'
import { formatMoney, formatMoneyShort } from '../../utils/format'
import ChartCard from './ChartCard'
import { axisProps, COLORS, tooltipProps, animate } from './chartTheme'

export default function ExpenseChart({ data }) {
  const { t } = useTranslation()
  const rows = data.batches.map((batch) => {
    const { income, totalExpenses, profit } = batchFinance(batch, data)
    return { id: batch.id, batch: batch.code, income, expenses: totalExpenses, profit }
  })
  const money = (key) => (r) => formatMoney(r[key])

  return (
    <ChartCard
      title={t('charts.incomeExpenses')}
      subtitle={t('charts.incomeExpensesSubtitle')}
      legend={[
        { label: t('fields.income'), color: COLORS.green },
        { label: t('fields.expenses'), color: COLORS.amber },
      ]}
      rows={rows}
      columns={[
        { key: 'batch', label: t('fields.batch') },
        { key: 'income', label: t('fields.income'), align: 'right', render: money('income') },
        { key: 'expenses', label: t('fields.expenses'), align: 'right', render: money('expenses') },
        { key: 'profit', label: t('fields.profit'), align: 'right', render: money('profit') },
      ]}
    >
      <BarChart data={rows} barGap={2} margin={{ top: 8, right: 4, left: 8, bottom: 0 }}>
        <CartesianGrid stroke={COLORS.grid} vertical={false} />
        <XAxis dataKey="batch" {...axisProps} />
        <YAxis width={68} tickFormatter={formatMoneyShort} {...axisProps} />
        <Tooltip formatter={(v, name) => [formatMoney(v), name]} cursor={{ fill: 'var(--color-page)' }} {...tooltipProps} />
        <Bar dataKey="income" name={t('fields.income')} fill={COLORS.green} radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={animate} />
        <Bar dataKey="expenses" name={t('fields.expenses')} fill={COLORS.amber} radius={[4, 4, 0, 0]} maxBarSize={40} isAnimationActive={animate} />
      </BarChart>
    </ChartCard>
  )
}
