import axios, { type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios'
import { toast } from '@/composables/useToast'

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string) || 'http://localhost:3000/api/v1'

export const ACCESS_TOKEN_KEY = 'kinta_access_token'
export const REFRESH_TOKEN_KEY = 'kinta_refresh_token'

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

export function setTokens(accessToken: string, refreshToken: string): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
}

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let isRefreshing = false
let refreshQueue: Array<(token: string) => void> = []

function processQueue(token: string) {
  refreshQueue.forEach(fn => fn(token))
  refreshQueue = []
}

api.interceptors.response.use(
  res => res,
  async (error) => {
    const original = error.config as AxiosRequestConfig & { _retry?: boolean }

    if (error.response?.status === 401 && !original._retry) {
      const refreshToken = getRefreshToken()
      if (!refreshToken) {
        clearTokens()
        localStorage.removeItem('kinta_session')
        window.location.href = '/login'
        return Promise.reject(error)
      }

      if (isRefreshing) {
        return new Promise(resolve => {
          refreshQueue.push((token: string) => {
            if (original.headers) original.headers['Authorization'] = `Bearer ${token}`
            resolve(api(original))
          })
        })
      }

      original._retry = true
      isRefreshing = true

      try {
        const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken })
        const { accessToken, refreshToken: newRefresh } = data.data
        setTokens(accessToken, newRefresh)
        processQueue(accessToken)
        if (original.headers) original.headers['Authorization'] = `Bearer ${accessToken}`
        return api(original)
      } catch {
        clearTokens()
        localStorage.removeItem('kinta_session')
        window.location.href = '/login'
        return Promise.reject(error)
      } finally {
        isRefreshing = false
      }
    }

    // Surface infrastructure-level failures globally (domain 4xx errors are left
    // for callers / useAsyncData to handle). Tag so we never double-toast.
    if (!error.response) {
      toast.error('Network error — please check your connection')
      ;(error as any).__toasted = true
    } else if (error.response.status >= 500) {
      toast.error('Server error — please try again shortly')
      ;(error as any).__toasted = true
    } else if (error.response.status === 403) {
      toast.error('You don’t have permission to do that')
      ;(error as any).__toasted = true
    }

    return Promise.reject(error)
  },
)

export default api
