import { ref } from 'vue'
import api, { setTokens, clearTokens, getAccessToken } from '@/services/api'

export interface KintaSession {
  id: string
  email: string
  name: string
  role: string
  avatar: string
  permissions: string[]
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
    permissions: Array.isArray(user.permissions) ? user.permissions : [],
    expires,
  }
}

/** Does the current admin session have a given section permission? `*` = all. */
export function hasPermission(scope: string): boolean {
  const perms = session.value?.permissions || []
  return perms.includes('*') || perms.includes(scope)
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

  /**
   * Validate the stored session against the server on app boot. Keeps the local
   * session in sync with the server's active role and clears it if the token is
   * no longer valid. Safe to call when not logged in (no-op).
   */
  async function init(): Promise<void> {
    if (!session.value || !localStorage.getItem('kinta_access_token')) return
    try {
      const me = await getMe()
      if (me) {
        const role = ROLE_MAP[me.activeRole] ?? session.value.role
        const updated: KintaSession = {
          ...session.value,
          id: me.id ?? session.value.id,
          email: me.email ?? session.value.email,
          name: `${me.firstName ?? ''} ${me.lastName ?? ''}`.trim() || session.value.name,
          role,
          permissions: Array.isArray(me.permissions) ? me.permissions : (session.value.permissions || []),
        }
        localStorage.setItem(SESSION_KEY, JSON.stringify(updated))
        localStorage.setItem('kinta_role', role)
        session.value = updated
        isAuthenticated.value = true
      }
    } catch {
      // Token invalid and refresh failed → drop the stale session locally.
      localStorage.removeItem(SESSION_KEY)
      localStorage.removeItem('kinta_role')
      clearTokens()
      session.value = null
      isAuthenticated.value = false
    }
  }

  function hasRole(role: string): boolean {
    return session.value?.role === role
  }

  /** Update name / phone / avatar and sync the local session. */
  async function updateProfile(payload: { firstName?: string; lastName?: string; phone?: string; avatar?: string }) {
    const { data: res } = await api.patch('/auth/profile', payload)
    const u = res.data
    if (session.value) {
      const updated: KintaSession = {
        ...session.value,
        name: `${u.firstName ?? ''} ${u.lastName ?? ''}`.trim() || session.value.name,
        avatar: u.avatar ?? session.value.avatar,
      }
      localStorage.setItem(SESSION_KEY, JSON.stringify(updated))
      session.value = updated
    }
    return u
  }

  /** Change password. The server invalidates sessions, so the caller should re-login. */
  async function changePassword(currentPassword: string, newPassword: string) {
    const { data: res } = await api.post('/auth/change-password', { currentPassword, newPassword })
    return res.data
  }

  return { isAuthenticated, session, login, register, logout, forgotPassword, getMe, init, hasRole, updateProfile, changePassword }
}
