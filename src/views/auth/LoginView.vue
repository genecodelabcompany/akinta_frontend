<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'
import AppIcon from '@/components/AppIcon.vue'
import KintaLogo from '@/components/KintaLogo.vue'

const router = useRouter()
const { login } = useAuth()

const form = reactive({ email: '', password: '', remember: false })
const errors = reactive({ email: '', password: '' })
const serverError = ref('')
const loading = ref(false)
const showPassword = ref(false)

function validate() {
  let ok = true
  errors.email = errors.password = ''
  if (!form.email) { errors.email = 'Email is required'; ok = false }
  else if (!/\S+@\S+\.\S+/.test(form.email)) { errors.email = 'Enter a valid email'; ok = false }
  if (!form.password) { errors.password = 'Password is required'; ok = false }
  else if (form.password.length < 6) { errors.password = 'Password must be at least 6 characters'; ok = false }
  return ok
}

const dashboardByRole: Record<string, string> = {
  buyer: '/buyer/home',
  seller: '/seller/dashboard',
  rider: '/logistics/dashboard',
  admin: '/admin/dashboard',
}

async function handleLogin() {
  if (!validate()) return
  loading.value = true
  serverError.value = ''
  try {
    const session = await login(form.email, form.password, form.remember)
    router.push(dashboardByRole[session.role] ?? '/buyer/home')
  } catch (err: any) {
    serverError.value =
      err.response?.data?.error?.message ||
      err.response?.data?.message ||
      err.response?.data?.error ||
      'Invalid email or password. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <div class="auth-brand">
      <div style="position:relative;z-index:1">
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:48px">
          <KintaLogo :size="52" variant="white" :show-tagline="true" />

        </div>
        <h1>Africa's Commerce OS</h1>
        <p>Sell, pay, deliver, and grow — all in one platform built for African businesses.</p>
        <div style="margin-top:40px;display:flex;flex-direction:column;gap:14px">
          <div v-for="f in ['Escrow-protected payments','Built-in WhatsApp store','Pan-African delivery network']" :key="f"
               style="display:flex;align-items:center;gap:12px;color:rgba(255,255,255,.9);font-size:15px;font-weight:500">
            <div style="width:26px;height:26px;border-radius:50%;background:rgba(255,255,255,.2);display:grid;placeItems:center;flex:0 0 26px">
              <AppIcon name="check" :size="14" style="color:#fff" />
            </div>
            {{ f }}
          </div>
        </div>
      </div>
    </div>

    <div class="auth-form-col">
      <div class="auth-form-box">
        <h2>Sign in to your store</h2>
        <p class="sub">Enter your credentials to access your dashboard</p>

        <form @submit.prevent="handleLogin">
          <div class="form-group">
            <label>Email address</label>
            <input
              v-model="form.email"
              type="email"
              :class="['form-input', errors.email ? 'error' : '']"
              placeholder="you@example.com"
              autocomplete="email"
            />
            <span v-if="errors.email" class="form-error">{{ errors.email }}</span>
          </div>

          <div class="form-group">
            <label>Password</label>
            <div style="position:relative">
              <input
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                :class="['form-input', errors.password ? 'error' : '']"
                placeholder="••••••••"
                autocomplete="current-password"
                style="padding-right:44px"
              />
              <button
                type="button"
                style="position:absolute;right:12px;top:50%;transform:translateY(-50%);border:none;background:none;cursor:pointer;color:var(--muted);padding:4px"
                @click="showPassword = !showPassword"
              >
                <AppIcon :name="showPassword ? 'eye' : 'eye'" :size="18" />
              </button>
            </div>
            <span v-if="errors.password" class="form-error">{{ errors.password }}</span>
          </div>

          <div class="between" style="margin-bottom:24px">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:14px;color:var(--ink-2)">
              <input v-model="form.remember" type="checkbox" style="width:16px;height:16px;accent-color:var(--accent)" />
              Remember me
            </label>
            <RouterLink to="/forgot-password" style="color:var(--accent);font-weight:600;font-size:14px">Forgot password?</RouterLink>
          </div>

          <div v-if="serverError" style="background:#fef2f2;border:1px solid #fecaca;border-radius:var(--r-sm);padding:10px 14px;font-size:13.5px;color:#dc2626;margin-bottom:16px">
            {{ serverError }}
          </div>

          <button type="submit" class="btn btn-primary" style="width:100%;justify-content:center;padding:14px" :disabled="loading">
            <template v-if="loading">
              <svg style="animation:spin 1s linear infinite;width:18px;height:18px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
              </svg>
              Signing in…
            </template>
            <template v-else>Sign in →</template>
          </button>
        </form>

        <p style="text-align:center;margin-top:24px;font-size:14.5px;color:var(--muted)">
          Don't have an account?
          <RouterLink to="/signup" style="color:var(--accent);font-weight:700">Create one free</RouterLink>
        </p>

        <div style="margin-top:28px;padding-top:20px;border-top:1px solid var(--border);text-align:center">
          <div style="display:flex;gap:16px;justify-content:center;font-size:12.5px">
            <RouterLink to="/terms"   style="color:var(--muted);text-decoration:none">Terms of Service</RouterLink>
            <RouterLink to="/privacy" style="color:var(--muted);text-decoration:none">Privacy Policy</RouterLink>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes spin { to { transform: rotate(360deg); } }
</style>
