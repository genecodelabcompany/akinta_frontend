import { ref } from 'vue'
import api, { setTokens, clearTokens, getAccessToken } from '@/services/api'

export interface KintaSession {
  id: string
  email: string
  name: string
  role: string
  avatar: string
  expires: number
}

const ROLE_MAP: Record<string, string> = {
  CUSTOMER: 'buyer',
  SELLER: 'seller',
  LOGISTICS: 'rider',
  ADMIN: 'admin',
  SUPER_ADMIN: 'admin',
}

const ROLE_MAP_REVERSE: Record<string, string> = {
  buyer: 'CUSTOMER',
  seller: 'SELLER',
  rider: 'LOGISTICS',
  admin: 'ADMIN',
}

const SESSION_KEY = 'kinta_session'

function loadSession(): KintaSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as KintaSession
    if (s.expires < Date.now()) {
      clearAuthState()
      return null
    }
    // Also check if there's no access token — session is stale
    if (!getAccessToken()) {
      clearAuthState()
      return null
    }
    return s
  } catch { return null }
}

export function clearAuthState() {
  localStorage.removeItem(SESSION_KEY)
  localStorage.removeItem('kinta_role')
  clearTokens()
  session.value = null
  isAuthenticated.value = false
}

const session = ref<KintaSession | null>(loadSession())
const isAuthenticated = ref(!!session.value)

function buildSession(user: any, remember: boolean): KintaSession {
  const role = ROLE_MAP[user.activeRole] ?? 'buyer'
  const expires = remember
    ? Date.now() + 30 * 24 * 60 * 60 * 1000
    : Date.now() + 24 * 60 * 60 * 1000

  return {
    id: user.id,
    email: user.email,
    name: `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() || user.email,
    role,
    avatar: user.avatar ?? `https://i.pravatar.cc/80?u=${encodeURIComponent(user.email)}`,
    expires,
  }
}

export function useAuth() {
  async function login(email: string, password: string, remember = false): Promise<KintaSession> {
    const { data: res } = await api.post('/auth/login', { email, password, remember })
    const { user, accessToken, refreshToken } = res.data

    setTokens(accessToken, refreshToken)

    const s = buildSession(user, remember)
    localStorage.setItem(SESSION_KEY, JSON.stringify(s))
    localStorage.setItem('kinta_role', s.role)
    session.value = s
    isAuthenticated.value = true
    return s
  }

  async function register(payload: {
    firstName: string
    lastName: string
    email: string
    phone?: string
    password: string
    role?: string
    referralCode?: string
  }): Promise<{ message: string; userId: string }> {
    const backendRole = ROLE_MAP_REVERSE[payload.role ?? 'buyer'] ?? 'CUSTOMER'
    const { data: res } = await api.post('/auth/register', { ...payload, role: backendRole })
    return res.data
  }

  async function logout() {
    try {
      await api.post('/auth/logout')
    } catch { /* ignore – server may already have invalidated the session */ }

    localStorage.removeItem(SESSION_KEY)
    localStorage.removeItem('kinta_role')
    clearTokens()
    session.value = null
    isAuthenticated.value = false
  }

  async function forgotPassword(email: string): Promise<void> {
    await api.post('/auth/forgot-password', { email })
  }

  async function getMe() {
    const { data: res } = await api.get('/auth/me')
    return res.data
  }

  return { isAuthenticated, session, login, register, logout, forgotPassword, getMe }
}
