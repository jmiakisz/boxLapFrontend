import axios from 'axios'
import { useAuthStore } from '../store/authStore'
import { usePrefs } from '../store/prefsStore'

const client = axios.create({ baseURL: '/api' })

client.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  config.headers['Accept-Language'] = usePrefs.getState().lang // język błędów i maili
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

client.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) useAuthStore.getState().logout()
    return Promise.reject(err)
  }
)

export default client
