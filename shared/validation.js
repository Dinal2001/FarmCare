// Each validator returns { field: [translationKey, params] }. Keys (not text)
// are returned so messages follow the language switcher.
import { eggsAvailableOn, feedAvailableFor, feedTypesFor, liveChickens } from './calculations.js'

const isBlank = (v) => v === '' || v === null || v === undefined

function checkNumber(errors, values, field, { min = 0, integer = false, exclusive = false, optional = false, max } = {}) {
  const raw = values[field]
  if (isBlank(raw)) {
    if (!optional) errors[field] = ['errors.required']
    return
  }
  const n = Number(raw)
  if (!Number.isFinite(n)) errors[field] = ['errors.number']
  else if (n < 0) errors[field] = ['errors.negative']
  else if (integer && !Number.isInteger(n)) errors[field] = ['errors.integer']
  else if (exclusive ? n <= min : n < min) errors[field] = ['errors.positive']
  else if (max !== undefined && n > max) errors[field] = ['errors.tooLarge', { max }]
}

function checkBatchAndDate(errors, values, data, today) {
  const batch = data.batches.find((b) => b.id === values.batchId)
  if (!batch) errors.batchId = ['errors.required']
  if (!values.date) errors.date = ['errors.required']
  else if (!isDate(values.date)) errors.date = ['errors.invalidDate']
  else if (values.date > today) errors.date = ['errors.futureDate']
  else if (batch && values.date < batch.receivedDate) errors.date = ['errors.beforeBatch', { date: batch.receivedDate }]
  return batch
}

export function validateDailyRecord(values, data, today) {
  const errors = {}
  const batch = checkBatchAndDate(errors, values, data, today)
  checkNumber(errors, values, 'feedKg')
  checkNumber(errors, values, 'deaths', { integer: true })
  if (data.farmType === 'layer') {
    checkNumber(errors, values, 'eggs', { integer: true })
    checkNumber(errors, values, 'brokenEggs', { integer: true })
    if (!errors.eggs && !errors.brokenEggs && Number(values.brokenEggs) > Number(values.eggs)) errors.brokenEggs = ['errors.brokenMoreThanEggs']
  } else {
    checkNumber(errors, values, 'avgWeightKg', { exclusive: true, optional: true, max: 10 })
  }

  if (batch && !errors.date && data.dailyRecords.some((r) => r.batchId === batch.id && r.date === values.date)) {
    errors.date = ['errors.duplicateRecord']
  }
  if (batch && !errors.deaths) {
    const live = liveChickens(batch, data.dailyRecords, data.sales, data.farmType)
    if (Number(values.deaths) > live) errors.deaths = ['errors.moreThanLive', { count: live }]
  }
  const hasType = feedTypesFor(data.farmType).includes(values.feedType)
  if (!hasType && Number(values.feedKg) > 0) errors.feedType = ['errors.required']
  if (!errors.date && !errors.feedKg && hasType) {
    const available = feedAvailableFor(values.feedType, values.date, data.feedPurchases, data.dailyRecords)
    if (Number(values.feedKg) > available + 1e-6) {
      errors.feedKg = ['errors.notEnoughFeed', { kg: Math.max(available, 0), date: values.date }]
    }
  }
  return errors
}

export function validateFeedPurchase(values, data, today) {
  const errors = {}
  checkBatchAndDate(errors, values, data, today)
  if (!feedTypesFor(data.farmType).includes(values.feedType)) errors.feedType = ['errors.required']
  checkNumber(errors, values, 'kg', { exclusive: true })
  checkNumber(errors, values, 'cost', { exclusive: true })
  return errors
}

export function validateExpense(values, data, today) {
  const errors = {}
  checkBatchAndDate(errors, values, data, today)
  if (!['medicine', 'electricity', 'water', 'transport', 'other'].includes(values.category)) errors.category = ['errors.required']
  checkNumber(errors, values, 'amount', { exclusive: true })
  return errors
}

export function validateSale(values, data, today) {
  const errors = {}
  const batch = checkBatchAndDate(errors, values, data, today)
  checkNumber(errors, values, 'quantity', { exclusive: true, integer: true })
  const layer = data.farmType === 'layer'
  if (!layer) checkNumber(errors, values, 'avgWeightKg', { exclusive: true, max: 10 })
  // Either the price (per kg, or per egg) or the total amount is enough.
  const priceField = layer ? 'unitPrice' : 'pricePerKg'
  const hasTotal = !isBlank(values.total)
  checkNumber(errors, values, priceField, { exclusive: true, optional: hasTotal })
  if (isBlank(values[priceField]) && hasTotal) checkNumber(errors, values, 'total', { exclusive: true })
  if (layer) {
    if (!errors.quantity && !errors.date) {
      const available = eggsAvailableOn(values.date, data.dailyRecords, data.sales)
      if (Number(values.quantity) > available) errors.quantity = ['errors.notEnoughEggs', { count: Math.max(available, 0), date: values.date }]
    }
  } else if (batch && !errors.quantity) {
    const live = liveChickens(batch, data.dailyRecords, data.sales)
    if (Number(values.quantity) > live) errors.quantity = ['errors.moreThanLive', { count: live }]
  }
  return errors
}

const isDate = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(value)) &&
  new Date(value).toISOString().startsWith(value)

export function validateBatch(values, data, today) {
  const errors = {}
  for (const field of ['code', 'name', 'breed', 'supplier']) {
    if (!String(values[field] ?? '').trim()) errors[field] = ['errors.required']
  }
  const code = String(values.code ?? '').trim().toLowerCase()
  if (!errors.code && data.batches.some((b) => b.code.toLowerCase() === code)) errors.code = ['errors.duplicateCode']
  if (!values.receivedDate) errors.receivedDate = ['errors.required']
  else if (!isDate(values.receivedDate)) errors.receivedDate = ['errors.invalidDate']
  else if (values.receivedDate > today) errors.receivedDate = ['errors.futureDate']
  checkNumber(errors, values, 'initialQty', { integer: true, exclusive: true })
  checkNumber(errors, values, 'purchaseCost')
  return errors
}

export const HEALTH_TYPES = ['vaccination', 'medicine', 'disease', 'treatment']

export function validateHealthRecord(values, data, today) {
  const errors = {}
  checkBatchAndDate(errors, values, data, today)
  if (!HEALTH_TYPES.includes(values.type)) errors.type = ['errors.required']
  if (!String(values.title ?? '').trim()) errors.title = ['errors.required']
  if (values.nextDate) {
    if (!isDate(values.nextDate)) errors.nextDate = ['errors.invalidDate']
    else if (values.date && values.nextDate < values.date) errors.nextDate = ['errors.nextBeforeDate']
  }
  return errors
}
