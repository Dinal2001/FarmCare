import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from '../src/app.js'
import { createFirestoreStore } from '../src/firestoreStore.js'
import { seedFarm } from '../src/seedFarm.js'
import { createMemoryStore } from './memoryStore.js'

let server
let base

before(async () => {
  const claims = new Map() // stands in for the roles stored on Firebase accounts
  const verifyToken = async (token) => {
    if (!token.startsWith('user-')) throw new Error('bad token')
    return { uid: token, ...claims.get(token) }
  }
  let made = 0
  const accounts = {
    create: async ({ email, farmId }) => {
      if (email === 'taken@example.com') throw Object.assign(new Error(), { code: 'auth/email-already-exists' })
      const uid = `user-w${++made}`
      claims.set(uid, { role: 'worker', farmId })
      return uid
    },
    remove: async () => {},
  }
  const app = createApp({ store: createMemoryStore(), accounts, verifyToken, today: () => '2026-03-10' })
  await new Promise((resolve) => (server = app.listen(0, resolve)))
  base = `http://localhost:${server.address().port}/api`
})
after(() => server.close())

const typed = new Set(['user-eggs']) // accounts whose owner has chosen a type (user-eggs is left to choose in its own test)

async function call(path, { user = 'user-a', body, method = body ? 'POST' : 'GET', farm } = {}) {
  if (path === '/farm/type' && user !== 'user-eggs') typed.add(user)
  // A new farm must pick a type before anything else; most tests want a broiler farm.
  if (user && path === '/batches' && method === 'POST' && !typed.has(user)) await call('/farm/type', { user, body: { farmType: 'broiler' }, method: 'PUT' })
  const response = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(user && { Authorization: `Bearer ${user}` }), ...(farm && { 'X-Farm-Id': farm }) },
    body: body && (typeof body === 'string' ? body : JSON.stringify(body)),
  })
  return { status: response.status, body: response.status === 204 ? null : await response.json() }
}

const batch = { code: 'B-1', name: 'One', receivedDate: '2026-03-01', initialQty: '100', breed: 'Cobb', supplier: 'S', purchaseCost: '2000' }

test('requests without a valid sign-in are refused', async () => {
  assert.equal((await call('/farm', { user: null })).status, 401)
  assert.equal((await call('/farm', { user: 'forged' })).status, 401)
  assert.equal((await call('/batches', { user: null, body: batch })).status, 401)
})

test('saves records and enforces the business rules', async () => {
  const created = await call('/batches', { body: { ...batch, status: 'completed', ownerId: 'x' } })
  assert.equal(created.status, 201)
  assert.equal(created.body.initialQty, 100)
  assert.equal(created.body.status, 'active')
  assert.equal(created.body.ownerId, undefined)
  const batchId = created.body.id

  assert.equal((await call('/batches', { body: batch })).body.errors.code[0], 'errors.duplicateCode')

  const day = { batchId, feedType: 'starter', date: '2026-03-02', feedKg: '10', deaths: '1' }
  assert.equal((await call('/dailyRecords', { body: day })).body.errors.feedKg[0], 'errors.notEnoughFeed')
  await call('/feedPurchases', { body: { batchId, feedType: 'starter', date: '2026-03-01', kg: 50, cost: 11500 } })
  assert.equal((await call('/dailyRecords', { body: day })).status, 201)
  assert.equal((await call('/dailyRecords', { body: day })).body.errors.date[0], 'errors.duplicateRecord')

  const sale = { batchId, date: '2026-03-09', quantity: 10, avgWeightKg: 2, pricePerKg: 600, total: 999999 }
  assert.equal((await call('/sales', { body: sale })).body.total, 12000)
  assert.equal((await call('/sales', { body: { ...sale, quantity: 90 } })).body.errors.quantity[0], 'errors.moreThanLive')
})

test('each account sees only its own farm', async () => {
  await call('/farm/type', { user: 'user-b', body: { farmType: 'broiler' }, method: 'PUT' })
  const other = await call('/farm', { user: 'user-b' })
  assert.deepEqual(other.body.batches, [])
  const mine = await call('/farm')
  const attempt = await call('/expenses', { user: 'user-b', body: { batchId: mine.body.batches[0].id, date: '2026-03-02', category: 'water', amount: 5 } })
  assert.equal(attempt.body.errors.batchId[0], 'errors.required')
})

test('bad input gets a clear status, not a crash', async () => {
  assert.equal((await call('/users', { body: {} })).status, 404)
  assert.equal((await call('/constructor', { body: {} })).status, 404)
  assert.equal((await call('/sales', { body: '{oops' })).status, 400)
  assert.equal((await call('/batches', { body: { ...batch, code: 'B-2', receivedDate: '2026-02-31' } })).body.errors.receivedDate[0], 'errors.invalidDate')
  assert.equal((await call('/batches', { body: { ...batch, code: 'B-3', initialQty: true } })).body.errors.initialQty[0], 'errors.required')
})

