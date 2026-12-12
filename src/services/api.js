import axios from 'axios'
import { auth } from './firebase'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  timeout: 15000,
})

// Firebase refreshes the ID token by itself when it is about to expire.
api.interceptors.request.use(async (config) => {
  const token = await auth?.currentUser?.getIdToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default api
