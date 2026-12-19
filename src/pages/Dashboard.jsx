import { useState } from 'react'
import { Bird, Egg, Plus, Skull, Wallet, Wheat } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import EmptyState from '../components/common/EmptyState'
import BatchInfo from '../components/dashboard/BatchInfo'
import ChickenGrowthChart from '../components/dashboard/ChickenGrowthChart'
import EggChart from '../components/dashboard/EggChart'
import ExpenseChart from '../components/dashboard/ExpenseChart'
import FeedChart from '../components/dashboard/FeedChart'
import FeedLevel from '../components/dashboard/FeedLevel'
import LowStockAlert from '../components/dashboard/LowStockAlert'
import QuickActions from '../components/dashboard/QuickActions'
import RecentActivities from '../components/dashboard/RecentActivities'
import RecentRecords from '../components/dashboard/RecentRecords'
import StatCard from '../components/dashboard/StatCard'
import EntryForm from '../components/forms/EntryForm'
import PageHeader from '../components/layout/PageHeader'
import { Tabs } from '../components/records/Toolbar'
import { useAuth } from '../context/AuthContext'
import { useFarmData } from '../context/FarmDataContext'
import useAccess from '../hooks/useAccess'
import { batchFinance, eggStock, feedOutlook, liveChickens, totalDeaths } from '../../shared/calculations'
import { addDays, formatMoney, formatNumber, todayISO } from '../utils/format'

const sum = (rows, key) => rows.reduce((total, r) => total + (r[key] ?? 0), 0)
const CARD_COLUMNS = { 3: 'xl:grid-cols-3', 4: 'xl:grid-cols-4', 5: 'xl:grid-cols-5' }

