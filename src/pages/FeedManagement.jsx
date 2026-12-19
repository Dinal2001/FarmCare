import { useState } from 'react'
import { ShoppingBag, Utensils, Wheat } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Card from '../components/common/Card'
import LowStockAlert from '../components/dashboard/LowStockAlert'
import StatCard from '../components/dashboard/StatCard'
import PageHeader from '../components/layout/PageHeader'
import FeedStockByType from '../components/records/FeedStockByType'
import RecordTable from '../components/records/RecordTable'
import { AddButton, Tabs } from '../components/records/Toolbar'
import { useFarmData } from '../context/FarmDataContext'
import useAccess from '../hooks/useAccess'
import useRecordEditor from '../hooks/useRecordEditor'
import { feedOutlook } from '../../shared/calculations'
import { formatMoney, formatNumber } from '../utils/format'

export default function FeedManagement() {
  const { t } = useTranslation()
  const { data } = useFarmData()
  const editor = useRecordEditor()
  const access = useAccess()
  const [tab, setTab] = useState('purchases')
  const code = (id) => data.batches.find((b) => b.id === id)?.code

  const activeIds = data.batches.filter((b) => b.status === 'active').map((b) => b.id)
  const outlook = feedOutlook(data.feedPurchases, data.dailyRecords, activeIds, data.farmType)
  const bought = data.feedPurchases.reduce((s, r) => s + r.kg, 0)
  const used = data.dailyRecords.reduce((s, r) => s + r.feedKg, 0)
  const spent = data.feedPurchases.reduce((s, r) => s + r.cost, 0)
  const base = [
    { key: 'date', label: t('fields.date') },
    { key: 'batchId', label: t('fields.batch'), render: (r) => code(r.batchId) },
    { key: 'feedType', label: t('fields.feedType'), render: (r) => (r.feedType ? t(`feedTypes.${r.feedType}`) : '—') },
  ]

  return (
    <div className="space-y-4">
      <PageHeader title={t('pages.feedTitle')} subtitle={t('pages.feedSubtitle')}>
        <div className="flex flex-wrap gap-2">
          <AddButton label={t('actions.addFeed')} onClick={() => editor.add('feedPurchases')} />
          <AddButton label={t('actions.recordFeed')} onClick={() => editor.add('dailyRecords')} />
        </div>
      </PageHeader>
      <LowStockAlert outlook={outlook} onBuyFeed={() => editor.add('feedPurchases')} />
      <FeedStockByType outlook={outlook} farmType={data.farmType} />
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard icon={Wheat} tone={outlook.isLow ? 'warning' : 'default'} label={t('stats.feedStock')} value={`${formatNumber(outlook.stock, 1)} kg`} detail={t('stats.boughtMinusUsed')} />
        <StatCard icon={ShoppingBag} label={t('stats.feedBought')} value={`${formatNumber(bought, 1)} kg`} detail={access.isWorker ? t('stats.allBatches') : formatMoney(spent)} />
        <StatCard icon={Utensils} label={t('stats.feedUsed')} value={`${formatNumber(used, 1)} kg`} detail={t('stats.allBatches')} />
      </div>
      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'purchases', label: t('pages.purchaseHistory') },
          { id: 'usage', label: t('pages.usageHistory') },
        ]}
      />
      <Card>
        {tab === 'purchases' ? (
          <RecordTable
            key="purchases"
            caption={t('pages.purchaseHistory')}
            rows={data.feedPurchases}
            onEdit={(r) => editor.edit('feedPurchases', r)}
            onDelete={access.canDelete ? (r) => editor.remove('feedPurchases', r) : undefined}
            canEdit={(r) => access.canEdit('feedPurchases', r)}
            columns={[
              ...base,
              { key: 'kg', label: t('fields.quantityKg'), align: 'right', render: (r) => formatNumber(r.kg, 1) },
              { key: 'cost', label: t('fields.amount'), align: 'right', render: (r) => formatMoney(r.cost) },
              { key: 'supplier', label: t('fields.supplier') },
            ]}
          />
        ) : (
          // Usage is the feed entered in daily records, so it is never typed twice.
          <RecordTable
            key="usage"
            caption={t('pages.usageHistory')}
            rows={data.dailyRecords.filter((r) => r.feedKg > 0)}
            onEdit={(r) => editor.edit('dailyRecords', r)}
            onDelete={access.canDelete ? (r) => editor.remove('dailyRecords', r) : undefined}
            columns={[...base, { key: 'feedKg', label: t('fields.feedKg'), align: 'right', render: (r) => formatNumber(r.feedKg, 1) }]}
          />
        )}
      </Card>
      {editor.dialogs}
    </div>
  )
}
