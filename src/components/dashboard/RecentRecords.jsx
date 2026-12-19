import { useTranslation } from 'react-i18next'
import { formatNumber } from '../../utils/format'
import Card from '../common/Card'
import DataTable from '../common/DataTable'

export default function RecentRecords({ data }) {
  const { t } = useTranslation()
  const layer = data.farmType === 'layer'
  const code = (id) => data.batches.find((b) => b.id === id)?.code
  const rows = [...data.dailyRecords].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6)

  return (
    <Card title={t('records.recent')}>
      <DataTable
        caption={t('records.recent')}
        rows={rows}
        emptyMessage={t('records.empty')}
        columns={[
          { key: 'date', label: t('fields.date') },
          { key: 'batchId', label: t('fields.batch'), render: (r) => code(r.batchId) },
          { key: 'feedKg', label: t('fields.feedKg'), align: 'right', render: (r) => formatNumber(r.feedKg, 1) },
          { key: 'deaths', label: t('fields.deaths'), align: 'right' },
          layer
            ? { key: 'eggs', label: t('fields.eggs'), align: 'right', render: (r) => formatNumber(r.eggs ?? 0) }
            : { key: 'avgWeightKg', label: t('fields.avgWeight'), align: 'right', render: (r) => r.avgWeightKg ?? '—' },
        ]}
      />
    </Card>
  )
}
