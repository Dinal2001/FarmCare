// SAMPLE DATA ONLY. Nothing here is real farm data and nothing is saved.
// Dates are generated relative to today so the demo always looks current.
import { addDays, todayISO } from '../utils/format.js'

const FEED_PRICE_PER_KG = 230
const BAG_KG = 50
const feedTypeAt = (age) => (age <= 14 ? 'starter' : age <= 28 ? 'grower' : 'finisher')

// [age in days, value]; straight lines between the points.
const FEED_GRAMS = [[1, 14], [7, 35], [14, 68], [21, 108], [28, 148], [35, 172], [42, 188]]
const WEIGHT_KG = [[0, 0.042], [7, 0.18], [14, 0.45], [21, 0.91], [28, 1.47], [35, 2.08], [42, 2.65]]

function interpolate(points, x) {
  const i = points.findIndex(([px]) => px >= x)
  if (i === 0) return points[0][1]
  if (i < 0) return points.at(-1)[1]
  const [x0, y0] = points[i - 1]
  const [x1, y1] = points[i]
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
}

function makeRecords(batch, lastAge) {
  let live = batch.initialQty
  return Array.from({ length: lastAge }, (_, index) => {
    const age = index + 1
    const deaths = age <= 5 ? 6 - age : [1, 0, 2, 1, 1, 0, 3, 1][age % 8]
    live -= deaths
    const weighed = age % 7 === 0 || age === lastAge
    return {
      id: `${batch.id}-r${age}`,
      batchId: batch.id,
      date: addDays(batch.receivedDate, age),
      feedType: feedTypeAt(age),
      feedKg: Math.round((live * interpolate(FEED_GRAMS, age)) / 1000),
      deaths,
      avgWeightKg: weighed ? Number(interpolate(WEIGHT_KG, age).toFixed(2)) : null,
      notes: age === 7 ? 'First vaccination week' : '',
    }
  })
}

/**
 * Deliveries every `every` days for each feed type, covering the usage until the
 * next one. `extraKg` is left over from the last type.
 */
function makePurchases(batch, records, every, extraKg) {
  const purchases = []
  const types = [...new Set(records.map((r) => r.feedType))]
  for (const type of types) {
    const used = records.filter((r) => r.feedType === type)
    for (let start = 0; start < used.length; start += every) {
      const window = used.slice(start, start + every)
      const last = type === types.at(-1) && start + every >= used.length
      const needed = window.reduce((t, r) => t + r.feedKg, 0) + (last ? extraKg : 0)
      const kg = Math.ceil(needed / BAG_KG) * BAG_KG
      purchases.push({
        id: `${batch.id}-p-${type}-${start}`,
        batchId: batch.id,
        date: addDays(window[0].date, -1),
        feedType: type,
        kg,
        cost: kg * FEED_PRICE_PER_KG,
        supplier: 'Sample Feed Stores',
      })
    }
  }
  return purchases
}

const expense = (batch, day, category, amount) => ({
  id: `${batch.id}-e${day}-${category}`,
  batchId: batch.id,
  date: addDays(batch.receivedDate, day),
  category,
  amount,
  note: '',
})

export function createSampleData(today = todayISO()) {
  const previous = {
    id: 'batch-1', code: 'B-001', name: 'Sample Batch A', receivedDate: addDays(today, -82),
    initialQty: 2000, breed: 'Cobb 500', supplier: 'Sample Hatchery', purchaseCost: 370000, status: 'completed',
  }
  const current = {
    id: 'batch-2', code: 'B-002', name: 'Sample Batch B', receivedDate: addDays(today, -32),
    initialQty: 2500, breed: 'Cobb 500', supplier: 'Sample Hatchery', purchaseCost: 487500, status: 'active',
  }

  const previousRecords = makeRecords(previous, 40)
  // Today has no record yet, so "Add daily record" can be tried straight away.
  const currentRecords = makeRecords(current, 31)

  const previousLive = previous.initialQty - previousRecords.reduce((t, r) => t + r.deaths, 0)
  const saleTotal = Math.round(previousLive * 2.45 * 640)

  return {
    farmType: 'broiler',
    batches: [previous, current],
    dailyRecords: [...previousRecords, ...currentRecords],
    feedPurchases: [
      ...makePurchases(previous, previousRecords, 10, 100),
      ...makePurchases(current, currentRecords, 6, 500),
    ],
    expenses: [
      expense(previous, 6, 'medicine', 38000),
      expense(previous, 30, 'electricity', 29500),
      expense(previous, 30, 'water', 8500),
      expense(previous, 41, 'transport', 32000),
      expense(current, 6, 'medicine', 44500),
      expense(current, 15, 'water', 5200),
      expense(current, 29, 'electricity', 36800),
      expense(current, 30, 'transport', 14000),
    ],
    healthRecords: [
      {
        id: 'health-1', batchId: current.id, date: addDays(current.receivedDate, 7), type: 'vaccination',
        title: 'Sample vaccination (first dose)', nextDate: '', notes: '',
      },
      {
        id: 'health-2', batchId: current.id, date: addDays(current.receivedDate, 21), type: 'vaccination',
        title: 'Sample vaccination (booster)', nextDate: addDays(today, 3), notes: '',
      },
    ],
    sales: [
      {
        id: 'sale-1', batchId: previous.id, date: addDays(previous.receivedDate, 41),
        quantity: previousLive, avgWeightKg: 2.45, pricePerKg: 640, total: saleTotal,
      },
    ],
  }
}
