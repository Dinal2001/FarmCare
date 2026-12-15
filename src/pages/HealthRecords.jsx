import { useState } from 'react'
import { BellRing } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Card from '../components/common/Card'
import PageHeader from '../components/layout/PageHeader'
import RecordTable from '../components/records/RecordTable'
import { AddButton, BatchFilter, filterRows } from '../components/records/Toolbar'
import { useFarmData } from '../context/FarmDataContext'
import useAccess from '../hooks/useAccess'
import useRecordEditor from '../hooks/useRecordEditor'
import { upcomingReminders } from '../utils/reminders'

export default function HealthRecords() {
  const { t } = useTranslation()
  const { data } = useFarmData()
  const editor = useRecordEditor()
  const access = useAccess()
  const [batchId, setBatchId] = useState('')
  const code = (id) => data.batches.find((b) => b.id === id)?.code
  const reminders = upcomingReminders(data)

  return (
    <div className="space-y-4">
      <PageHeader title={t('pages.healthTitle')} subtitle={t('pages.healthSubtitle')}>
        <AddButton label={t('actions.addHealth')} onClick={() => editor.add('healthRecords')} />
      </PageHeader>
      {reminders.length > 0 && (
        <div className="rounded-xl border border-warning bg-warning/10 p-4">
          <p className="flex items-center gap-2 font-semibold">
            <BellRing size={18} className="text-warning" aria-hidden="true" />
            {t('pages.reminders')}
          </p>
          <ul className="mt-2 space-y-1 text-sm">
            {reminders.map((r) => (
              <li key={r.id}>{`${r.nextDate} – ${r.title} (${code(r.batchId)})`}</li>
            ))}
          </ul>
        </div>
      )}
      <Card>
        <div className="max-w-sm">
          <BatchFilter value={batchId} onChange={setBatchId} />
        </div>
      </Card>
      <Card title={t('pages.healthHistory')}>
        <RecordTable
          caption={t('pages.healthHistory')}
          rows={filterRows(data.healthRecords, { batchId })}
          onEdit={(r) => editor.edit('healthRecords', r)}
          onDelete={access.canDelete ? (r) => editor.remove('healthRecords', r) : undefined}
          columns={[
            { key: 'date', label: t('fields.date') },
            { key: 'batchId', label: t('fields.batch'), render: (r) => code(r.batchId) },
            { key: 'type', label: t('fields.healthType'), render: (r) => t(`healthTypes.${r.type}`) },
            { key: 'title', label: t('fields.healthTitle') },
            { key: 'nextDate', label: t('fields.nextDateShort'), render: (r) => r.nextDate || '—' },
            { key: 'notes', label: t('fields.notes') },
          ]}
        />
      </Card>
      <p className="text-xs text-muted">{t('forms.healthHint')}</p>
      {editor.dialogs}
    </div>
  )
}
