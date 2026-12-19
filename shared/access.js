// Who may see and change what. The server enforces this; the website uses the
// same rules to decide which buttons to show.

// Workers may correct these whoever entered them: they hold no money.
const OPEN_TO_WORKERS = ['dailyRecords', 'healthRecords']

export const isWorker = (user) => user.role === 'worker'

/** Records with money in them can be edited by a worker only if they added them. */
export const canEdit = (user, collection, record) =>
  !isWorker(user) || OPEN_TO_WORKERS.includes(collection) || record.createdBy === user.uid

export const canDelete = (user) => !isWorker(user)

const without = (record, keys) => Object.fromEntries(Object.entries(record).filter(([key]) => !keys.includes(key)))

/**
 * The farm as a worker receives it. Money that someone else entered never
 * leaves the server, so profit cannot be worked out from it.
 */
export function forWorker(data, uid) {
  const hide = (rows, keys) => rows.map((r) => (r.createdBy === uid ? r : without(r, keys)))
  return {
    ...data,
    batches: hide(data.batches, ['purchaseCost']),
    feedPurchases: hide(data.feedPurchases, ['cost']),
    expenses: data.expenses.filter((r) => r.createdBy === uid),
    // Sales stay in the list because live chicken counts need the quantities.
    sales: hide(data.sales, ['pricePerKg', 'unitPrice', 'total']),
  }
}
