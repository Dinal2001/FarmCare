import { AlertTriangle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { formatNumber } from '../../utils/format'
import Button from '../common/Button'

export default function LowStockAlert({ outlook, onBuyFeed }) {
  const { t } = useTranslation()
  if (!outlook.isLow) return null
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-warning bg-warning/10 p-4">
      <AlertTriangle className="shrink-0 text-warning" aria-hidden="true" />
      <div className="min-w-48 flex-1">
        <p className="font-semibold">{t('alerts.lowStockTitle')}</p>
        <p className="text-sm">
          {t('alerts.lowStock', { kg: formatNumber(outlook.stock) })}{' '}
          {outlook.daysLeft !== null && t('alerts.daysLeft', { days: formatNumber(Math.max(outlook.daysLeft, 0), 1) })}
        </p>
      </div>
      <Button onClick={onBuyFeed}>{t('actions.addFeed')}</Button>
    </div>
  )
}
