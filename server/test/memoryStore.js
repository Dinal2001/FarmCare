// Stand-in for Firestore in tests only.
import { randomUUID } from 'node:crypto'
import { resolveFarmType } from '../../shared/farmType.js'

const emptyFarm = () => ({ batches: [], dailyRecords: [], feedPurchases: [], expenses: [], sales: [], healthRecords: [] })

export function createMemoryStore() {
  const farms = new Map()
  const types = new Map()
  const extraFarms = new Map() // farmId -> { ownerId, name }
  const members = new Map()
  const team = (id) => members.get(id) ?? members.set(id, new Map()).get(id)
  const farm = (uid) => farms.get(uid) ?? farms.set(uid, emptyFarm()).get(uid)
  const withType = (uid) => ({ ...structuredClone(farm(uid)), farmType: resolveFarmType(types.get(uid), farm(uid).batches.length) })
  return {
    read: async (uid) => withType(uid),
    setFarmType: async (uid, farmType) => void types.set(uid, farmType),
    listFarms: async (ownerId) => [
      { id: ownerId, name: null, farmType: resolveFarmType(types.get(ownerId), farm(ownerId).batches.length) },
      ...[...extraFarms].filter(([, f]) => f.ownerId === ownerId).map(([id, f]) => ({ id, name: f.name, farmType: types.get(id) })),
    ],
    ownsFarm: async (ownerId, farmId) => extraFarms.get(farmId)?.ownerId === ownerId,
    createFarm: async (ownerId, { name, farmType }) => {
      const id = randomUUID()
      extraFarms.set(id, { ownerId, name })
      types.set(id, farmType)
      return id
    },
    listMembers: async (farmId) => [...team(farmId)].map(([id, details]) => ({ id, ...details })),
    isMember: async (farmId, uid) => team(farmId).has(uid),
    addMember: async (farmId, uid, details) => void team(farmId).set(uid, details),
    removeMember: async (farmId, uid) => void team(farmId).delete(uid),
    change: async (uid, collection, id, plan) => {
      const result = plan(withType(uid))
      if (result.errors || result.notFound || result.forbidden) return result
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
