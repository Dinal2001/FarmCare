import { Wheat } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { FEED_TYPES } from '../../../shared/calculations'
import { formatNumber } from '../../utils/format'
import StatCard from '../dashboard/StatCard'

/** One stock card per feed type. */
export default function FeedStockByType({ outlook }) {
  const { t } = useTranslation()
  const { byType, type: current, isLow } = outlook
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        {FEED_TYPES.map((type) => (
          <StatCard
            key={type}
            icon={Wheat}
            tone={isLow && type === current ? 'warning' : 'default'}
            label={t(`feedTypes.${type}`)}
            value={`${formatNumber(byType[type], 1)} kg`}
            detail={t(type === current ? 'stats.inUseNow' : 'stats.boughtMinusUsed')}
          />
        ))}
      </div>
      {Math.abs(byType.unset) > 0.001 && (
        <p className="rounded-xl border border-warning bg-warning/10 p-3 text-sm">
          {t('alerts.unsetFeed', { kg: formatNumber(byType.unset, 1) })}
        </p>
      )}
    </>
  )
}
