<script setup lang="ts">
import { ref, reactive } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { useAuth } from '@/composables/useAuth'

const { forgotPassword } = useAuth()

const form = reactive({ email: '' })
const error = ref('')
const loading = ref(false)
const sent = ref(false)

async function handleSubmit() {
  error.value = ''
  if (!form.email) { error.value = 'Email is required'; return }
  if (!/\S+@\S+\.\S+/.test(form.email)) { error.value = 'Enter a valid email'; return }
  loading.value = true
  try {
    await forgotPassword(form.email)
    sent.value = true
  } catch (err: any) {
    error.value =
      err.response?.data?.error?.message ||
      err.response?.data?.message ||
      err.response?.data?.error ||
      'Something went wrong. Please try again.'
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
          <svg viewBox="0 0 40 40" fill="none" style="width:48px;height:48px">
            <rect width="40" height="40" rx="11" fill="rgba(255,255,255,.15)" />
            <path d="M14 10v20" stroke="#fff" stroke-width="3.4" stroke-linecap="round" />
            <path d="M27 10 15 20l12 10" stroke="rgba(255,255,255,.9)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span style="font-family:var(--font-head);font-weight:800;font-size:30px;color:#fff;letter-spacing:.04em">KINTA</span>
        </div>
        <h1>No worries, it happens.</h1>
        <p>We'll send a reset link to your registered email address within seconds.</p>
        <div style="margin-top:40px;padding:20px;background:rgba(255,255,255,.1);border-radius:16px">
          <div style="color:rgba(255,255,255,.7);font-size:13.5px;line-height:1.7">
            ✓ Check your spam folder if you don't see it<br />
            ✓ Link expires after 1 hour<br />
            ✓ Contact support if you still need help
          </div>
        </div>
      </div>
    </div>

    <div class="auth-form-col">
      <div class="auth-form-box">
        <RouterLink to="/login" style="display:inline-flex;align-items:center;gap:6px;color:var(--muted);font-size:14px;font-weight:600;margin-bottom:28px">
          <AppIcon name="arrowDown" :size="16" style="transform:rotate(90deg)" /> Back to login
        </RouterLink>

        <template v-if="!sent">
          <h2>Reset your password</h2>
          <p class="sub">Enter the email linked to your KINTA account</p>

          <form @submit.prevent="handleSubmit">
            <div class="form-group">
              <label>Email address</label>
              <input
                v-model="form.email"
                type="email"
                :class="['form-input', error ? 'error' : '']"
                placeholder="you@example.com"
                autocomplete="email"
              />
              <span v-if="error" class="form-error">{{ error }}</span>
            </div>

            <button
              type="submit"
              class="btn btn-primary"
              style="width:100%;justify-content:center;padding:14px"
              :disabled="loading"
            >
              {{ loading ? 'Sending…' : 'Send reset link' }}
            </button>
          </form>
        </template>

        <template v-else>
          <div style="text-align:center;padding:20px 0">
            <div class="success-pop" style="margin:0 auto 24px">
              <AppIcon name="check" :size="34" />
            </div>
            <h2 style="margin-bottom:10px">Check your inbox</h2>
            <p class="muted" style="font-size:14.5px;line-height:1.6;margin-bottom:28px">
              We sent a reset link to <strong style="color:var(--ink)">{{ form.email }}</strong>.<br />
              It will expire in 1 hour.
            </p>
            <button
              class="btn btn-ghost"
              style="width:100%;justify-content:center"
              @click="sent = false; form.email = ''"
            >
              Try a different email
            </button>
          </div>
        </template>

        <p style="text-align:center;margin-top:28px;font-size:14.5px;color:var(--muted)">
          Remember your password?
          <RouterLink to="/login" style="color:var(--accent);font-weight:700">Sign in</RouterLink>
        </p>
      </div>
    </div>
  </div>
</template>
