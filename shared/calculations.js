// Pure business rules. No React, no sample data: the backend can reuse these.

const sum = (rows, key) => rows.reduce((total, row) => total + (Number(row[key]) || 0), 0)
const ofBatch = (rows, batchId) => rows.filter((row) => row.batchId === batchId)

export const totalDeaths = (records, batchId) => sum(ofBatch(records, batchId), 'deaths')
export const totalSold = (sales, batchId) => sum(ofBatch(sales, batchId), 'quantity')

// On a broiler farm sales are birds; on a layer farm they are eggs, so hens only leave by dying.
export const liveChickens = (batch, records, sales, farmType = 'broiler') =>
  batch.initialQty - totalDeaths(records, batch.id) - (farmType === 'layer' ? 0 : totalSold(sales, batch.id))

/** Eggs collected, minus broken, minus sold. Eggs are shared by the whole farm, like feed. */
export const eggStock = (records, sales) => sum(records, 'eggs') - sum(records, 'brokenEggs') - sum(sales, 'quantity')

/** Most eggs that can be sold on `date` without the stock going below zero that day or later. */
export function eggsAvailableOn(date, records, sales) {
  const dates = new Set([date, ...records.map((r) => r.date), ...sales.map((s) => s.date)])
  return Math.min(
    ...[...dates]
      .filter((day) => day >= date)
      .map((day) =>
        eggStock(
          records.filter((r) => r.date <= day),
          sales.filter((s) => s.date <= day),
        ),
      ),
  )
}

export const mortalityRate = (batch, records) =>
  batch.initialQty > 0 ? (totalDeaths(records, batch.id) / batch.initialQty) * 100 : 0

export const feedStock = (purchases, records) => sum(purchases, 'kg') - sum(records, 'feedKg')

/**
 * Most feed that can be recorded as used on `date` without the stock going
 * below zero on that day or any later day.
 */
export function feedAvailableOn(date, purchases, records) {
  const dates = new Set([date, ...purchases.map((p) => p.date), ...records.map((r) => r.date)])
  const balanceAt = (day) =>
    feedStock(
      purchases.filter((p) => p.date <= day),
      records.filter((r) => r.date <= day),
    )
  return Math.min(...[...dates].filter((day) => day >= date).map(balanceAt))
}

// Broiler farms feed Starter, Grower and Finisher. Egg farms feed Chick Starter,
// Grower, Developer and Layer feed. FEED_TYPES lists every key that can be stored.
const FEED_TYPES_BY_FARM = {
  broiler: ['starter', 'grower', 'finisher'],
  layer: ['starter', 'grower', 'developer', 'layer'],
}
export const FEED_TYPES = [...new Set(Object.values(FEED_TYPES_BY_FARM).flat())]
export const feedTypesFor = (farmType) => FEED_TYPES_BY_FARM[farmType] ?? FEED_TYPES_BY_FARM.broiler
const ofType = (rows, type) => rows.filter((r) => r.feedType === type)

/**
 * Stock of each feed type. `unset` holds entries saved before types existed.
 */
export function feedStockByType(purchases, records, farmType = 'broiler') {
  const types = feedTypesFor(farmType)
  const byType = Object.fromEntries(types.map((type) => [type, feedStock(ofType(purchases, type), ofType(records, type))]))
  const typed = types.reduce((total, type) => total + byType[type], 0)
  return { ...byType, unset: feedStock(purchases, records) - typed }
}

/** Limited by that type's stock and by the feed there is altogether. */
export const feedAvailableFor = (type, date, purchases, records) =>
  Math.min(
    feedAvailableOn(date, ofType(purchases, type), ofType(records, type)),
    feedAvailableOn(date, purchases, records),
  )

/**
 * Chick cost and feed purchases come from their own records. The expense list
 * has no "feed" category, so the same money cannot be counted twice.
 */
export function expenseBreakdown(batch, purchases, expenses) {
  const other = ofBatch(expenses, batch.id)
  return {
    chicks: batch.purchaseCost,
    feed: sum(ofBatch(purchases, batch.id), 'cost'),
    other: sum(other, 'amount'),
  }
}

export function batchFinance(batch, { feedPurchases, expenses, sales }) {
  const parts = expenseBreakdown(batch, feedPurchases, expenses)
  const totalExpenses = parts.chicks + parts.feed + parts.other
  const income = sum(ofBatch(sales, batch.id), 'total')
  return { ...parts, totalExpenses, income, profit: income - totalExpenses }
}

export const LOW_STOCK_DAYS = 3

/** Days of feed left, based on the last 7 recorded days of the active batches. */
export function feedOutlook(purchases, records, activeBatchIds, farmType = 'broiler') {
  const stock = feedStock(purchases, records)
  const active = records.filter((r) => activeBatchIds.includes(r.batchId))
  const recentDates = [...new Set(active.map((r) => r.date))].sort().slice(-7)
  const used = sum(active.filter((r) => recentDates.includes(r.date)), 'feedKg')
  const dailyUse = recentDates.length ? used / recentDates.length : 0
  const byType = feedStockByType(purchases, records, farmType)
  // Warn about the type being fed now: an empty Starter stock is normal later on.
  const type = [...active].sort((a, b) => a.date.localeCompare(b.date)).findLast((r) => feedTypesFor(farmType).includes(r.feedType))?.feedType
  const remaining = type ? Math.min(byType[type], stock) : stock
  const daysLeft = dailyUse > 0 ? remaining / dailyUse : null
  const isLow = activeBatchIds.length > 0 && (remaining <= 0 || (daysLeft !== null && daysLeft < LOW_STOCK_DAYS))
  return { stock, byType, type, remaining, dailyUse, daysLeft, isLow }
}
