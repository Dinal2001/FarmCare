import { useState } from 'react'
import { Coins, TrendingUp, Wallet } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Card from '../components/common/Card'
import DataTable from '../components/common/DataTable'
import StatCard from '../components/dashboard/StatCard'
import PageHeader from '../components/layout/PageHeader'
import RecordTable from '../components/records/RecordTable'
import { AddButton, BatchFilter, Tabs, filterRows } from '../components/records/Toolbar'
import { useFarmData } from '../context/FarmDataContext'
import useAccess from '../hooks/useAccess'
import useRecordEditor from '../hooks/useRecordEditor'
import { buildReport } from '../../shared/reports'
import { formatMoney, formatNumber } from '../utils/format'

export default function ExpensesSales() {
  const { t } = useTranslation()
  const { data } = useFarmData()
  const editor = useRecordEditor()
  const access = useAccess()
  const [batchId, setBatchId] = useState('')
  const [tab, setTab] = useState('expenses')
  const code = (id) => data.batches.find((b) => b.id === id)?.code
  const layer = data.farmType === 'layer'
  const { totals } = buildReport(data, { batchId })

  const breakdown = [
    ['chicks', t('categories.chicks')],
    ['feedCost', t('categories.feed')],
    ...['medicine', 'electricity', 'water', 'transport', 'other'].map((c) => [c, t(`categories.${c}`)]),
  ].map(([key, label]) => ({ id: key, label, amount: totals[key] }))

  const base = [
    { key: 'date', label: t('fields.date') },
    { key: 'batchId', label: t('fields.batch'), render: (r) => code(r.batchId) },
  ]

  return (
    <div className="space-y-4">
      <PageHeader title={t('pages.moneyTitle')} subtitle={t(access.isWorker ? 'workers.moneyNote' : 'pages.moneySubtitle')}>
        <div className="flex flex-wrap gap-2">
          <AddButton label={t('actions.addExpense')} onClick={() => editor.add('expenses')} />
          <AddButton label={t('actions.addSale')} onClick={() => editor.add('sales')} />
        </div>
      </PageHeader>
      <Card>
        <div className="max-w-sm">
          <BatchFilter value={batchId} onChange={setBatchId} />
        </div>
      </Card>
      {!access.isWorker && (
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard icon={Wallet} label={t('stats.totalExpenses')} value={formatMoney(totals.expenses)} detail={t('common.filtered')} />
        <StatCard icon={Coins} label={t('stats.totalIncome')} value={formatMoney(totals.sales)} detail={t('common.filtered')} />
        <StatCard icon={TrendingUp} tone={totals.profit < 0 ? 'danger' : 'default'} label={t('fields.profit')} value={formatMoney(totals.profit)} detail={t('stats.incomeMinusExpenses')} />
      </div>
      )}
      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'expenses', label: t('fields.expenses') },
          { id: 'sales', label: t('pages.salesHistory') },
        ]}
      />
      {tab === 'expenses' ? (
        <div className="grid gap-4 xl:grid-cols-3">
          {!access.isWorker && (
          <Card title={t('pages.byCategory')} subtitle={t('pages.byCategoryNote')}>
            <DataTable
              caption={t('pages.byCategory')}
              rows={breakdown}
              columns={[
                { key: 'label', label: t('fields.category') },
                { key: 'amount', label: t('fields.amount'), align: 'right', render: (r) => formatMoney(r.amount) },
              ]}
            />
          </Card>
          )}
          <Card title={t('pages.otherExpenses')} className={access.isWorker ? 'xl:col-span-3' : 'xl:col-span-2'}>
            <RecordTable
              caption={t('pages.otherExpenses')}
              rows={filterRows(data.expenses, { batchId })}
              onEdit={(r) => editor.edit('expenses', r)}
              onDelete={access.canDelete ? (r) => editor.remove('expenses', r) : undefined}
              canEdit={(r) => access.canEdit('expenses', r)}
              columns={[
                ...base,
                { key: 'category', label: t('fields.category'), render: (r) => t(`categories.${r.category}`) },
                { key: 'amount', label: t('fields.amount'), align: 'right', render: (r) => formatMoney(r.amount) },
                { key: 'note', label: t('fields.notes') },
              ]}
            />
          </Card>
        </div>
      ) : (
        <Card>
          <RecordTable
            caption={t('pages.salesHistory')}
            rows={filterRows(data.sales, { batchId })}
            onEdit={(r) => editor.edit('sales', r)}
            onDelete={access.canDelete ? (r) => editor.remove('sales', r) : undefined}
            canEdit={(r) => access.canEdit('sales', r)}
            columns={[
              ...base,
              { key: 'quantity', label: t('fields.quantitySold'), align: 'right', render: (r) => formatNumber(r.quantity) },
              ...(layer
                ? [{ key: 'unitPrice', label: t('fields.pricePerEgg'), align: 'right', render: (r) => formatMoney(r.unitPrice ?? r.total / r.quantity) }]
                : [
                    { key: 'avgWeightKg', label: t('fields.avgWeight'), align: 'right' },
                    { key: 'pricePerKg', label: t('fields.pricePerKg'), align: 'right', render: (r) => formatMoney(r.pricePerKg ?? r.total / (r.quantity * r.avgWeightKg)) },
                  ]),
              { key: 'total', label: t('fields.totalAmount'), align: 'right', render: (r) => formatMoney(r.total) },
            ]}
          />
        </Card>
      )}
      {editor.dialogs}
    </div>
  )
}
