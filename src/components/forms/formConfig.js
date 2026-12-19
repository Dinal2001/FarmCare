// What each form shows. The rules themselves are in shared/changes.js.
import { feedTypesFor } from '../../../shared/calculations'
import { HEALTH_TYPES } from '../../../shared/validation'

const CATEGORIES = ['medicine', 'electricity', 'water', 'transport', 'other']
const number = (name, labelKey, extra = {}) => ({ name, labelKey, type: 'number', min: 0, step: 'any', inputMode: 'decimal', ...extra })
const whole = (name, labelKey, extra = {}) => number(name, labelKey, { step: 1, inputMode: 'numeric', ...extra })
const text = (name, labelKey, extra = {}) => ({ name, labelKey, type: 'text', maxLength: 200, ...extra })
const select = (name, labelKey, options, optionPrefix) => ({ name, labelKey, type: 'select', options, optionPrefix, initial: options[0] })

// Starts empty so the type is always chosen on purpose.
const feedTypeFor = (farmType) => select('feedType', 'fields.feedType', ['', ...feedTypesFor(farmType)], 'feedTypes')
const feedType = feedTypeFor('broiler')
const layerFeedType = feedTypeFor('layer')

export const FORMS = {
  batches: {
    addKey: 'actions.addBatch',
    editKey: 'actions.editBatch',
    fields: [
      text('code', 'fields.batchId', { maxLength: 20 }),
      text('name', 'fields.batchName', { maxLength: 60 }),
      { name: 'receivedDate', labelKey: 'fields.receivedDate', type: 'date', today: true },
      whole('initialQty', 'fields.initialQty'),
      text('breed', 'fields.breed', { maxLength: 60 }),
      text('supplier', 'fields.supplier', { maxLength: 60 }),
      number('purchaseCost', 'fields.purchaseCost'),
    ],
  },
  dailyRecords: {
    addKey: 'actions.addDaily',
    editKey: 'actions.editDaily',
    fields: [
      feedType,
      number('feedKg', 'fields.feedKg'),
      whole('deaths', 'fields.deaths', { initial: '0' }),
      number('avgWeightKg', 'fields.avgWeightOptional'),
      text('notes', 'fields.notes'),
    ],
  },
  feedPurchases: {
    addKey: 'actions.addFeed',
    editKey: 'actions.editFeed',
    fields: [feedType, number('kg', 'fields.quantityKg'), number('cost', 'fields.totalCost'), text('supplier', 'fields.supplierOptional', { maxLength: 60 })],
  },
  expenses: {
    addKey: 'actions.addExpense',
    editKey: 'actions.editExpense',
    hintKey: 'forms.expenseHint',
    fields: [select('category', 'fields.category', CATEGORIES, 'categories'), number('amount', 'fields.amountRs'), text('note', 'fields.notes')],
  },
  sales: {
    addKey: 'actions.addSale',
    editKey: 'actions.editSale',
    hintKey: 'forms.saleHint',
    fields: [
      whole('quantity', 'fields.quantitySold'),
      number('avgWeightKg', 'fields.avgWeight'),
      number('pricePerKg', 'fields.pricePerKg'),
      number('total', 'fields.totalAmountRs'),
    ],
  },
  healthRecords: {
    addKey: 'actions.addHealth',
    editKey: 'actions.editHealth',
    hintKey: 'forms.healthHint',
    fields: [
      select('type', 'fields.healthType', HEALTH_TYPES, 'healthTypes'),
      text('title', 'fields.healthTitle', { maxLength: 80 }),
      { name: 'nextDate', labelKey: 'fields.nextDate', type: 'date' },
      text('notes', 'fields.notes'),
    ],
  },
}

// An egg farm records eggs instead of bird weights, and sells eggs by count.
const LAYER_FORMS = {
  feedPurchases: {
    fields: [layerFeedType, number('kg', 'fields.quantityKg'), number('cost', 'fields.totalCost'), text('supplier', 'fields.supplierOptional', { maxLength: 60 })],
  },
  dailyRecords: {
    fields: [
      layerFeedType,
      number('feedKg', 'fields.feedKg'),
      whole('eggs', 'fields.eggs'),
      whole('brokenEggs', 'fields.brokenEggs', { initial: '0' }),
      whole('deaths', 'fields.deaths', { initial: '0' }),
      text('notes', 'fields.notes'),
    ],
  },
  sales: {
    hintKey: 'forms.saleHint',
    fields: [whole('quantity', 'fields.quantitySold'), number('unitPrice', 'fields.pricePerEgg'), number('total', 'fields.totalAmountRs')],
  },
}

export const getForm = (collection, farmType) => (farmType === 'layer' && LAYER_FORMS[collection] ? { ...FORMS[collection], ...LAYER_FORMS[collection] } : FORMS[collection])
