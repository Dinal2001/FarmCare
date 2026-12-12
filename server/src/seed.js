// Copies the SAMPLE data into one account, for demonstrations.
// Usage: npm run seed -- you@example.com   (create the account in the app first)
import { auth, db } from './firebase.js'
import { seedFarm } from './seedFarm.js'

const email = process.argv[2]
if (!email) {
  console.error('Usage: npm run seed -- you@example.com')
  process.exit(1)
}

const { uid } = await auth.getUserByEmail(email)
const count = await seedFarm(db, uid)
console.log(count ? `Added ${count} sample records for ${email}` : 'This account already has data. Nothing was changed.')
