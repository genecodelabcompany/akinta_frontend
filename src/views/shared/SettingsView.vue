<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useAuth } from '@/composables/useAuth'
import api from '@/services/api'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'

const { session, getMe } = useAuth()

// ─── Avatar upload ────────────────────────────────────────────────────────────
const avatarInput = ref<HTMLInputElement | null>(null)
const avatarSaving = ref(false)
const avatarPreview = ref(session.value?.avatar ?? '')

function triggerAvatarUpload() { avatarInput.value?.click() }

function handleAvatarFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = async (ev) => {
    const dataUrl = ev.target?.result as string
    avatarPreview.value = dataUrl
    avatarSaving.value = true
    try {
      // Try to upload to backend; fall back to storing locally
      await api.patch('/auth/profile', { avatar: dataUrl })
    } catch { /* backend may not accept base64 avatars — still update locally */ }
    if (session.value) {
      session.value.avatar = dataUrl
      localStorage.setItem('kinta_session', JSON.stringify(session.value))
    }
    avatarSaving.value = false
  }
  reader.readAsDataURL(file)
}

// ─── Profile form ─────────────────────────────────────────────────────────────
const profileSaving = ref(false)
const profileDone   = ref(false)
const profileError  = ref('')

const profile = reactive({
  firstName: '',
  lastName:  '',
  phone:     '',
})

onMounted(async () => {
  try {
    const me = await getMe()
    profile.firstName = me.firstName ?? session.value?.name?.split(' ')[0] ?? ''
    profile.lastName  = me.lastName  ?? session.value?.name?.split(' ')[1] ?? ''
    profile.phone     = me.phone     ?? ''
  } catch {
    // fallback to session data
    const parts = session.value?.name?.split(' ') ?? []
    profile.firstName = parts[0] ?? ''
    profile.lastName  = parts.slice(1).join(' ') ?? ''
  }
})

async function saveProfile() {
  profileSaving.value = true
  profileDone.value   = false
  profileError.value  = ''
  try {
    await api.patch('/auth/profile', {
      firstName: profile.firstName,
      lastName:  profile.lastName,
      phone:     profile.phone || undefined,
    })
    // Update local session name
    if (session.value) {
      session.value.name = `${profile.firstName} ${profile.lastName}`.trim()
      localStorage.setItem('kinta_session', JSON.stringify(session.value))
    }
    profileDone.value = true
    setTimeout(() => { profileDone.value = false }, 3000)
  } catch (e: any) {
    profileError.value = e?.response?.data?.message ?? 'Failed to update profile.'
  } finally {
    profileSaving.value = false
  }
}

// ─── Password form ────────────────────────────────────────────────────────────
const pwSaving  = ref(false)
const pwDone    = ref(false)
const pwError   = ref('')

const pw = reactive({ current: '', next: '', confirm: '' })

async function changePassword() {
  if (!pw.current || !pw.next || !pw.confirm) {
    pwError.value = 'All password fields are required.'
    return
  }
  if (pw.next !== pw.confirm) {
    pwError.value = 'New passwords do not match.'
    return
  }
  if (pw.next.length < 8) {
    pwError.value = 'New password must be at least 8 characters.'
    return
  }
  pwSaving.value = true
  pwDone.value   = false
  pwError.value  = ''
  try {
    await api.post('/auth/change-password', { currentPassword: pw.current, newPassword: pw.next })
    pw.current = ''; pw.next = ''; pw.confirm = ''
    pwDone.value = true
    setTimeout(() => { pwDone.value = false }, 3000)
  } catch (e: any) {
    pwError.value = e?.response?.data?.message ?? 'Failed to change password.'
  } finally {
    pwSaving.value = false
  }
}
</script>

