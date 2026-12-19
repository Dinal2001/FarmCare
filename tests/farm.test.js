import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { FEED_TYPES, batchFinance, feedStockByType, feedTypesFor, feedAvailableOn, feedOutlook, feedStock, liveChickens, mortalityRate } from '../shared/calculations.js'
import { validateDailyRecord, validateSale } from '../shared/validation.js'
import { createSampleData } from '../src/data/mockData.js'
import { planChange } from '../shared/changes.js'
import { buildReport } from '../shared/reports.js'

const batch = { id: 'b', receivedDate: '2026-01-01', initialQty: 1000, purchaseCost: 200, status: 'active' }
const data = {
  batches: [batch],
  dailyRecords: [{ batchId: 'b', date: '2026-01-02', feedType: 'starter', feedKg: 40, deaths: 10 }],
  feedPurchases: [{ batchId: 'b', date: '2026-01-01', feedType: 'starter', kg: 100, cost: 500 }, { batchId: 'b', date: '2026-01-05', feedType: 'starter', kg: 100, cost: 500 }],
  expenses: [{ batchId: 'b', amount: 50 }, { batchId: 'other', amount: 999 }],
  sales: [{ batchId: 'b', quantity: 90, total: 2000 }],
}
const entry = { batchId: 'b', date: '2026-01-03', feedType: 'starter', feedKg: '10', deaths: '0', avgWeightKg: '' }
const check = (patch) => validateDailyRecord({ ...entry, ...patch }, data, '2026-01-10')

test('live count, mortality and feed stock', () => {
  assert.equal(liveChickens(batch, data.dailyRecords, data.sales), 900)
  assert.equal(mortalityRate(batch, data.dailyRecords), 1)
  assert.equal(feedStock(data.feedPurchases, data.dailyRecords), 160)
})

test('profit is per batch and counts feed once', () => {
  const f = batchFinance(batch, data)
  assert.equal(f.totalExpenses, 200 + 1000 + 50)
  assert.equal(f.profit, 2000 - 1250)
})

test('a later delivery cannot be used before it arrives', () => {
  assert.equal(feedAvailableOn('2026-01-03', data.feedPurchases, data.dailyRecords), 60)
  assert.deepEqual(check({ feedKg: '61' }).feedKg, ['errors.notEnoughFeed', { kg: 60, date: '2026-01-03' }])
  assert.deepEqual(check({ feedKg: '60' }), {})
})

test('invalid daily records are rejected', () => {
  assert.equal(check({ date: '2026-01-02' }).date[0], 'errors.duplicateRecord')
  assert.equal(check({ date: '2026-02-01' }).date[0], 'errors.futureDate')
  assert.equal(check({ date: '2025-12-31' }).date[0], 'errors.beforeBatch')
  assert.equal(check({ deaths: '-1' }).deaths[0], 'errors.negative')
  assert.equal(check({ deaths: '1.5' }).deaths[0], 'errors.integer')
  assert.equal(check({ deaths: '901' }).deaths[0], 'errors.moreThanLive')
  assert.equal(check({ feedKg: '' }).feedKg[0], 'errors.required')
})

test('cannot sell more chickens than are alive', () => {
  const sale = { batchId: 'b', date: '2026-01-03', quantity: '901', avgWeightKg: '2', pricePerKg: '600' }
  assert.equal(validateSale(sale, data, '2026-01-10').quantity[0], 'errors.moreThanLive')
})

test('sample data is consistent and shows a low stock warning', () => {
  const s = createSampleData('2026-12-12')
  for (const r of s.dailyRecords) {
    const used = s.dailyRecords.filter((x) => x.date <= r.date)
    assert.ok(feedStock(s.feedPurchases.filter((p) => p.date <= r.date), used) >= 0, r.date)
  }
  assert.equal(liveChickens(s.batches[0], s.dailyRecords, s.sales), 0)
  assert.equal(feedOutlook(s.feedPurchases, s.dailyRecords, ['batch-2']).isLow, true)
})

test('English and Sinhala have the same keys and placeholders', () => {
  const load = (l) => JSON.parse(readFileSync(new URL(`../src/locales/${l}/translation.json`, import.meta.url)))
  const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? flat(v, `${p}${k}.`) : [[p + k, v]]))
  const shape = (l) => flat(load(l)).map(([k, v]) => `${k}:${(v.match(/{{\w+}}/g) ?? []).sort()}`).sort()
  assert.deepEqual(shape('si'), shape('en'))
})

test('report filters by date without losing the live count', () => {
  const sample = createSampleData('2026-12-12')
  const all = buildReport(sample)
  assert.equal(all.totals.profit, all.totals.sales - all.totals.expenses)
  const day = buildReport(sample, { batchId: 'batch-2', from: '2026-12-11', to: '2026-12-11' })
  assert.equal(day.rows.length, 1)
  assert.equal(day.totals.chicks, 0)
  assert.ok(day.totals.deaths < all.rows[1].deaths)
  assert.equal(day.totals.live, all.rows[1].live)
})

