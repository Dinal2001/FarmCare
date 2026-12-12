import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { batchFinance, liveChickens, mortalityRate } from '../../../shared/calculations'
import { daysBetween, formatMoney, formatNumber, todayISO } from '../../utils/format'
import Button from '../common/Button'
import Card from '../common/Card'
import EmptyState from '../common/EmptyState'

export default function BatchInfo({ batch, data, onAddBatch }) {
  const { t } = useTranslation()
  const addButton = (
    <Button variant="outline" onClick={onAddBatch}>
      <Plus size={18} aria-hidden="true" />
      {t('actions.addBatch')}
    </Button>
  )
  if (!batch) {
    return (
      <Card title={t('batch.current')}>
        <EmptyState message={t('batch.none')} />
        <div className="flex justify-center">{addButton}</div>
      </Card>
    )
  }

  const finance = batchFinance(batch, data)
  const items = [
    ['fields.batchId', batch.code],
    ['fields.batchName', batch.name],
    ['fields.receivedDate', batch.receivedDate],
    ['fields.ageDays', daysBetween(batch.receivedDate, todayISO())],
    ['fields.breed', batch.breed],
    ['fields.supplier', batch.supplier],
    ['fields.liveChickens', `${formatNumber(liveChickens(batch, data.dailyRecords, data.sales))} / ${formatNumber(batch.initialQty)}`],
    ['fields.mortalityRate', `${mortalityRate(batch, data.dailyRecords).toFixed(2)}%`],
    ['fields.income', formatMoney(finance.income)],
    [finance.profit < 0 ? 'fields.netSoFar' : 'fields.profit', formatMoney(finance.profit)],
  ]

  return (
    <Card
      title={t('batch.current')}
      action={
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-secondary/15 px-3 py-1 text-xs font-semibold text-secondary">{t('batch.active')}</span>
          {addButton}
        </div>
      }
    >
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-5">
        {items.map(([key, value]) => (
          <div key={key} className="min-w-0">
            <dt className="text-xs text-muted">{t(key)}</dt>
            <dd className="text-sm font-semibold break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}
