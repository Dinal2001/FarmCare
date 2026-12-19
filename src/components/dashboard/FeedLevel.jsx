import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { feedTypesFor } from '../../../shared/calculations'
import { formatNumber } from '../../utils/format'
import Card from '../common/Card'

const R = 52
const LENGTH = 2 * Math.PI * R

/** How much of the feed bought is still in the store. */
export default function FeedLevel({ outlook, bought, farmType }) {
  const { t } = useTranslation()
  const types = feedTypesFor(farmType)
  const share = bought > 0 ? Math.min(Math.max(outlook.stock / bought, 0), 1) : 0
  // Start empty so the ring draws itself in.
  const [drawn, setDrawn] = useState(0)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(share))
    return () => cancelAnimationFrame(frame)
  }, [share])
  const most = Math.max(...types.map((type) => outlook.byType[type]), 1)

  return (
    <Card title={t('charts.feedLevel')} subtitle={t('charts.feedLevelNote')}>
      <div className="relative mx-auto size-40">
        <svg viewBox="0 0 128 128" className="size-full -rotate-90" aria-hidden="true">
          <circle cx="64" cy="64" r={R} fill="none" stroke="var(--color-line)" strokeWidth="14" />
          <circle
            cx="64" cy="64" r={R} fill="none" strokeWidth="14" strokeLinecap="round"
            stroke={outlook.isLow ? 'var(--chart-amber)' : 'var(--chart-green)'}
            strokeDasharray={LENGTH}
            strokeDashoffset={LENGTH * (1 - drawn)}
            className="transition-[stroke-dashoffset] duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <span className="text-3xl font-bold">{Math.round(share * 100)}%</span>
          <span className="text-xs text-muted">{t('charts.remaining')}</span>
        </div>
      </div>

      <ul className="mt-4 space-y-2.5">
        {types.map((type) => (
          <li key={type}>
            <div className="flex justify-between gap-2 text-xs">
              <span className="font-medium">{t(`feedTypes.${type}`)}</span>
              <span className="text-muted tabular-nums">{formatNumber(outlook.byType[type], 1)} kg</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
              <div
                className={`h-full rounded-full transition-[width] duration-1000 ease-out ${outlook.isLow && outlook.type === type ? 'bg-warning' : 'bg-secondary'}`}
                style={{ width: `${drawn ? (Math.max(outlook.byType[type], 0) / most) * 100 : 0}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
      {outlook.isLow && <p className="mt-3 text-xs font-medium text-danger">{t('alerts.lowStockTitle')}</p>}
    </Card>
  )
}
