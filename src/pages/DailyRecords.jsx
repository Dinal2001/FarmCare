import { useState } from 'react'
import { ClipboardList, Egg, Skull, Wheat } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Card from '../components/common/Card'
import StatCard from '../components/dashboard/StatCard'
import PageHeader from '../components/layout/PageHeader'
import RecordTable from '../components/records/RecordTable'
import { AddButton, BatchFilter, DateFilter, filterRows } from '../components/records/Toolbar'
import { useFarmData } from '../context/FarmDataContext'
import useAccess from '../hooks/useAccess'
import useRecordEditor from '../hooks/useRecordEditor'
import { formatNumber } from '../utils/format'

export default function DailyRecords() {
  const { t } = useTranslation()
  const { data } = useFarmData()
  const editor = useRecordEditor()
  const access = useAccess()
  const [filter, setFilter] = useState({ batchId: '', from: '', to: '' })
  const set = (key) => (value) => setFilter((f) => ({ ...f, [key]: value }))
  const code = (id) => data.batches.find((b) => b.id === id)?.code

  const layer = data.farmType === 'layer'
  const rows = filterRows(data.dailyRecords, filter)
  const eggs = rows.reduce((s, r) => s + (r.eggs ?? 0), 0)
  const feed = rows.reduce((s, r) => s + r.feedKg, 0)
  const deaths = rows.reduce((s, r) => s + r.deaths, 0)

  // One line per date, adding up every batch that passed the filter.
  const days = Object.values(
    rows.reduce((map, r) => {
      const day = (map[r.date] ??= { id: r.date, date: r.date, records: 0, feedKg: 0, deaths: 0, eggs: 0 })
      day.records += 1
      day.feedKg += r.feedKg
      day.deaths += r.deaths
      day.eggs += r.eggs ?? 0
      return map
    }, {}),
  )
  const feedColumn = { key: 'feedKg', label: t('fields.feedKg'), align: 'right', render: (r) => formatNumber(r.feedKg, 1) }
  const deathColumn = { key: 'deaths', label: t('fields.deaths'), align: 'right' }
  const eggColumn = { key: 'eggs', label: t('fields.eggs'), align: 'right', render: (r) => formatNumber(r.eggs ?? 0) }

  return (
    <div className="space-y-4">
      <PageHeader title={t('pages.dailyTitle')} subtitle={t('pages.dailySubtitle')}>
        <AddButton label={t('actions.addDaily')} onClick={() => editor.add('dailyRecords')} />
      </PageHeader>
      <Card>
        <div className="grid gap-3 sm:grid-cols-3">
          <BatchFilter value={filter.batchId} onChange={set('batchId')} />
          <DateFilter label={t('fields.from')} value={filter.from} onChange={set('from')} />
          <DateFilter label={t('fields.to')} value={filter.to} onChange={set('to')} />
        </div>
      </Card>
      <div className={`grid gap-3 ${layer ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'}`}>
        <StatCard icon={ClipboardList} label={t('stats.records')} value={formatNumber(rows.length)} detail={t('common.filtered')} />
        <StatCard icon={Wheat} label={t('stats.feedUsed')} value={`${formatNumber(feed, 1)} kg`} detail={t('common.filtered')} />
        {layer && <StatCard icon={Egg} label={t('stats.eggsCollected')} value={formatNumber(eggs)} detail={t('common.filtered')} />}
        <StatCard icon={Skull} tone="danger" label={t('stats.totalDeaths')} value={formatNumber(deaths)} detail={t('common.filtered')} />
      </div>
      <Card title={t('pages.records')}>
        <RecordTable
          caption={t('pages.records')}
          rows={rows}
          emptyMessage={t('records.empty')}
          onEdit={(r) => editor.edit('dailyRecords', r)}
          onDelete={access.canDelete ? (r) => editor.remove('dailyRecords', r) : undefined}
          columns={[
            { key: 'date', label: t('fields.date') },
            { key: 'batchId', label: t('fields.batch'), render: (r) => code(r.batchId) },
            { key: 'feedType', label: t('fields.feedType'), render: (r) => (r.feedType ? t(`feedTypes.${r.feedType}`) : '—') },
            feedColumn,
            deathColumn,
            ...(layer
              ? [eggColumn, { key: 'brokenEggs', label: t('fields.brokenEggs'), align: 'right', render: (r) => formatNumber(r.brokenEggs ?? 0) }]
              : [{ key: 'avgWeightKg', label: t('fields.avgWeight'), align: 'right', render: (r) => r.avgWeightKg ?? '—' }]),
            { key: 'notes', label: t('fields.notes') },
          ]}
        />
      </Card>
      <Card title={t('pages.dailySummary')}>
        <RecordTable
          caption={t('pages.dailySummary')}
          rows={days}
          emptyMessage={t('records.empty')}
          columns={[{ key: 'date', label: t('fields.date') }, { key: 'records', label: t('stats.records'), align: 'right' }, feedColumn, ...(layer ? [eggColumn] : []), deathColumn]}
        />
      </Card>
      {editor.dialogs}
    </div>
  )
}
