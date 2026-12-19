import { useState } from 'react'
import { CheckCircle2, Eye, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import ConfirmDialog from '../components/common/ConfirmDialog'
import EmptyState from '../components/common/EmptyState'
import Modal from '../components/common/Modal'
import PageHeader from '../components/layout/PageHeader'
import { Tabs } from '../components/records/Toolbar'
import { useFarmData } from '../context/FarmDataContext'
import { useToast } from '../context/ToastContext'
import useAccess from '../hooks/useAccess'
import useRecordEditor from '../hooks/useRecordEditor'
import { batchFinance, liveChickens, mortalityRate, totalDeaths, totalSold } from '../../shared/calculations'
import { daysBetween, formatMoney, formatNumber, todayISO } from '../utils/format'

function Details({ items }) {
  const { t } = useTranslation()
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
      {items.map(([key, value]) => (
        <div key={key} className="min-w-0">
          <dt className="text-xs text-muted">{t(key)}</dt>
          <dd className="text-sm font-semibold break-words">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function Batches() {
  const { t } = useTranslation()
  const { data, updateItem } = useFarmData()
  const showToast = useToast()
  const editor = useRecordEditor()
  const access = useAccess()
  const [tab, setTab] = useState('active')
  const [viewing, setViewing] = useState(null)
  const [changing, setChanging] = useState(null)

  const list = data.batches.filter((b) => b.status === tab).reverse()
  const live = (b) => liveChickens(b, data.dailyRecords, data.sales, data.farmType)

  const changeStatus = async () => {
    const { batch } = changing
    try {
      await updateItem('batches', batch.id, { ...batch, status: batch.status === 'active' ? 'completed' : 'active' })
      setChanging(null)
      showToast('forms.saved')
    } catch {
      setChanging({ batch, error: t('forms.saveFailed') })
    }
  }

  const summary = (b) => [
    ['fields.receivedDate', b.receivedDate],
    ['fields.liveChickens', `${formatNumber(live(b))} / ${formatNumber(b.initialQty)}`],
    ['fields.breed', b.breed],
    ['fields.mortalityRate', `${mortalityRate(b, data.dailyRecords).toFixed(2)}%`],
  ]

  const fullDetails = (b) => {
    const finance = batchFinance(b, data)
    return [
      ['fields.batchId', b.code],
      ['fields.batchName', b.name],
      ['fields.supplier', b.supplier],
      ['fields.ageDays', b.status === 'active' ? daysBetween(b.receivedDate, todayISO()) : '—'],
      ...summary(b),
      ['fields.deaths', formatNumber(totalDeaths(data.dailyRecords, b.id))],
      ...(data.farmType === 'layer' ? [['fields.eggs', formatNumber(data.dailyRecords.filter((r) => r.batchId === b.id).reduce((s, r) => s + (r.eggs ?? 0), 0))]] : []),
      ['fields.quantitySold', formatNumber(totalSold(data.sales, b.id))],
      ['fields.feedKg', formatNumber(data.dailyRecords.filter((r) => r.batchId === b.id).reduce((s, r) => s + r.feedKg, 0), 1)],
      ['fields.purchaseCost', formatMoney(b.purchaseCost)],
      ...(access.isWorker
        ? []
        : [
            ['fields.expenses', formatMoney(finance.totalExpenses)],
            ['fields.income', formatMoney(finance.income)],
            ['fields.profit', formatMoney(finance.profit)],
          ]),
    ]
  }

  return (
    <div className="space-y-4">
      <PageHeader title={t('pages.batchesTitle')} subtitle={t('pages.batchesSubtitle')}>
        <Button onClick={() => editor.add('batches')}>
          <Plus size={18} aria-hidden="true" />
          {t('actions.addBatch')}
        </Button>
      </PageHeader>
      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'active', label: t('batch.activeTab') },
          { id: 'completed', label: t('batch.historyTab') },
        ]}
      />

      {!list.length && (
        <Card>
          <EmptyState message={t(tab === 'active' ? 'batch.none' : 'batch.noHistory')} />
        </Card>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {list.map((b) => (
          <Card
            key={b.id}
            title={`${b.code} – ${b.name}`}
            action={<span className="rounded-full bg-secondary/15 px-3 py-1 text-xs font-semibold text-secondary">{t(`batch.${b.status}`)}</span>}
          >
            <Details items={summary(b)} />
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setViewing(b.id)}>
                <Eye size={17} aria-hidden="true" />
                {t('common.view')}
              </Button>
              {access.canEdit('batches', b) && (
                <>
                  <Button variant="outline" onClick={() => editor.edit('batches', b)}>
                    <Pencil size={17} aria-hidden="true" />
                    {t('common.edit')}
                  </Button>
                  <Button variant="outline" onClick={() => setChanging({ batch: b })}>
                    {b.status === 'active' ? <CheckCircle2 size={17} aria-hidden="true" /> : <RotateCcw size={17} aria-hidden="true" />}
                    {t(b.status === 'active' ? 'batch.complete' : 'batch.reopen')}
                  </Button>
                </>
              )}
              {access.canDelete && (
                <Button variant="outline" className="text-danger" onClick={() => editor.remove('batches', b)}>
                  <Trash2 size={17} aria-hidden="true" />
                  {t('common.delete')}
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>

      {viewing && data.batches.some((b) => b.id === viewing) && (
        <Modal title={t('batch.details')} onClose={() => setViewing(null)}>
          <Details items={fullDetails(data.batches.find((b) => b.id === viewing))} />
        </Modal>
      )}
      {changing && (
        <ConfirmDialog
          title={t(changing.batch.status === 'active' ? 'batch.complete' : 'batch.reopen')}
          message={
            changing.batch.status === 'active'
              ? t('batch.completeConfirm', { code: changing.batch.code, live: formatNumber(live(changing.batch)) })
              : t('batch.reopenConfirm', { code: changing.batch.code })
          }
          confirmLabel={t(changing.batch.status === 'active' ? 'batch.complete' : 'batch.reopen')}
          error={changing.error}
          onConfirm={changeStatus}
          onCancel={() => setChanging(null)}
        />
      )}
      {editor.dialogs}
    </div>
  )
}
