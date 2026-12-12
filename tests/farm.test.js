import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { batchFinance, feedAvailableOn, feedOutlook, feedStock, liveChickens, mortalityRate } from '../shared/calculations.js'
import { validateDailyRecord, validateSale } from '../shared/validation.js'
import { createSampleData } from '../src/data/mockData.js'
import { planChange } from '../shared/changes.js'
import { buildReport } from '../shared/reports.js'

const batch = { id: 'b', receivedDate: '2026-01-01', initialQty: 1000, purchaseCost: 200, status: 'active' }
const data = {
  batches: [batch],
  dailyRecords: [{ batchId: 'b', date: '2026-01-02', feedKg: 40, deaths: 10 }],
  feedPurchases: [{ batchId: 'b', date: '2026-01-01', kg: 100, cost: 500 }, { batchId: 'b', date: '2026-01-05', kg: 100, cost: 500 }],
  expenses: [{ batchId: 'b', amount: 50 }, { batchId: 'other', amount: 999 }],
  sales: [{ batchId: 'b', quantity: 90, total: 2000 }],
}
const entry = { batchId: 'b', date: '2026-01-03', feedKg: '10', deaths: '0', avgWeightKg: '' }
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
  assert.deepEqual(check({ feedKg: '61' }).feedKg, ['errors.notEnoughFeed', { kg: 60 }])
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
  const first = sample.feedPurchases.find((p) => p.batchId === 'batch-2' && p.kg > 2000)
  const result = planChange(sample, 'feedPurchases', { id: first.id, remove: true }, '2026-12-12')
  assert.equal(result.errors.form[0], 'errors.stockNegative')
})
