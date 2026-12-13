import { Receipt, ShoppingCart, Wheat } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { formatMoney, formatNumber } from '../../utils/format'
import Card from '../common/Card'
import DataTable from '../common/DataTable'

/** Money and stock events. Daily records have their own table. */
export default function RecentActivities({ data }) {
  const { t } = useTranslation()
  const code = (id) => data.batches.find((b) => b.id === id)?.code
  const rows = [
    ...data.feedPurchases.map((p) => ({ ...p, icon: Wheat, text: `${t('activity.feed', { kg: formatNumber(p.kg) })}${p.feedType ? ` – ${t(`feedTypes.${p.feedType}`)}` : ''}`, value: p.cost })),
    ...data.expenses.map((e) => ({ ...e, icon: Receipt, text: t(`categories.${e.category}`), value: e.amount })),
    ...data.sales.map((s) => ({ ...s, icon: ShoppingCart, text: t('activity.sale', { count: formatNumber(s.quantity) }), value: s.total })),
  ]
    // Newest first; among equal dates, the one added last comes first.
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6)

  return (
    <Card title={t('activity.title')}>
      <DataTable
        caption={t('activity.title')}
        rows={rows}
        columns={[
          { key: 'date', label: t('fields.date') },
          {
            key: 'text',
            label: t('fields.activity'),
            render: ({ icon: Icon, text }) => (
              <span className="flex items-center gap-2">
                <Icon size={16} className="shrink-0 text-secondary" aria-hidden="true" />
                {text}
              </span>
            ),
          },
          { key: 'batchId', label: t('fields.batch'), render: (r) => code(r.batchId) },
          { key: 'value', label: t('fields.amount'), align: 'right', render: (r) => formatMoney(r.value) },
        ]}
      />
    </Card>
  )
}
