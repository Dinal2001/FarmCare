import cors from 'cors'
import express from 'express'
import { canDelete, canEdit, forWorker } from '../../shared/access.js'
import { planChange, RECORD_TYPES } from '../../shared/changes.js'
import { FARM_TYPES } from '../../shared/farmType.js'
import { pickFields } from './records.js'

const dateIn = (timeZone) => () => new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date())

/** Dependencies are passed in so tests can run without a Firebase project. */
export function createApp({ store, accounts, verifyToken, corsOrigin = 'http://localhost:5173', today = dateIn('Asia/Colombo') }) {
  const app = express()
  app.disable('x-powered-by')
  app.use(cors({ origin: corsOrigin }))
  app.use(express.json({ limit: '10kb' }))

  app.get('/api/health', (req, res) => res.json({ ok: true }))

  // Every route below needs a valid Firebase ID token. The user id, role and
  // farm come only from the verified token, so one farm can never read
  // another's data.
  app.use('/api', async (req, res, next) => {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ')
    if (scheme !== 'Bearer' || !token) return res.status(401).json({ message: 'Sign in required' })
    let claims
    try {
      claims = await verifyToken(token)
    } catch {
      return res.status(401).json({ message: 'Invalid or expired sign-in' })
    }
    const worker = claims.role === 'worker'
    req.user = { uid: claims.uid, role: worker ? 'worker' : 'owner' }
    // An owner may have several farms and says which one with a header. Workers have one farm.
    const wanted = req.headers['x-farm-id']
    req.farmId = worker ? claims.farmId : claims.uid
    if (!worker && typeof wanted === 'string' && wanted !== claims.uid) {
      if (!(await store.ownsFarm(claims.uid, wanted))) return res.status(403).json({ message: 'No access to this farm' })
      req.farmId = wanted
    }
    req.ownerId = claims.uid
    // Checked every time, so a removed worker loses access at once.
    if (worker && !(await store.isMember(req.farmId, req.user.uid))) return res.status(403).json({ message: 'No access to this farm' })
    next()
  })

  app.get('/api/farm', async (req, res) => {
    const data = await store.read(req.farmId)
    res.json(req.user.role === 'worker' ? forWorker(data, req.user.uid) : data)
  })

  const ownerOnly = (req, res, next) => (req.user.role === 'owner' ? next() : res.status(403).json({ message: 'Owner only' }))

  const MAX_EXTRA_FARMS = 5

  app.get('/api/farms', ownerOnly, async (req, res) => res.json(await store.listFarms(req.ownerId)))

  app.post('/api/farms', ownerOnly, async (req, res) => {
    const farmType = req.body?.farmType
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 60) : ''
    if (!FARM_TYPES.includes(farmType)) return res.status(400).json({ errors: { form: ['errors.required'] } })
    const farms = await store.listFarms(req.ownerId)
    if (farms.length > MAX_EXTRA_FARMS) return res.status(400).json({ errors: { form: ['errors.tooManyFarms'] } })
    const id = await store.createFarm(req.ownerId, { name: name || null, farmType })
    res.status(201).json({ id, name: name || null, farmType })
  })

  // The type can be chosen, or changed, only while the farm has no batches.
  app.put('/api/farm/type', ownerOnly, async (req, res) => {
    const farmType = req.body?.farmType
    if (!FARM_TYPES.includes(farmType)) return res.status(400).json({ errors: { form: ['errors.required'] } })
    if ((await store.read(req.farmId)).batches.length) return res.status(400).json({ errors: { form: ['errors.typeLocked'] } })
    await store.setFarmType(req.farmId, farmType)
    res.json({ farmType })
  })

  app.get('/api/workers', ownerOnly, async (req, res) => res.json(await store.listMembers(req.farmId)))

  app.post('/api/workers', ownerOnly, async (req, res) => {
    const { name, email } = pickFields(req.body, ['name', 'email'])
    // Not trimmed or shortened: a password must be saved exactly as typed.
    const password = typeof req.body?.password === 'string' ? req.body.password : ''
    const errors = {}
    if (!name) errors.name = ['errors.required']
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = ['login.invalidEmail']
    if (password.length < 6 || password.length > 100) errors.password = ['login.weakPassword']
    if (Object.keys(errors).length) return res.status(400).json({ errors })

    let id
    try {
      id = await accounts.create({ name, email, password, farmId: req.farmId })
    } catch (error) {
      if (error.code === 'auth/email-already-exists') return res.status(400).json({ errors: { email: ['login.emailInUse'] } })
      if (error.code === 'auth/invalid-password') return res.status(400).json({ errors: { password: ['login.weakPassword'] } })
      throw error
    }
    await store.addMember(req.farmId, id, { name, email })
    res.status(201).json({ id, name, email })
  })

  app.delete('/api/workers/:id', ownerOnly, async (req, res) => {
    const { id } = req.params
    if (!(await store.isMember(req.farmId, id))) return res.status(404).json({ message: 'Worker not found' })
    await store.removeMember(req.farmId, id)
    await accounts.remove(id)
    res.status(204).end()
  })

  const change = async (req, res) => {
    const { collection, id = null } = req.params
    if (!Object.hasOwn(RECORD_TYPES, collection)) return res.status(404).json({ message: 'Unknown collection' })
    const remove = req.method === 'DELETE'
    const values = remove ? undefined : pickFields(req.body, RECORD_TYPES[collection].fields)
    if (remove && !canDelete(req.user)) return res.status(403).json({ message: 'Owner only' })

    const result = await store.change(req.farmId, collection, id, (data) => {
      if (data.farmType === null) return { errors: { form: ['errors.chooseFarmType'] } }
      const existing = data[collection].find((r) => r.id === id)
      if (existing && !canEdit(req.user, collection, existing)) return { forbidden: true }
      const planned = planChange(data, collection, { id, values, remove }, today())
      if (planned.item) {
        // Remembers who added it. Older records have no name and count as the owner's.
        const createdBy = existing ? existing.createdBy : req.user.uid
        if (createdBy) planned.item.createdBy = createdBy
      }
      return planned
    })

    if (result.forbidden) return res.status(403).json({ message: 'You cannot change this record' })
    if (result.notFound) return res.status(404).json({ message: 'Record not found' })
    if (result.errors) return res.status(400).json({ errors: result.errors })
    if (result.remove) return res.status(204).end()
    res.status(id === null ? 201 : 200).json(result.item)
  }

  app.post('/api/:collection', change)
  app.put('/api/:collection/:id', change)
  app.delete('/api/:collection/:id', change)

  app.use((error, req, res, _next) => {
    const status = error.status ?? 500
    if (status >= 500) console.error(error)
    res.status(status).json({ message: status >= 500 ? 'Server error' : 'Bad request' })
  })

  return app
}
