// Stand-in for Firestore in tests only.
import { randomUUID } from 'node:crypto'

const emptyFarm = () => ({ batches: [], dailyRecords: [], feedPurchases: [], expenses: [], sales: [], healthRecords: [] })

export function createMemoryStore() {
  const farms = new Map()
  const farm = (uid) => farms.get(uid) ?? farms.set(uid, emptyFarm()).get(uid)
  return {
    read: async (uid) => structuredClone(farm(uid)),
    change: async (uid, collection, id, plan) => {
      const result = plan(structuredClone(farm(uid)))
      if (result.errors || result.notFound) return result
      const list = farm(uid)[collection]
      const index = list.findIndex((r) => r.id === id)
      if (result.remove) {
        list.splice(index, 1)
        return result
      }
      const item = { ...result.item, id: id ?? randomUUID() }
      if (id === null) list.push(item)
      else list[index] = item
      return { item }
    },
  }
}
