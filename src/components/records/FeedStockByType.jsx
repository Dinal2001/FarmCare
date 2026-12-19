import { Wheat } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { feedTypesFor } from '../../../shared/calculations'
import { formatNumber } from '../../utils/format'
import StatCard from '../dashboard/StatCard'

/** One stock card per feed type. */
export default function FeedStockByType({ outlook, farmType }) {
  const { t } = useTranslation()
  const { byType, type: current, isLow } = outlook
  const types = feedTypesFor(farmType)
  return (
    <>
      <div className={`grid gap-3 ${types.length > 3 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'}`}>
        {types.map((type) => (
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