test('records can be edited and deleted only when the farm stays consistent', async () => {
  const user = 'user-edit'
  const post = (path, body) => call(path, { user, body })
  const put = (path, body) => call(path, { user, body, method: 'PUT' })
  const del = (path) => call(path, { user, method: 'DELETE' })

  const batchId = (await post('/batches', batch)).body.id
  const feedId = (await post('/feedPurchases', { batchId, feedType: 'starter', date: '2026-03-01', kg: 50, cost: 100 })).body.id
  const day = { batchId, feedType: 'starter', date: '2026-03-02', feedKg: 40, deaths: 5 }
  const dayId = (await post('/dailyRecords', day)).body.id

  assert.equal((await del(`/feedPurchases/${feedId}`)).body.errors.form[0], 'errors.stockNegative')
  assert.equal((await del(`/batches/${batchId}`)).body.errors.form[0], 'errors.batchHasRecords')
  assert.equal((await put(`/batches/${batchId}`, { ...batch, initialQty: 4 })).body.errors.form[0], 'errors.liveNegative')
  assert.equal((await put(`/batches/${batchId}`, { ...batch, receivedDate: '2026-03-05' })).body.errors.form[0], 'errors.recordsBeforeBatch')

  // Editing a record does not count its old values against itself.
  const edited = await put(`/dailyRecords/${dayId}`, { ...day, feedKg: 50 })
  assert.equal(edited.status, 200)
  assert.equal(edited.body.feedKg, 50)

  assert.equal((await put(`/batches/${batchId}`, { ...batch, status: 'completed' })).body.status, 'completed')
  assert.equal((await post('/expenses', { batchId, date: '2026-03-03', category: 'water', amount: 1 })).body.errors.batchId[0], 'errors.batchCompleted')

  assert.equal((await call(`/dailyRecords/${dayId}`, { user: 'user-b', method: 'DELETE' })).status, 404)
  assert.equal((await del(`/dailyRecords/${dayId}`)).status, 204)
  assert.equal((await del(`/feedPurchases/${feedId}`)).status, 204)
  assert.equal((await del(`/batches/${batchId}`)).status, 204)
})

test('sales accept a total instead of a price, and health dates are checked', async () => {
  const user = 'user-sale'
  const batchId = (await call('/batches', { user, body: batch })).body.id
  const sale = await call('/sales', { user, body: { batchId, date: '2026-03-05', quantity: 10, avgWeightKg: 2, total: 13000 } })
  assert.equal(sale.body.total, 13000)
  assert.equal(sale.body.pricePerKg, null)

  const health = { batchId, date: '2026-03-05', type: 'vaccination', title: 'ND' }
  assert.equal((await call('/healthRecords', { user, body: { ...health, nextDate: '2026-03-01' } })).body.errors.nextDate[0], 'errors.nextBeforeDate')
  assert.equal((await call('/healthRecords', { user, body: { ...health, nextDate: '2026-03-20' } })).status, 201)
})

