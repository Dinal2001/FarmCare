import { createApp } from './app.js'
import { auth, db } from './firebase.js'
import { createFirestoreStore } from './firestoreStore.js'

const port = process.env.PORT ?? 4000
const timeZone = process.env.FARM_TIMEZONE ?? 'Asia/Colombo'

createApp({
  store: createFirestoreStore(db),
  verifyToken: (token) => auth.verifyIdToken(token),
  corsOrigin: process.env.CORS_ORIGIN,
  today: () => new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date()),
}).listen(port, () => console.log(`FarmCare API on http://localhost:${port}`))
