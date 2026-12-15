// Layout: farms/{userId}/{batches|dailyRecords|feedPurchases|expenses|sales|healthRecords}/{id}
import { randomUUID } from 'node:crypto'

export const COLLECTIONS = ['batches', 'dailyRecords', 'feedPurchases', 'expenses', 'sales', 'healthRecords']

export function createFirestoreStore(db) {
  const farmDoc = (uid) => db.collection('farms').doc(uid)

  async function readAll(uid, get) {
    const farm = farmDoc(uid)
    const entries = await Promise.all(
      COLLECTIONS.map(async (name) => {
        const snapshot = await get(farm.collection(name).orderBy('createdAt'))
        return [name, snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }))]
      }),
    )
    return Object.fromEntries(entries)
  }

  return {
    read: (uid) => readAll(uid, (query) => query.get()),

    // Workers: farms/{ownerId}/workers/{workerId}
    listMembers: async (farmId) => (await farmDoc(farmId).collection('workers').orderBy('createdAt').get()).docs.map((doc) => ({ id: doc.id, name: doc.data().name, email: doc.data().email })),
    isMember: async (farmId, uid) => (await farmDoc(farmId).collection('workers').doc(uid).get()).exists,
    addMember: (farmId, uid, details) => farmDoc(farmId).collection('workers').doc(uid).set({ ...details, createdAt: new Date().toISOString() }),
    removeMember: (farmId, uid) => farmDoc(farmId).collection('workers').doc(uid).delete(),

    /**
     * Checks and saves in one transaction. Every write also touches the farm
     * document, so two saves at once cannot both pass the stock or duplicate checks.
     * `id` is null for a new record.
     */
    change: (uid, collection, id, plan) =>
      db.runTransaction(async (tx) => {
        const farm = farmDoc(uid)
        await tx.get(farm)
        const data = await readAll(uid, (query) => tx.get(query))
        const result = plan(data)
        if (result.errors || result.notFound || result.forbidden) return result

        const docId = id ?? randomUUID()
        const ref = farm.collection(collection).doc(docId)
        const now = new Date().toISOString()
        let item
        if (result.remove) tx.delete(ref)
        else if (id === null) {
          item = { ...result.item, createdAt: now }
          tx.create(ref, item)
        } else {
          item = { ...result.item, createdAt: data[collection].find((r) => r.id === id).createdAt }
          tx.set(ref, item)
        }
        tx.set(farm, { updatedAt: now }, { merge: true })
        return result.remove ? result : { item: { ...item, id: docId } }
      }),
  }
}
