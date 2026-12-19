import { CalendarDays, Clock, HeartPulse, TrendingUp, Bird } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { batchFinance, liveChickens, mortalityRate } from '../../../shared/calculations'
import { daysBetween, formatMoney, formatNumber, todayISO } from '../../utils/format'
import Card from '../common/Card'
import useAccess from '../../hooks/useAccess'

/** A short summary of one batch. Full details are on the Batch page. */
export default function BatchInfo({ batch, data }) {
  const { t } = useTranslation()
  const { isWorker } = useAccess()
  const finance = batchFinance(batch, data)
  const items = [
    ['fields.ageDays', daysBetween(batch.receivedDate, todayISO()), Clock],
    ['fields.receivedDate', batch.receivedDate, CalendarDays],
    ['fields.liveChickens', `${formatNumber(liveChickens(batch, data.dailyRecords, data.sales, data.farmType))} / ${formatNumber(batch.initialQty)}`, Bird],
    ['fields.mortalityRate', `${mortalityRate(batch, data.dailyRecords).toFixed(2)}%`, HeartPulse],
    ...(isWorker ? [] : [[finance.profit < 0 ? 'fields.netSoFar' : 'fields.profit', formatMoney(finance.profit), TrendingUp]]),
  ]

  return (
    <Card
      title={`${batch.code} – ${batch.name}`}
      subtitle={t('batch.current')}
      action={<span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-white">{t('batch.active')}</span>}
    >
      <dl className={`grid grid-cols-2 gap-3 md:grid-cols-3 ${isWorker ? 'xl:grid-cols-4' : 'xl:grid-cols-5'}`}>
        {items.map(([key, value, Icon]) => (
          <div key={key} className="flex min-w-0 items-center gap-3 rounded-xl bg-page p-3">
            <Icon size={20} className="hidden shrink-0 text-secondary sm:block" aria-hidden="true" />
            <div className="min-w-0">
              <dt className="text-xs text-muted">{t(key)}</dt>
              <dd className="text-sm font-bold break-words">{value}</dd>
            </div>
          </div>
        ))}
      </dl>
    </Card>
  )
}
