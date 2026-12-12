import { createSampleData } from '../../src/data/mockData.js'
import { COLLECTIONS } from './firestoreStore.js'

/** Returns how many records were added, or 0 if the farm already has data. */
export async function seedFarm(db, uid) {
  const farm = db.collection('farms').doc(uid)
  // Never mix sample data into a farm that already has records.
  if (!(await farm.collection('batches').limit(1).get()).empty) return 0

  const sample = createSampleData()
  const writer = db.batch() // at most 500 writes; the sample is far smaller
  const start = Date.now()
  let count = 0
  for (const name of COLLECTIONS) {
    for (const { id, ...item } of sample[name]) {
      writer.set(farm.collection(name).doc(id), { ...item, createdAt: new Date(start + count++).toISOString() })
    }
  }
  await writer.commit()
  return count
}
