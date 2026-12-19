// Layout: farms/{userId}/{batches|dailyRecords|feedPurchases|expenses|sales|healthRecords}/{id}
import { randomUUID } from 'node:crypto'
import { resolveFarmType } from '../../shared/farmType.js'

export const COLLECTIONS = ['batches', 'dailyRecords', 'feedPurchases', 'expenses', 'sales', 'healthRecords']

export function createFirestoreStore(db) {
  const farmDoc = (uid) => db.collection('farms').doc(uid)

  async function readAll(uid, get) {
    const farm = farmDoc(uid)
    const [entries, farmSnapshot] = await Promise.all([
      Promise.all(
        COLLECTIONS.map(async (name) => {
          const snapshot = await get(farm.collection(name).orderBy('createdAt'))
          return [name, snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id }))]
        }),
      ),
      get(farm),
    ])
    const data = Object.fromEntries(entries)
    return { ...data, farmType: resolveFarmType(farmSnapshot.data()?.farmType, data.batches.length) }
  }

  return {
    read: (uid) => readAll(uid, (query) => query.get()),
    setFarmType: (uid, farmType) => farmDoc(uid).set({ farmType }, { merge: true }),

    // An owner's own farm has the same id as the owner. Extra farms have their own id and an ownerId.
    listFarms: async (ownerId) => {
      const main = farmDoc(ownerId)
      const [mainSnapshot, firstBatch, extra] = await Promise.all([
        main.get(),
        main.collection('batches').limit(1).get(),
        db.collection('farms').where('ownerId', '==', ownerId).get(),
      ])
      const details = (doc) => ({ id: doc.id, name: doc.data().name ?? null, farmType: resolveFarmType(doc.data().farmType, doc.id === ownerId ? firstBatch.size : 1) })
      const more = extra.docs.sort((a, b) => String(a.data().createdAt).localeCompare(String(b.data().createdAt)))
      return [
        { id: ownerId, name: mainSnapshot.data()?.name ?? null, farmType: resolveFarmType(mainSnapshot.data()?.farmType, firstBatch.size) },
        ...more.map(details),
      ]
    },
    ownsFarm: async (ownerId, farmId) => (await farmDoc(farmId).get()).data()?.ownerId === ownerId,
    createFarm: async (ownerId, { name, farmType }) => {
      const id = randomUUID()
      await farmDoc(id).set({ ownerId, name, farmType, createdAt: new Date().toISOString() })
      return id
    },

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