test('Firestore store reads before writing, and writes nothing when invalid', async () => {
  const log = []
  const ref = (path) => ({
    path,
    doc: (id) => ref(`${path}/${id}`),
    collection: (name) => ref(`${path}/${name}`),
    orderBy: () => ref(path),
  })
  const tx = {
    get: async () => (log.push('get'), { docs: [], data: () => undefined }),
    create: (r) => log.push(`create ${r.path}`),
    set: (r) => log.push(`set ${r.path}`),
    delete: (r) => log.push(`delete ${r.path}`),
  }
  const store = createFirestoreStore({ collection: (name) => ref(name), runTransaction: (fn) => fn(tx) })

  await store.change('u1', 'sales', null, () => ({ errors: { date: ['x'] } }))
  assert.ok(log.every((entry) => entry === 'get'))

  log.length = 0
  await store.change('u1', 'dailyRecords', null, () => ({ item: { deaths: 0 } }))
  assert.match(log.at(-2), /^create farms\/u1\/dailyRecords\//)
  assert.equal(log.at(-1), 'set farms/u1')

  log.length = 0
  await store.change('u1', 'sales', 's1', () => ({ remove: true }))
  assert.deepEqual(log.slice(-2), ['delete farms/u1/sales/s1', 'set farms/u1'])
})

test('seeding fills an empty farm once, within the batch write limit', async () => {
  const written = []
  let empty = true
  const ref = (path) => ({
    path,
    doc: (id) => ref(`${path}/${id}`),
    collection: (name) => ref(`${path}/${name}`),
    limit: () => ({ get: async () => ({ empty }) }),
  })
  const db = {
    collection: (name) => ref(name),
    batch: () => ({ set: (r) => written.push(r.path), commit: async () => {} }),
  }
  const count = await seedFarm(db, 'u1')
  assert.ok(count > 0 && count <= 500)
  assert.equal(new Set(written).size, count)
  empty = false
  assert.equal(await seedFarm(db, 'u1'), 0)
})

test('a worker adds farm details but never receives the money the owner entered', async () => {
  const owner = 'user-boss'
  const post = (path, body, user = owner) => call(path, { user, body })
  const batchId = (await post('/batches', batch)).body.id
  await post('/feedPurchases', { batchId, feedType: 'starter', date: '2026-03-01', kg: 100, cost: 23000 })
  await post('/expenses', { batchId, date: '2026-03-02', category: 'water', amount: 700 })
  await post('/sales', { batchId, date: '2026-03-03', quantity: 5, avgWeightKg: 2, pricePerKg: 600 })

  const who = { name: 'Kamal', email: 'kamal@example.com', password: 'secret123' }
  assert.equal((await post('/workers', { ...who, password: '1' })).body.errors.password[0], 'login.weakPassword')
  assert.equal((await post('/workers', { ...who, email: 'taken@example.com' })).body.errors.email[0], 'login.emailInUse')
  const worker = (await post('/workers', who)).body.id
  assert.equal((await call('/workers', { user: owner })).body.length, 1)

  const farm = (await call('/farm', { user: worker })).body
  assert.equal(farm.batches[0].purchaseCost, undefined)
  assert.equal(farm.feedPurchases[0].cost, undefined)
  assert.equal(farm.feedPurchases[0].kg, 100)
  assert.deepEqual(farm.expenses, [])
  assert.equal(farm.sales[0].quantity, 5)
  assert.equal(farm.sales[0].total, undefined)
  assert.equal(farm.sales[0].pricePerKg, undefined)

  // What the worker adds lands in the owner's farm, amounts and all.
  const bought = await post('/feedPurchases', { batchId, feedType: 'grower', date: '2026-03-04', kg: 50, cost: 9000 }, worker)
  assert.equal(bought.status, 201)
  const day = await post('/dailyRecords', { batchId, feedType: 'starter', date: '2026-03-04', feedKg: 10, deaths: 1 }, worker)
  assert.equal(day.status, 201)
  assert.equal((await call('/farm', { user: owner })).body.feedPurchases.length, 2)
  assert.equal((await call('/farm', { user: worker })).body.feedPurchases[1].cost, 9000)

  const edit = (path, body, user = worker) => call(path, { user, body, method: 'PUT' })
  assert.equal((await edit(`/dailyRecords/${day.body.id}`, { batchId, feedType: 'starter', date: '2026-03-04', feedKg: 12, deaths: 1 })).status, 200)
  assert.equal((await edit(`/feedPurchases/${bought.body.id}`, { batchId, feedType: 'grower', date: '2026-03-04', kg: 60, cost: 9500 })).status, 200)
  assert.equal((await edit(`/feedPurchases/${farm.feedPurchases[0].id}`, { batchId, feedType: 'starter', date: '2026-03-01', kg: 100, cost: 1 })).status, 403)
  assert.equal((await edit(`/batches/${batchId}`, batch)).status, 403)
  // The owner correcting the worker's entry leaves it the worker's to see.
  await edit(`/feedPurchases/${bought.body.id}`, { batchId, feedType: 'grower', date: '2026-03-04', kg: 60, cost: 9600 }, owner)
  assert.equal((await call('/farm', { user: worker })).body.feedPurchases[1].cost, 9600)

  assert.equal((await call(`/dailyRecords/${day.body.id}`, { user: worker, method: 'DELETE' })).status, 403)
  assert.equal((await call('/workers', { user: worker })).status, 403)
  assert.equal((await post('/workers', who, worker)).status, 403)

  // Another owner cannot remove this worker.
  assert.equal((await call(`/workers/${worker}`, { user: 'user-other', method: 'DELETE' })).status, 404)
  assert.equal((await call(`/workers/${worker}`, { user: owner, method: 'DELETE' })).status, 204)
  assert.equal((await call('/farm', { user: worker })).status, 403)
})

test('an egg farm must choose its type first, then tracks eggs instead of bird weights', async () => {
  const owner = 'user-eggs'
  const send = (path, body, method = 'POST', user = owner) => call(path, { user, body, method })
  assert.equal((await call('/farm', { user: owner })).body.farmType, null)
  assert.equal((await send('/batches', batch)).body.errors.form[0], 'errors.chooseFarmType')
  assert.equal((await send('/farm/type', { farmType: 'ostrich' }, 'PUT')).status, 400)
  assert.equal((await send('/farm/type', { farmType: 'layer' }, 'PUT')).status, 200)
  assert.equal((await call('/farm', { user: owner })).body.farmType, 'layer')

  const batchId = (await send('/batches', batch)).body.id
  assert.equal((await send('/farm/type', { farmType: 'broiler' }, 'PUT')).body.errors.form[0], 'errors.typeLocked')
  // An egg farm feeds Chick Starter, Grower, Developer and Layer feed, not Finisher.
  const buy = { batchId, date: '2026-03-01', kg: 100, cost: 23000 }
  assert.equal((await send('/feedPurchases', { ...buy, feedType: 'finisher' })).body.errors.feedType[0], 'errors.required')
  assert.equal((await send('/feedPurchases', { ...buy, feedType: 'developer' })).status, 201)
  assert.equal((await send('/feedPurchases', { ...buy, feedType: 'layer' })).status, 201)

  const day = { batchId, date: '2026-03-04', feedType: 'layer', feedKg: 10, deaths: 1, eggs: 300, brokenEggs: 12 }
  assert.equal((await send('/dailyRecords', { ...day, eggs: '' })).body.errors.eggs[0], 'errors.required')
  assert.equal((await send('/dailyRecords', { ...day, brokenEggs: 301 })).body.errors.brokenEggs[0], 'errors.brokenMoreThanEggs')
  const record = await send('/dailyRecords', day)
  assert.equal(record.status, 201)
  assert.equal(record.body.avgWeightKg, undefined)

  // 288 eggs are in stock: selling more is refused, and the price is per egg.
  const sale = { batchId, date: '2026-03-05', quantity: 289, unitPrice: 55 }
  assert.equal((await send('/sales', sale)).body.errors.quantity[0], 'errors.notEnoughEggs')
  const sold = await send('/sales', { ...sale, quantity: 200 })
  assert.equal(sold.body.total, 11000)
  assert.equal((await send('/sales', { batchId, date: '2026-03-05', quantity: 10, total: 600 })).body.total, 600)

  // Hens are only lost to deaths, never to egg sales.
  const farm = (await call('/farm', { user: owner })).body
  assert.equal(farm.sales.length, 2)
  assert.equal((await send('/dailyRecords', { ...day, date: '2026-03-06', deaths: 500 })).body.errors.deaths[0], 'errors.moreThanLive')

  // Removing eggs that were already sold would leave the stock negative.
  assert.equal((await send(`/dailyRecords/${record.body.id}`, null, 'DELETE')).body.errors.form[0], 'errors.eggsNegative')
})

test('a farm that already has batches counts as a broiler farm', async () => {
  const user = 'user-old'
  typed.add(user) // skip the helper: this farm never chose a type
  const store = createMemoryStore()
  await store.change(user, 'batches', null, () => ({ item: { code: 'B-1' } }))
  assert.equal((await store.read(user)).farmType, 'broiler')
  assert.equal((await createMemoryStore().read('nobody')).farmType, null)
})

test('one owner can run a broiler farm and an egg farm, each with its own data', async () => {
  const owner = 'user-two'
  const batchBody = { ...batch, code: 'X-1' }
  assert.equal((await call('/batches', { user: owner, body: batchBody })).status, 201) // main farm: broiler
  const created = await call('/farms', { user: owner, body: { name: ' Egg shed ', farmType: 'layer' } })
  assert.equal(created.status, 201)
  assert.equal(created.body.name, 'Egg shed')
  assert.equal((await call('/farms', { user: owner, body: { farmType: 'cattle' } })).status, 400)

  const farms = (await call('/farms', { user: owner })).body
  assert.deepEqual(farms.map((f) => f.farmType), ['broiler', 'layer'])
  assert.equal(farms[0].id, owner)

  const egg = created.body.id
  assert.equal((await call('/farm', { user: owner, farm: egg })).body.farmType, 'layer')
  assert.equal((await call('/farm', { user: owner, farm: egg })).body.batches.length, 0)
  assert.equal((await call('/batches', { user: owner, farm: egg, body: { ...batchBody, code: 'F-1' } })).status, 201)
  assert.equal((await call('/farm', { user: owner })).body.batches.length, 1)
  assert.equal((await call('/farm', { user: owner })).body.farmType, 'broiler')

  // Nobody else may use this farm, and a worker stays on the farm they were made for.
  assert.equal((await call('/farm', { user: 'user-nosy', farm: egg })).status, 403)
  assert.equal((await call('/farms', { user: 'user-nosy' })).body.length, 1)
  const worker = (await call('/workers', { user: owner, farm: egg, body: { name: 'Sunil', email: 's@example.com', password: 'secret123' } })).body.id
  assert.equal((await call('/farm', { user: worker, farm: owner })).body.farmType, 'layer')
  assert.equal((await call('/farms', { user: worker })).status, 403)
})