test('demo data obeys the same edit and delete rules', () => {
  const sample = createSampleData('2026-12-12')
  // The largest delivery: without it the later days have no feed.
  const first = sample.feedPurchases.find((p) => p.batchId === 'batch-2' && p.kg > 1500)
  const result = planChange(sample, 'feedPurchases', { id: first.id, remove: true }, '2026-12-12')
  assert.equal(result.errors.form[0], 'errors.stockNegative')
})

test('each feed type has its own stock', () => {
  assert.equal(check({ feedType: 'grower' }).feedKg[0], 'errors.notEnoughFeed')
  assert.equal(check({ feedType: '' }).feedType[0], 'errors.required')
  const s = createSampleData('2026-12-12')
  for (const type of FEED_TYPES) {
    const only = (rows) => rows.filter((r) => r.feedType === type)
    assert.ok(feedAvailableOn('0000-00-00', only(s.feedPurchases), only(s.dailyRecords)) >= 0, type)
  }
})

test('egg farms have four feed types with their own stock', () => {
  assert.deepEqual(feedTypesFor('layer'), ['starter', 'grower', 'developer', 'layer'])
  assert.deepEqual(feedTypesFor('broiler'), ['starter', 'grower', 'finisher'])
  const stock = feedStockByType([{ feedType: 'developer', kg: 50 }, { feedType: 'layer', kg: 80 }], [{ feedType: 'layer', feedKg: 30 }], 'layer')
  assert.equal(stock.developer, 50)
  assert.equal(stock.layer, 50)
  assert.equal(stock.unset, 0)
})

test('entries saved before feed types can be given a type, purchase first', () => {
  const old = { ...data, dailyRecords: [{ id: 'r', batchId: 'b', date: '2026-01-02', feedKg: 40, deaths: 0 }], feedPurchases: [{ id: 'p', batchId: 'b', date: '2026-01-01', kg: 100, cost: 500 }], sales: [] }
  const purchase = { ...old.feedPurchases[0], feedType: 'grower' }
  const first = planChange(old, 'feedPurchases', { id: 'p', values: purchase }, '2026-01-10')
  assert.ok(first.item, JSON.stringify(first.errors))
  const next = { ...old, feedPurchases: [{ ...first.item, id: 'p' }] }
  const second = planChange(next, 'dailyRecords', { id: 'r', values: { ...old.dailyRecords[0], feedType: 'grower', avgWeightKg: '' } }, '2026-01-10')
  assert.ok(second.item, JSON.stringify(second.errors))
})

test('an egg farm keeps eggs in stock and does not lose hens when eggs are sold', async () => {
  const { eggStock, eggsAvailableOn, liveChickens } = await import('../shared/calculations.js')
  const data = {
    farmType: 'layer',
    batches: [{ id: 'b', code: 'F-1', receivedDate: '2026-01-01', initialQty: 100, status: 'active' }],
    dailyRecords: [],
    feedPurchases: [],
    expenses: [],
    sales: [],
    healthRecords: [],
  }
  const record = { batchId: 'b', date: '2026-01-05', feedType: '', feedKg: 0, deaths: 2, eggs: 80, brokenEggs: 5 }
  const added = planChange(data, 'dailyRecords', { values: record }, '2026-01-10')
  assert.equal(added.item.eggs, 75 + 5)
  assert.equal(added.item.avgWeightKg, undefined)

  const withRecord = { ...data, dailyRecords: [{ ...added.item, id: 'r' }] }
  assert.equal(eggStock(withRecord.dailyRecords, []), 75)
  const sale = { batchId: 'b', date: '2026-01-06', quantity: 60, unitPrice: 50 }
  const sold = planChange(withRecord, 'sales', { values: sale }, '2026-01-10')
  assert.equal(sold.item.total, 3000)
  assert.equal(planChange(withRecord, 'sales', { values: { ...sale, quantity: 76 } }, '2026-01-10').errors.quantity[0], 'errors.notEnoughEggs')

  const withSale = { ...withRecord, sales: [{ ...sold.item, id: 's' }] }
  assert.equal(liveChickens(data.batches[0], withSale.dailyRecords, withSale.sales, 'layer'), 98)
  assert.equal(liveChickens(data.batches[0], withSale.dailyRecords, withSale.sales, 'broiler'), 38)
  assert.equal(eggsAvailableOn('2026-01-06', withSale.dailyRecords, []), 75)
  assert.equal(planChange(withSale, 'dailyRecords', { id: 'r', remove: true }, '2026-01-10').errors.form[0], 'errors.eggsNegative')
})
