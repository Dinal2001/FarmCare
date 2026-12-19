// Figures for a chosen batch (or all) and date range. Empty dates mean no limit.
const sum = (rows, key) => rows.reduce((t, r) => t + (Number(r[key]) || 0), 0)

export function buildReport(data, { batchId = '', from = '', to = '' } = {}) {
  const inRange = (date) => (!from || date >= from) && (!to || date <= to)
  const upToEnd = (date) => !to || date <= to

  const rows = data.batches
    .filter((b) => (!batchId || b.id === batchId) && upToEnd(b.receivedDate))
    .map((batch) => {
      const mine = (name) => data[name].filter((r) => r.batchId === batch.id)
      const within = (name) => mine(name).filter((r) => inRange(r.date))
      const chicks = inRange(batch.receivedDate) ? batch.purchaseCost : 0
      const feedCost = sum(within('feedPurchases'), 'cost')
      const byCategory = Object.fromEntries(
        ['medicine', 'electricity', 'water', 'transport', 'other'].map((c) => [c, sum(within('expenses').filter((e) => e.category === c), 'amount')]),
      )
      const expenses = chicks + feedCost + Object.values(byCategory).reduce((a, b) => a + b, 0)
      const sales = sum(within('sales'), 'total')
      return {
        id: batch.id,
        code: batch.code,
        name: batch.name,
        received: batch.initialQty,
        deaths: sum(within('dailyRecords'), 'deaths'),
        eggs: sum(within('dailyRecords'), 'eggs'),
        brokenEggs: sum(within('dailyRecords'), 'brokenEggs'),
        // Alive on the last day of the range. Layer sales are eggs, not hens.
        live:
          batch.initialQty -
          sum(mine('dailyRecords').filter((r) => upToEnd(r.date)), 'deaths') -
          (data.farmType === 'layer' ? 0 : sum(mine('sales').filter((r) => upToEnd(r.date)), 'quantity')),
        feedKg: sum(within('dailyRecords'), 'feedKg'),
        chicks,
        feedCost,
        ...byCategory,
        expenses,
        sales,
        profit: sales - expenses,
      }
    })

  const keys = ['received', 'deaths', 'live', 'eggs', 'brokenEggs', 'feedKg', 'chicks', 'feedCost', 'medicine', 'electricity', 'water', 'transport', 'other', 'expenses', 'sales', 'profit']
  return { rows, totals: Object.fromEntries(keys.map((k) => [k, sum(rows, k)])) }
}