<template>
  <div class="view-anim">
    <div class="st-page">

      <!-- ── Profile section ──────────────────────────────────────────────── -->
      <div class="card card-pad st-section">
        <div class="st-section-head">
          <AppTile icon="users" tint="green" :size="40" :radius="12" />
          <div>
            <h3 class="st-section-title">Profile information</h3>
            <p class="st-section-sub">Update your name, photo and phone number</p>
          </div>
        </div>

        <!-- Avatar -->
        <div class="st-avatar-row">
          <div class="st-avatar-wrap">
            <img :src="avatarPreview || session?.avatar || 'https://i.pravatar.cc/80?img=12'" class="st-avatar-img" alt="Avatar" />
            <button class="st-avatar-edit" @click="triggerAvatarUpload" :disabled="avatarSaving" title="Change photo">
              <AppIcon v-if="avatarSaving" name="sparkles" :size="13" />
              <AppIcon v-else name="edit" :size="13" />
            </button>
            <input ref="avatarInput" type="file" accept="image/*" style="display:none" @change="handleAvatarFile" />
          </div>
          <div>
            <div style="font-size:14px;font-weight:700;color:var(--ink)">{{ session?.name ?? 'Your name' }}</div>
            <div style="font-size:13px;color:var(--muted);margin-top:2px">{{ session?.email ?? '' }}</div>
            <button class="btn btn-ghost btn-sm" style="margin-top:8px;padding:5px 12px;font-size:12px" @click="triggerAvatarUpload">
              Change photo
            </button>
          </div>
        </div>

        <div class="st-form-grid">
          <div class="st-field">
            <label>First name</label>
            <input v-model="profile.firstName" placeholder="Kwame" />
          </div>
          <div class="st-field">
            <label>Last name</label>
            <input v-model="profile.lastName" placeholder="Mensah" />
          </div>
          <div class="st-field" style="grid-column:1/-1">
            <label>Email address</label>
            <input :value="session?.email ?? ''" disabled style="opacity:.6;cursor:not-allowed" />
          </div>
          <div class="st-field" style="grid-column:1/-1">
            <label>Phone number <span class="st-opt">(optional)</span></label>
            <input v-model="profile.phone" placeholder="+233 24 000 0000" type="tel" />
          </div>
        </div>

        <div v-if="profileError" class="st-alert st-alert-err">
          <AppIcon name="x" :size="13" /> {{ profileError }}
        </div>
        <div v-if="profileDone" class="st-alert st-alert-ok">
          <AppIcon name="check" :size="13" /> Profile updated successfully.
        </div>

        <div style="display:flex;justify-content:flex-end;margin-top:20px">
          <button class="btn btn-primary" :disabled="profileSaving" @click="saveProfile">
            <span v-if="profileSaving" class="st-spin" />
            <AppIcon v-else name="check" :size="15" />
            {{ profileSaving ? 'Saving…' : 'Save profile' }}
          </button>
        </div>
      </div>

      <!-- ── Password section ──────────────────────────────────────────────── -->
      <div class="card card-pad st-section">
        <div class="st-section-head">
          <AppTile icon="shield" tint="blue" :size="40" :radius="12" />
          <div>
            <h3 class="st-section-title">Change password</h3>
            <p class="st-section-sub">Keep your account secure with a strong password</p>
          </div>
        </div>

        <div class="st-form-grid">
          <div class="st-field" style="grid-column:1/-1">
            <label>Current password</label>
            <input v-model="pw.current" type="password" placeholder="••••••••" />
          </div>
          <div class="st-field">
            <label>New password</label>
            <input v-model="pw.next" type="password" placeholder="Min. 8 characters" />
          </div>
          <div class="st-field">
            <label>Confirm new password</label>
            <input v-model="pw.confirm" type="password" placeholder="Repeat password" />
          </div>
        </div>

        <div v-if="pwError" class="st-alert st-alert-err">
          <AppIcon name="x" :size="13" /> {{ pwError }}
        </div>
        <div v-if="pwDone" class="st-alert st-alert-ok">
          <AppIcon name="check" :size="13" /> Password changed successfully.
        </div>

        <div style="display:flex;justify-content:flex-end;margin-top:20px">
          <button class="btn btn-primary" :disabled="pwSaving" @click="changePassword">
            <span v-if="pwSaving" class="st-spin" />
            <AppIcon v-else name="shield" :size="15" />
            {{ pwSaving ? 'Changing…' : 'Change password' }}
          </button>
        </div>
      </div>

      <!-- ── Danger zone ───────────────────────────────────────────────────── -->
      <div class="card card-pad st-section st-danger-section">
        <div class="st-section-head">
          <AppTile icon="trash" tint="rose" :size="40" :radius="12" />
          <div>
            <h3 class="st-section-title" style="color:var(--danger)">Danger zone</h3>
            <p class="st-section-sub">Permanent actions — proceed with care</p>
          </div>
        </div>
        <div class="between" style="padding-top:8px">
          <div>
            <div style="font-size:14px;font-weight:600;color:var(--ink)">Delete account</div>
            <div style="font-size:13px;color:var(--muted);margin-top:2px">This will permanently remove all your data and cannot be undone.</div>
          </div>
          <button class="btn btn-ghost btn-sm" style="color:var(--danger);border-color:#fecaca" disabled>
            Request deletion
          </button>
        </div>
      </div>

    </div>
  </div>
