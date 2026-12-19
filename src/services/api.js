import axios from 'axios'
import { auth } from './firebase'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  timeout: 15000,
})

// Owners with more than one farm say which one a request is for.
let activeFarm = null
export const setActiveFarm = (id) => {
  activeFarm = id
}

// Firebase refreshes the ID token by itself when it is about to expire.
api.interceptors.request.use(async (config) => {
  const token = await auth?.currentUser?.getIdToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  // The list of farms is never tied to one farm, so it cannot fail on a removed one.
  if (activeFarm && !config.skipFarm) config.headers['X-Farm-Id'] = activeFarm
  return config
})

export default api
