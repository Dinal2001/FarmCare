import cors from 'cors'
import express from 'express'
import { planChange, RECORD_TYPES } from '../../shared/changes.js'
import { pickFields } from './records.js'

const dateIn = (timeZone) => () => new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date())

/** Dependencies are passed in so tests can run without a Firebase project. */
export function createApp({ store, verifyToken, corsOrigin = 'http://localhost:5173', today = dateIn('Asia/Colombo') }) {
  const app = express()
  app.disable('x-powered-by')
  app.use(cors({ origin: corsOrigin }))
  app.use(express.json({ limit: '10kb' }))

  app.get('/api/health', (req, res) => res.json({ ok: true }))

  // Every route below needs a valid Firebase ID token. The user id comes only
  // from the verified token, so one farm can never read another's data.
  app.use('/api', async (req, res, next) => {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ')
    if (scheme !== 'Bearer' || !token) return res.status(401).json({ message: 'Sign in required' })
    try {
      req.uid = (await verifyToken(token)).uid
    } catch {
      return res.status(401).json({ message: 'Invalid or expired sign-in' })
    }
    next()
  })

  app.get('/api/farm', async (req, res) => res.json(await store.read(req.uid)))

  const change = async (req, res) => {
    const { collection, id = null } = req.params
    if (!Object.hasOwn(RECORD_TYPES, collection)) return res.status(404).json({ message: 'Unknown collection' })
    const remove = req.method === 'DELETE'
    const values = remove ? undefined : pickFields(req.body, RECORD_TYPES[collection].fields)

    const result = await store.change(req.uid, collection, id, (data) => planChange(data, collection, { id, values, remove }, today()))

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
