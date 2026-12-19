// One place for every add, edit and delete. The server and demo mode both use it.
import { eggsAvailableOn, FEED_TYPES, feedAvailableOn, liveChickens } from './calculations.js'
import { validateBatch, validateDailyRecord, validateExpense, validateFeedPurchase, validateHealthRecord, validateSale } from './validation.js'

const num = (v) => Number(v)
const optionalNum = (v) => (v === '' || v === null || v === undefined ? null : Number(v))

export const RECORD_TYPES = {
  batches: {
    fields: ['code', 'name', 'receivedDate', 'initialQty', 'breed', 'supplier', 'purchaseCost', 'status'],
    validate: validateBatch,
    toItem: (v) => ({ ...v, initialQty: num(v.initialQty), purchaseCost: num(v.purchaseCost), status: v.status === 'completed' ? 'completed' : 'active' }),
  },
  dailyRecords: {
    fields: ['batchId', 'date', 'feedType', 'feedKg', 'deaths', 'avgWeightKg', 'eggs', 'brokenEggs', 'notes'],
    validate: validateDailyRecord,
    toItem: (v, farmType) => {
      if (farmType === 'layer') {
        const { avgWeightKg: _weight, ...rest } = v
        return { ...rest, feedKg: num(v.feedKg), deaths: num(v.deaths), eggs: num(v.eggs), brokenEggs: num(v.brokenEggs) }
      }
      return { ...v, feedKg: num(v.feedKg), deaths: num(v.deaths), avgWeightKg: optionalNum(v.avgWeightKg) }
    },
  },
  feedPurchases: {
    fields: ['batchId', 'date', 'feedType', 'kg', 'cost', 'supplier'],
    validate: validateFeedPurchase,
    toItem: (v) => ({ ...v, kg: num(v.kg), cost: num(v.cost) }),
  },
  expenses: {
    fields: ['batchId', 'date', 'category', 'amount', 'note'],
    validate: validateExpense,
    toItem: (v) => ({ ...v, amount: num(v.amount) }),
  },
  sales: {
    fields: ['batchId', 'date', 'quantity', 'avgWeightKg', 'pricePerKg', 'unitPrice', 'total'],
    validate: validateSale,
    // A price per kg wins; otherwise the typed total is kept.
    toItem: (v, farmType) => {
      if (farmType === 'layer') {
        // Eggs are sold by count: the price is per egg.
        const { avgWeightKg: _weight, pricePerKg: _perKg, ...rest } = v
        const unitPrice = optionalNum(v.unitPrice)
        const quantity = num(v.quantity)
        return { ...rest, quantity, unitPrice, total: unitPrice === null ? num(v.total) : Math.round(quantity * unitPrice) }
      }
      const item = { ...v, quantity: num(v.quantity), avgWeightKg: num(v.avgWeightKg), pricePerKg: optionalNum(v.pricePerKg) }
      return { ...item, total: item.pricePerKg === null ? num(v.total) : Math.round(item.quantity * item.avgWeightKg * item.pricePerKg) }
    },
  },
  healthRecords: {
    fields: ['batchId', 'date', 'type', 'title', 'nextDate', 'notes'],
    validate: validateHealthRecord,
    toItem: (v) => ({ ...v }),
  },
}

const LINKED = ['dailyRecords', 'feedPurchases', 'expenses', 'sales', 'healthRecords']
const rows = (data, name) => data[name] ?? []

/** Problems that would exist across the whole farm after a change. */
function brokenRule(data) {
  const farmType = data.farmType ?? 'broiler'
  const purchases = rows(data, 'feedPurchases')
  const records = rows(data, 'dailyRecords')
  // All feed together, then each type. Old entries without a type only count in the total.
  for (const type of [null, ...FEED_TYPES]) {
    const only = (list) => (type ? list.filter((r) => r.feedType === type) : list)
    if (feedAvailableOn('0000-00-00', only(purchases), only(records)) < -1e-6) return 'errors.stockNegative'
  }
  if (farmType === 'layer' && eggsAvailableOn('0000-00-00', records, rows(data, 'sales')) < 0) return 'errors.eggsNegative'
  for (const batch of data.batches) {
    if (liveChickens(batch, data.dailyRecords, data.sales, farmType) < 0) return 'errors.liveNegative'
    const early = LINKED.some((name) => rows(data, name).some((r) => r.batchId === batch.id && r.date < batch.receivedDate))
    if (early) return 'errors.recordsBeforeBatch'
  }
  return null
}

/**
 * id = null adds, id + values edits, id + remove deletes.
 * Returns { errors }, { notFound }, { remove } or { item }.
 */
export function planChange(data, collection, { id = null, values, remove = false }, today) {
  const type = RECORD_TYPES[collection]
  const list = rows(data, collection)
  const existing = id === null ? null : list.find((r) => r.id === id)
  if (id !== null && !existing) return { notFound: true }
  const without = { ...data, [collection]: list.filter((r) => r !== existing) }

  if (remove) {
    if (collection === 'batches' && LINKED.some((name) => rows(data, name).some((r) => r.batchId === id))) {
      return { errors: { form: ['errors.batchHasRecords'] } }
    }
    const broken = brokenRule(without)
    return broken ? { errors: { form: [broken] } } : { remove: true }
  }

  const errors = type.validate(values, without, today)
  // New entries go to active batches only; old entries can still be corrected.
  if (!existing && collection !== 'batches' && data.batches.find((b) => b.id === values.batchId)?.status === 'completed') {
    errors.batchId = ['errors.batchCompleted']
  }
  if (Object.keys(errors).length) return { errors }

  const item = type.toItem(values, data.farmType)
  // A new batch is always active; an edit without a status keeps the old one.
  if (collection === 'batches') item.status = existing ? (values.status ? item.status : existing.status) : 'active'
  const next = { ...without, [collection]: [...without[collection], { ...item, id: id ?? 'new' }] }
  const broken = brokenRule(next)
  return broken ? { errors: { form: [broken] } } : { item }
}
