import { useState } from 'react'
import { Bird, Skull, Wallet, Wheat } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import BatchInfo from '../components/dashboard/BatchInfo'
import ChickenGrowthChart from '../components/dashboard/ChickenGrowthChart'
import ExpenseChart from '../components/dashboard/ExpenseChart'
import FeedChart from '../components/dashboard/FeedChart'
import LowStockAlert from '../components/dashboard/LowStockAlert'
import QuickActions from '../components/dashboard/QuickActions'
import RecentActivities from '../components/dashboard/RecentActivities'
import RecentRecords from '../components/dashboard/RecentRecords'
import StatCard from '../components/dashboard/StatCard'
import EntryForm from '../components/forms/EntryForm'
import PageHeader from '../components/layout/PageHeader'
import { useAuth } from '../context/AuthContext'
import { useFarmData } from '../context/FarmDataContext'
import { FEED_TYPES, batchFinance, feedOutlook, liveChickens, totalDeaths } from '../../shared/calculations'
import { formatMoney, formatNumber, todayISO } from '../utils/format'

export default function Dashboard() {
  const { t } = useTranslation()
  const { user } = useAuth()
  const { data } = useFarmData()
  const [openForm, setOpenForm] = useState(null)
  const today = todayISO()

  // Completed batches stay in history but are left out of these figures.
  const active = data.batches.filter((b) => b.status === 'active')
  const activeIds = active.map((b) => b.id)
  const current = active.at(-1)
  const total = (fn) => active.reduce((sum, batch) => sum + fn(batch), 0)

  const live = total((b) => liveChickens(b, data.dailyRecords, data.sales))
  const received = total((b) => b.initialQty)
  const deaths = total((b) => totalDeaths(data.dailyRecords, b.id))
  const expenses = total((b) => batchFinance(b, data).totalExpenses)
  const outlook = feedOutlook(data.feedPurchases, data.dailyRecords, activeIds)

  const todays = data.dailyRecords.filter((r) => r.date === today && activeIds.includes(r.batchId))
  const todayDeaths = todays.reduce((s, r) => s + r.deaths, 0)
  const todayFeed = todays.reduce((s, r) => s + r.feedKg, 0)

  return (
    <div className="space-y-4 sm:space-y-5">
      <PageHeader title={t('dashboard.welcome', { name: user.name })} subtitle={`${t('dashboard.today')}: ${today}`} />
      <BatchInfo batch={current} data={data} onAddBatch={() => setOpenForm('batches')} />
      <LowStockAlert outlook={outlook} onBuyFeed={() => setOpenForm('feedPurchases')} />

      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Bird}
          label={t('stats.totalChickens')}
          value={formatNumber(live)}
          detail={t('stats.aliveOf', { total: formatNumber(received) })}
        />
        <StatCard
          icon={Skull}
          tone="danger"
          label={t('stats.totalDeaths')}
          value={formatNumber(deaths)}
          detail={todays.length ? t('stats.diedToday', { count: todayDeaths }) : t('stats.noRecordToday')}
        />
        <StatCard
          icon={Wheat}
          tone={outlook.isLow ? 'warning' : 'default'}
          label={t('stats.feedStock')}
          value={`${formatNumber(outlook.stock, 1)} kg`}
          detail={
            <>
              {FEED_TYPES.map((type) => (
                <span key={type} className="block">{`${t(`feedTypes.${type}`)}: ${formatNumber(outlook.byType[type], 1)} kg`}</span>
              ))}
              <span className="mt-1 block">{todays.length ? t('stats.usedToday', { kg: formatNumber(todayFeed, 1) }) : t('stats.noRecordToday')}</span>
            </>
          }
        />
        <StatCard icon={Wallet} label={t('stats.totalExpenses')} value={formatMoney(expenses)} detail={t('stats.activeBatchOnly')} />
      </div>

      {/* Every quick action belongs to a batch. */}
      {current && <QuickActions onAction={setOpenForm} />}

      <div className="grid gap-4 sm:gap-5 xl:grid-cols-2">
        <ChickenGrowthChart batch={current} records={data.dailyRecords} />
        <ExpenseChart data={data} />
        <FeedChart batch={current} records={data.dailyRecords} />
        <RecentActivities data={data} />
      </div>
      <RecentRecords data={data} />

      {openForm && <EntryForm collection={openForm} onClose={() => setOpenForm(null)} />}
    </div>
  )
}
