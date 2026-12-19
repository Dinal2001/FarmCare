import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api from '../services/api'
import { useAuth } from './AuthContext'

const FarmsContext = createContext(null)
const keyFor = (uid) => `farmcare.farm.${uid}`

function remembered(uid) {
  try {
    return localStorage.getItem(keyFor(uid))
  } catch {
    return null
  }
}

/**
 * The farms an owner can switch between. Demo mode and workers have just one,
 * so nothing is loaded for them. Mount with key={user.uid}.
 */
export function FarmsProvider({ children }) {
  const { user, isDemo } = useAuth()
  const multi = !isDemo && user.role === 'owner'
  const [farms, setFarms] = useState(multi ? null : [])
  const [selected, setSelected] = useState(() => remembered(user.uid) ?? user.uid)
  const [failed, setFailed] = useState(false)

  const refresh = useCallback(async () => {
    if (!multi) return
    try {
      const { data } = await api.get('/farms', { skipFarm: true })
      setFarms(data)
      setFailed(false)
      // A remembered farm that no longer exists falls back to the main one.
      setSelected((id) => (data.some((farm) => farm.id === id) ? id : user.uid))
    } catch {
      setFailed(true)
    }
  }, [multi, user.uid])

  useEffect(() => {
    refresh()
  }, [refresh])

  const select = useCallback(
    (id) => {
      setSelected(id)
      try {
        localStorage.setItem(keyFor(user.uid), id)
      } catch {
        // Private windows may refuse storage; the choice still applies for now.
      }
    },
    [user.uid],
  )

  // The remembered farm was removed or is no longer ours: go back to the main one.
  const backToMain = useCallback(() => {
    select(user.uid)
    refresh()
  }, [select, refresh, user.uid])

  const addFarm = useCallback(
    async (name, farmType) => {
      const { data } = await api.post('/farms', { name, farmType }, { skipFarm: true })
      await refresh()
      select(data.id)
    },
    [refresh, select],
  )

  const value = useMemo(
    () => ({ multi, farms: farms ?? [], ready: farms !== null, failed, selected: multi ? selected : user.uid, select, addFarm, refresh, backToMain }),
    [multi, farms, failed, selected, user.uid, select, addFarm, refresh, backToMain],
  )
  return <FarmsContext.Provider value={value}>{children}</FarmsContext.Provider>
}

export const useFarms = () => useContext(FarmsContext)
