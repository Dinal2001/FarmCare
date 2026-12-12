// Pure business rules. No React, no sample data: the backend can reuse these.

const sum = (rows, key) => rows.reduce((total, row) => total + (Number(row[key]) || 0), 0)
const ofBatch = (rows, batchId) => rows.filter((row) => row.batchId === batchId)

export const totalDeaths = (records, batchId) => sum(ofBatch(records, batchId), 'deaths')
export const totalSold = (sales, batchId) => sum(ofBatch(sales, batchId), 'quantity')

export const liveChickens = (batch, records, sales) =>
  batch.initialQty - totalDeaths(records, batch.id) - totalSold(sales, batch.id)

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
export function feedOutlook(purchases, records, activeBatchIds) {
  const stock = feedStock(purchases, records)
  const active = records.filter((r) => activeBatchIds.includes(r.batchId))
  const recentDates = [...new Set(active.map((r) => r.date))].sort().slice(-7)
  const used = sum(active.filter((r) => recentDates.includes(r.date)), 'feedKg')
  const dailyUse = recentDates.length ? used / recentDates.length : 0
  const daysLeft = dailyUse > 0 ? stock / dailyUse : null
  const isLow = activeBatchIds.length > 0 && (stock <= 0 || (daysLeft !== null && daysLeft < LOW_STOCK_DAYS))
  return { stock, dailyUse, daysLeft, isLow }
}
