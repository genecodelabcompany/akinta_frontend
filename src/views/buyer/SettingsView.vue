<script setup lang="ts">
import { ref, reactive, inject, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'
import { CurrencyKey } from '@/composables/useCurrency'
import { CURRENCIES } from '@/data'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import { uploadsService } from '@/services/uploads'
import type { CurrencyCode } from '@/types'
import AppIcon from '@/components/AppIcon.vue'

const router = useRouter()
const { session, getMe, updateProfile, changePassword, logout } = useAuth()
const currency = inject(CurrencyKey)!

const profile = reactive({ firstName: '', lastName: '', phone: '', avatar: '', email: '' })
const savingProfile = ref(false)
const loaded = ref(false)

const pw = reactive({ currentPassword: '', newPassword: '', confirm: '' })
const savingPw = ref(false)

const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
function pickPhoto() { fileInput.value?.click() }

async function onPhoto(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (!file.type.startsWith('image/')) return toast.error('Please choose an image file')
  if (file.size > 8 * 1024 * 1024) return toast.error('Image must be under 8 MB')
  uploading.value = true
  try {
    const res = await uploadsService.avatar(file)      // compress → upload
    profile.avatar = res.url
    await updateProfile({ avatar: res.url })           // persist immediately
    toast.success('Profile photo updated')
  } catch (err: any) { toast.error(apiErrorMessage(err)) }
  finally { uploading.value = false; if (fileInput.value) fileInput.value.value = '' }
}

onMounted(async () => {
  try {
    const me = await getMe()
    profile.firstName = me.firstName ?? ''
    profile.lastName = me.lastName ?? ''
    profile.phone = me.phone ?? ''
    profile.avatar = me.avatar ?? ''
    profile.email = me.email ?? ''
  } catch { /* fall back to session below */ }
  if (!profile.email && session.value) {
    profile.email = session.value.email
    const parts = (session.value.name || '').split(' ')
    profile.firstName ||= parts[0] || ''
    profile.lastName ||= parts.slice(1).join(' ') || ''
  }
  loaded.value = true
})

async function saveProfile() {
  if (!profile.firstName.trim() || !profile.lastName.trim()) return toast.error('First and last name are required')
  savingProfile.value = true
  try {
    await updateProfile({
      firstName: profile.firstName.trim(),
      lastName: profile.lastName.trim(),
      phone: profile.phone.trim() || undefined,
      avatar: profile.avatar.trim() || undefined,
    })
    toast.success('Profile updated')
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { savingProfile.value = false }
}

async function savePassword() {
  if (!pw.currentPassword || !pw.newPassword) return toast.error('Enter your current and new password')
  if (pw.newPassword.length < 8) return toast.error('New password must be at least 8 characters')
  if (pw.newPassword !== pw.confirm) return toast.error('New passwords do not match')
  savingPw.value = true
  try {
    await changePassword(pw.currentPassword, pw.newPassword)
    toast.success('Password changed — please log in again')
    await logout()
    router.push('/login')
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { savingPw.value = false }
}
</script>

<template>
  <div class="view-anim">
    <div style="margin-bottom:20px">
      <h2 style="margin:0;font-size:22px;font-weight:800">Settings</h2>
      <p class="muted" style="margin:2px 0 0;font-size:13px">Manage your profile, security and preferences</p>
    </div>

    <div class="grid" style="grid-template-columns:1fr;gap:16px;max-width:680px">
      <!-- Profile -->
      <div class="card card-pad">
        <h3 style="margin:0 0 16px;font-size:16px;font-weight:800">Profile</h3>
        <div class="center" style="gap:16px;margin-bottom:18px">
          <div style="position:relative;flex:0 0 72px">
            <img :src="profile.avatar || `https://i.pravatar.cc/120?u=${encodeURIComponent(profile.email)}`" alt="" style="width:72px;height:72px;border-radius:50%;object-fit:cover;border:1px solid var(--border)" />
            <button type="button" class="av-cam" title="Change photo" @click="pickPhoto"><AppIcon name="edit" :size="13" /></button>
          </div>
          <div>
            <button type="button" class="btn btn-ghost btn-sm" :disabled="uploading" @click="pickPhoto">
              <AppIcon name="upload" :size="15" /> {{ uploading ? 'Uploading…' : 'Upload photo' }}
            </button>
            <p class="muted" style="margin:8px 0 0;font-size:12px">JPG or PNG, square works best. Max 8 MB.</p>
          </div>
          <input ref="fileInput" type="file" accept="image/*" style="display:none" @change="onPhoto" />
        </div>
        <div style="display:flex;gap:12px">
          <div class="st-fg" style="flex:1"><label>First name</label><input v-model="profile.firstName" class="form-input" /></div>
          <div class="st-fg" style="flex:1"><label>Last name</label><input v-model="profile.lastName" class="form-input" /></div>
        </div>
        <div class="st-fg"><label>Email</label><input :value="profile.email" class="form-input" disabled style="opacity:.65;cursor:not-allowed" /></div>
        <div class="st-fg"><label>Phone</label><input v-model="profile.phone" class="form-input" placeholder="+233…" /></div>
        <div style="display:flex;justify-content:flex-end">
          <button class="btn btn-primary" :disabled="savingProfile || !loaded" @click="saveProfile">{{ savingProfile ? 'Saving…' : 'Save changes' }}</button>
        </div>
      </div>

      <!-- Preferences -->
      <div class="card card-pad">
        <h3 style="margin:0 0 6px;font-size:16px;font-weight:800">Preferences</h3>
        <p class="muted" style="margin:0 0 14px;font-size:13px">Preferred display currency</p>
        <div class="cur-row">
          <button
            v-for="(c, code) in CURRENCIES" :key="code"
            :class="['cur-opt', currency.code.value === code ? 'on' : '']"
            @click="currency.setCurrency(code as CurrencyCode)"
          >
            <span style="font-weight:800">{{ c.label }}</span>
            <span class="muted" style="font-size:12px">{{ c.name || code }}</span>
          </button>
        </div>
      </div>

      <!-- Security -->
      <div class="card card-pad">
        <h3 style="margin:0 0 16px;font-size:16px;font-weight:800">Change password</h3>
        <div class="st-fg"><label>Current password</label><input v-model="pw.currentPassword" type="password" class="form-input" /></div>
        <div style="display:flex;gap:12px">
          <div class="st-fg" style="flex:1"><label>New password</label><input v-model="pw.newPassword" type="password" class="form-input" /></div>
          <div class="st-fg" style="flex:1"><label>Confirm new</label><input v-model="pw.confirm" type="password" class="form-input" /></div>
        </div>
        <p class="muted" style="margin:0 0 12px;font-size:12px">Use at least 8 characters with upper, lower and a number. You’ll be logged out after changing it.</p>
        <div style="display:flex;justify-content:flex-end">
          <button class="btn btn-primary" :disabled="savingPw" @click="savePassword"><AppIcon name="shield" :size="16" /> {{ savingPw ? 'Updating…' : 'Update password' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.av-cam { position: absolute; right: -2px; bottom: -2px; width: 26px; height: 26px; border-radius: 50%; background: var(--accent); color: #fff; border: 2px solid #fff; display: grid; place-items: center; cursor: pointer; }
.st-fg { margin-bottom: 14px; display: flex; flex-direction: column; gap: 6px; }
.st-fg label { font-size: 13px; font-weight: 600; color: var(--ink-2, #475569); }
.form-input { width: 100%; padding: 11px 13px; border: 1px solid var(--border); border-radius: 10px; font-family: inherit; font-size: 14px; color: var(--ink); outline: none; box-sizing: border-box; }
.cur-row { display: flex; gap: 10px; flex-wrap: wrap; }
.cur-opt { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: 10px 16px; border: 1px solid var(--border); border-radius: 12px; background: var(--surface); cursor: pointer; min-width: 96px; }
.cur-opt.on { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 8%, transparent); }
</style>