export default function Dashboard() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { data } = useFarmData()
  const { isWorker } = useAccess()
  const layer = data.farmType === 'layer'
  const [openForm, setOpenForm] = useState(null)
  const [selected, setSelected] = useState('')
  const [list, setList] = useState('records')
  const today = todayISO()
  const weekStart = addDays(today, -6)

  // Completed batches stay in history but are left out of these figures.
  const active = data.batches.filter((b) => b.status === 'active')
  const activeIds = active.map((b) => b.id)
  const chosen = active.find((b) => b.id === selected)
  const shown = chosen ? [chosen] : active
  const shownIds = shown.map((b) => b.id)
  const current = chosen ?? active.at(-1)
  const total = (fn) => shown.reduce((acc, batch) => acc + fn(batch), 0)

  const live = total((b) => liveChickens(b, data.dailyRecords, data.sales, data.farmType))
  const received = total((b) => b.initialQty)
  const deaths = total((b) => totalDeaths(data.dailyRecords, b.id))
  const expenses = total((b) => batchFinance(b, data).totalExpenses)
  // The feed store is shared by the whole farm.
  const outlook = feedOutlook(data.feedPurchases, data.dailyRecords, activeIds, data.farmType)

  const mine = data.dailyRecords.filter((r) => shownIds.includes(r.batchId))
  const week = mine.filter((r) => r.date >= weekStart)
  const todays = mine.filter((r) => r.date === today)
  const weekSpend =
    sum(data.expenses.filter((e) => shownIds.includes(e.batchId) && e.date >= weekStart), 'amount') +
    sum(data.feedPurchases.filter((p) => shownIds.includes(p.batchId) && p.date >= weekStart), 'cost')

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader title={t('dashboard.welcome', { name: user.name })} subtitle={`${t('dashboard.overview')} · ${today}`}>
        {current && <QuickActions onAction={setOpenForm} />}
      </PageHeader>

      <div className="flex flex-wrap items-center justify-between gap-2">
        {active.length > 0 ? (
          <Tabs
            active={chosen ? chosen.id : ''}
            onChange={setSelected}
            tabs={[{ id: '', label: t('dashboard.wholeFarm') }, ...active.map((b) => ({ id: b.id, label: b.code }))]}
          />
        ) : (
          <span />
        )}
        <Button variant="outline" onClick={() => setOpenForm('batches')}>
          <Plus size={18} aria-hidden="true" />
          {t('actions.addBatch')}
        </Button>
      </div>

      {current ? (
        <BatchInfo batch={current} data={data} />
      ) : (
        <Card title={t('batch.current')}>
          <EmptyState message={t('batch.none')} />
        </Card>
      )}
      <LowStockAlert outlook={outlook} onBuyFeed={() => setOpenForm('feedPurchases')} />

      <div className={`grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:gap-4 ${CARD_COLUMNS[3 + (isWorker ? 0 : 1) + (layer ? 1 : 0)]}`}>
        <StatCard
          icon={Bird}
          label={t('stats.totalChickens')}
          value={live}
          format={formatNumber}
          detail={t('stats.aliveOf', { total: formatNumber(received) })}
        />
        <StatCard
          icon={Skull}
          tone="danger"
          label={t('stats.totalDeaths')}
          value={deaths}
          format={formatNumber}
          detail={
            <>
              <span className="block">{t('stats.thisWeek', { value: formatNumber(sum(week, 'deaths')) })}</span>
              <span className="block">{todays.length ? t('stats.diedToday', { count: sum(todays, 'deaths') }) : t('stats.noRecordToday')}</span>
            </>
          }
        />
        <StatCard
          icon={Wheat}
          tone={outlook.isLow ? 'warning' : 'default'}
          label={t('stats.feedStock')}
          value={Math.round(outlook.stock)}
          format={(n) => `${formatNumber(n)} kg`}
          detail={
            <>
              <span className="block">{t('stats.usedThisWeek', { kg: formatNumber(sum(week, 'feedKg'), 1) })}</span>
              <span className="block">{todays.length ? t('stats.usedToday', { kg: formatNumber(sum(todays, 'feedKg'), 1) }) : t('stats.noRecordToday')}</span>
            </>
          }
        />
        {layer && (
          <StatCard
            icon={Egg}
            label={t('stats.eggStock')}
            value={eggStock(data.dailyRecords, data.sales)}
            format={formatNumber}
            detail={
              <>
                <span className="block">{t('stats.eggsWeek', { count: formatNumber(sum(week, 'eggs')) })}</span>
                <span className="block">{todays.length ? t('stats.eggsToday', { count: formatNumber(sum(todays, 'eggs')) }) : t('stats.noRecordToday')}</span>
              </>
            }
          />
        )}
        {!isWorker && (
          <StatCard
            icon={Wallet}
            tone="info"
            label={t('stats.totalExpenses')}
            value={expenses}
            format={formatMoney}
            detail={t('stats.thisWeek', { value: formatMoney(weekSpend) })}
          />
        )}
      </div>

      <div className="grid gap-4 sm:gap-6 xl:grid-cols-3">
        <FeedChart batch={current} records={data.dailyRecords} className="xl:col-span-2" />
        <FeedLevel outlook={outlook} bought={sum(data.feedPurchases, 'kg')} farmType={data.farmType} />
      </div>
      <div className={`grid gap-4 sm:gap-6 ${isWorker ? '' : 'xl:grid-cols-2'}`}>
        {layer ? <EggChart batch={current} records={data.dailyRecords} /> : <ChickenGrowthChart batch={current} records={data.dailyRecords} />}
        {!isWorker && <ExpenseChart data={data} />}
      </div>

      <div className="space-y-3">
        <Tabs
          active={list}
          onChange={setList}
          tabs={[
            { id: 'records', label: t('records.recent') },
            { id: 'activity', label: t('activity.title') },
          ]}
        />
        <div key={list} className="animate-rise">
          {list === 'records' ? <RecentRecords data={data} /> : <RecentActivities data={data} />}
        </div>
      </div>

      {openForm && <EntryForm collection={openForm} onClose={() => setOpenForm(null)} />}
    </div>
  )
}
