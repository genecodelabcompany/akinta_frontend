import axios, { type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios'
import { toast } from '@/composables/useToast'

export const API_BASE_URL = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim()
  || 'https://akinta-backend.onrender.com/api/v1'
).replace(/\/+$/, '')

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

// Lazy import to avoid circular dependency
let _clearAuthState: (() => void) | null = null
async function getClearAuthState() {
  if (!_clearAuthState) {
    const mod = await import('@/composables/useAuth')
    _clearAuthState = mod.clearAuthState
  }
  return _clearAuthState
}


const api = axios.create({
  baseURL: API_BASE_URL,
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

    // Skip 401 handling for auth endpoints (login, register, forgot-password)
    // These endpoints legitimately return 401 and the calling code handles the error.
    const authEndpoints = ['/auth/login', '/auth/register', '/auth/forgot-password']
    const isAuthEndpoint = authEndpoints.some(ep => original.url?.includes(ep))

    if (error.response?.status === 401 && !original._retry && !isAuthEndpoint) {
      const refreshToken = getRefreshToken()
      if (!refreshToken) {
        const clear = await getClearAuthState()
        clear()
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
        const { data } = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken })
        const { accessToken, refreshToken: newRefresh } = data.data
        setTokens(accessToken, newRefresh)
        processQueue(accessToken)
        if (original.headers) original.headers['Authorization'] = `Bearer ${accessToken}`
        return api(original)
      } catch {
        const clear = await getClearAuthState()
        clear()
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
