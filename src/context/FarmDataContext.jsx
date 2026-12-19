import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { planChange } from '../../shared/changes'
import { createSampleData } from '../data/mockData'
import api from '../services/api'
import { useAuth } from './AuthContext'
import { useFarms } from './FarmsContext'
import { applyFarmTerms } from '../utils/farmTerms'
import { todayISO } from '../utils/format'

const FarmDataContext = createContext(null)
const EMPTY = { farmType: null, batches: [], dailyRecords: [], feedPurchases: [], expenses: [], sales: [], healthRecords: [] }
const newId = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`

/** Demo mode applies the same rules as the server, to data held in memory. */
function planLocally(data, collection, change) {
  const result = planChange(data, collection, change, todayISO())
  if (result.errors) throw Object.assign(new Error('Invalid'), { response: { data: { errors: result.errors } } })
  return result.item && { ...result.item, id: change.id ?? newId() }
}

const withItem = (data, collection, id, item) => ({
  ...data,
  [collection]: item
    ? id === null
      ? [...data[collection], item]
      : data[collection].map((r) => (r.id === id ? item : r))
    : data[collection].filter((r) => r.id !== id),
})

/**
 * Demo mode: sample data held in memory, lost on refresh.
 * Otherwise: loaded from and saved to Firestore through the Express API.
 * Mount with key={user.uid} so one user's data is never shown to another.
 */
export function FarmDataProvider({ isDemo, children }) {
  const [data, setData] = useState(() => (isDemo ? createSampleData() : EMPTY))
  const [status, setStatus] = useState(isDemo ? 'ready' : 'loading')
  const { user } = useAuth()
  const { multi, selected, backToMain } = useFarms()

  const load = useCallback(async () => {
    setStatus('loading')
    try {
      const response = await api.get('/farm')
      setData({ ...EMPTY, ...response.data })
      setStatus('ready')
    } catch (error) {
      // A farm that was removed (or is not ours) must not lock the owner out.
      if (multi && error.response?.status === 403 && selected !== user.uid) backToMain()
      else setStatus('error')
    }
  }, [multi, selected, user.uid, backToMain])

  useEffect(() => {
    if (!isDemo) load()
  }, [isDemo, load])

  useEffect(() => applyFarmTerms(data.farmType), [data.farmType])

  const reset = useCallback(() => setData(createSampleData()), [])

  // Each of these rejects if the change is not allowed or cannot be saved.
  const actions = useMemo(
    () => ({
      addItem: async (collection, values) => {
        const item = isDemo ? planLocally(data, collection, { values }) : (await api.post(`/${collection}`, values)).data
        setData((prev) => withItem(prev, collection, null, item))
      },
      updateItem: async (collection, id, values) => {
        const item = isDemo ? planLocally(data, collection, { id, values }) : (await api.put(`/${collection}/${id}`, values)).data
        setData((prev) => withItem(prev, collection, id, item))
      },
      chooseFarmType: async (farmType) => {
        if (!isDemo) await api.put('/farm/type', { farmType })
        setData((prev) => ({ ...prev, farmType }))
      },
      removeItem: async (collection, id) => {
        if (isDemo) planLocally(data, collection, { id, remove: true })
        else await api.delete(`/${collection}/${id}`)
        setData((prev) => withItem(prev, collection, id, null))
      },
    }),
    [data, isDemo],
  )

  const value = useMemo(
    () => ({ data, status, reload: load, reset, isSampleData: isDemo, ...actions }),
    [data, status, load, reset, isDemo, actions],
  )

  return <FarmDataContext.Provider value={value}>{children}</FarmDataContext.Provider>
}

export const useFarmData = () => useContext(FarmDataContext)