</template>

<style scoped>
.st-page { display: flex; flex-direction: column; gap: 20px; max-width: 720px; }

.st-avatar-row { display: flex; align-items: center; gap: 18px; margin-bottom: 22px; }
.st-avatar-wrap { position: relative; flex: 0 0 72px; }
.st-avatar-img { width: 72px; height: 72px; border-radius: 50%; object-fit: cover; border: 3px solid var(--border); display: block; }
.st-avatar-edit {
  position: absolute; bottom: 0; right: 0;
  width: 26px; height: 26px; border-radius: 50%; border: 2px solid var(--bg);
  background: var(--accent); color: #fff; cursor: pointer;
  display: grid; place-items: center;
}
.st-avatar-edit:hover { background: var(--accent-dark, #15803d); }
.st-avatar-edit:disabled { opacity: .6; cursor: wait; }

.st-section-head { display: flex; align-items: center; gap: 14px; margin-bottom: 24px; }
.st-section-title { font-size: 16px; font-weight: 700; color: var(--ink); margin: 0 0 3px; }
.st-section-sub { font-size: 13px; color: var(--muted); margin: 0; }

.st-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }

.st-field { display: flex; flex-direction: column; gap: 6px; }
.st-field label { font-size: 13px; font-weight: 600; color: var(--ink-2); }

.st-field input {
  height: 42px; border: 1.5px solid var(--border); border-radius: 10px;
  padding: 0 14px; font-size: 14px; color: var(--ink); background: var(--bg);
  font-family: inherit; outline: none;
  transition: border-color var(--t-fast), box-shadow var(--t-fast);
}
.st-field input:focus { border-color: var(--accent); box-shadow: var(--shadow-focus); }
.st-field input::placeholder { color: var(--muted-2); }

.st-opt { color: var(--muted-2); font-weight: 400; font-size: 12px; }

.st-alert {
  display: flex; align-items: center; gap: 7px;
  font-size: 13px; padding: 10px 14px; border-radius: 10px; margin-top: 14px;
}
.st-alert-err { background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; }
.st-alert-ok  { background: #f0fdf4; border: 1px solid #bbf7d0; color: #15803d; }

.st-danger-section { border-color: #fecaca !important; }

.st-spin {
  width: 14px; height: 14px; border-radius: 50%;
  border: 2px solid rgba(255,255,255,.35); border-top-color: #fff;
  animation: spin .6s linear infinite; flex: 0 0 14px;
}
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 640px) {
  .st-form-grid { grid-template-columns: 1fr; }
  .st-field { grid-column: 1 / -1 !important; }
}
</style>
