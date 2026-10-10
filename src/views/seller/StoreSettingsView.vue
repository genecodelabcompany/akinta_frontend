<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { storesService } from '@/services/stores'
import { uploadsService } from '@/services/uploads'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import PageHead from '@/components/PageHead.vue'
import AppIcon from '@/components/AppIcon.vue'
import AppBadge from '@/components/AppBadge.vue'

const loading = ref(false)
const store = ref<any>(null)
const saving = ref(false)
const uploadingLogo = ref(false)
const uploadingBanner = ref(false)
const logoInput = ref<HTMLInputElement | null>(null)
const bannerInput = ref<HTMLInputElement | null>(null)

const form = reactive({ name: '', description: '', whatsappNumber: '', returnPolicy: '', primaryColor: '#16A34A' })

async function load() {
  loading.value = true
  try {
    const s = await storesService.myStore()
    store.value = s
    if (s) {
      form.name = s.name ?? ''
      form.description = s.description ?? ''
      form.whatsappNumber = s.whatsappNumber ?? ''
      form.returnPolicy = s.returnPolicy ?? ''
      form.primaryColor = s.primaryColor ?? '#16A34A'
    }
  } catch { store.value = null }
  finally { loading.value = false }
}
onMounted(load)

async function saveProfile() {
  if (!store.value) return
  if (!form.name.trim()) return toast.error('Store name is required')
  saving.value = true
  try {
    await storesService.update(store.value.id, {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      whatsappNumber: form.whatsappNumber.trim() || undefined,
      returnPolicy: form.returnPolicy.trim() || undefined,
    } as any)
    toast.success('Store details saved')
    await load()
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { saving.value = false }
}

async function saveColor() {
  if (!store.value) return
  try { await storesService.updateBranding(store.value.id, { primaryColor: form.primaryColor }); toast.success('Brand color saved') }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
}

async function onLogo(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file || !store.value) return
  uploadingLogo.value = true
  try {
    const up = await uploadsService.avatar(file, 256)
    await storesService.updateBranding(store.value.id, { logo: up.url })
    store.value.logo = up.url
    toast.success('Logo updated')
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { uploadingLogo.value = false; if (logoInput.value) logoInput.value.value = '' }
}

async function onBanner(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file || !store.value) return
  uploadingBanner.value = true
  try {
    const up = await uploadsService.avatar(file, 1024)
    await storesService.updateBranding(store.value.id, { banner: up.url })
    store.value.banner = up.url
    toast.success('Banner updated')
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { uploadingBanner.value = false; if (bannerInput.value) bannerInput.value.value = '' }
}
</script>

<template>
  <div class="view-anim">
    <PageHead title="Store Settings" sub="Manage your storefront details and branding" />

    <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading…</div>

    <div v-else-if="!store" class="card card-pad" style="display:grid;place-items:center;padding:56px;text-align:center">
      <AppIcon name="bag" :size="44" style="color:var(--muted);margin-bottom:12px" />
      <h3 style="margin:0 0 6px">No store yet</h3>
      <p class="muted" style="max-width:340px">Create your store from the Products page to manage its settings here.</p>
    </div>

    <div v-else class="grid" style="grid-template-columns:1fr;gap:16px;max-width:760px">
      <!-- Branding -->
      <div class="card card-pad">
        <div class="between" style="margin-bottom:16px">
          <h3 style="margin:0;font-size:16px;font-weight:800">Branding</h3>
          <AppBadge :status="store.isVerified ? 'active' : 'pending'" :text="store.isVerified ? 'Verified' : 'Pending approval'" />
        </div>

        <!-- banner -->
        <div class="ss-banner" :style="store.banner ? { backgroundImage: `url(${store.banner})` } : {}" @click="bannerInput?.click()">
          <input ref="bannerInput" type="file" accept="image/*" style="display:none" @change="onBanner" />
          <div v-if="!store.banner" class="ss-banner-empty"><AppIcon name="upload" :size="20" /> {{ uploadingBanner ? 'Uploading…' : 'Upload banner' }}</div>
          <div v-else class="ss-banner-edit"><AppIcon name="edit" :size="13" /> Change</div>
        </div>

        <!-- logo + color -->
        <div class="center" style="gap:16px;margin-top:-28px;padding-left:16px;position:relative">
          <div style="position:relative">
            <div class="ss-logo" :style="{ background: form.primaryColor }">
              <img v-if="store.logo" :src="store.logo" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:14px" />
              <span v-else style="color:#fff;font-weight:800;font-size:22px">{{ (store.name||'S')[0] }}</span>
            </div>
            <button class="ss-logo-cam" @click="logoInput?.click()" title="Change logo"><AppIcon name="edit" :size="12" /></button>
            <input ref="logoInput" type="file" accept="image/*" style="display:none" @change="onLogo" />
          </div>
          <div style="margin-top:28px">
            <div class="cell-strong" style="font-size:16px">{{ store.name }}</div>
            <div class="muted" style="font-size:12.5px">/{{ store.slug }}</div>
          </div>
        </div>

        <div class="center" style="gap:12px;margin-top:18px">
          <label class="muted" style="font-size:13px;font-weight:600">Brand color</label>
          <input type="color" v-model="form.primaryColor" style="width:42px;height:32px;border:1px solid var(--border);border-radius:8px;cursor:pointer;background:none" @change="saveColor" />
          <span class="muted" style="font-size:12.5px">{{ form.primaryColor }}</span>
        </div>
      </div>

      <!-- Details -->
      <div class="card card-pad">
        <h3 style="margin:0 0 16px;font-size:16px;font-weight:800">Store details</h3>
        <div class="ss-fg"><label>Store name</label><input v-model="form.name" class="form-input" /></div>
        <div class="ss-fg"><label>Description</label><textarea v-model="form.description" rows="3" class="form-input" placeholder="Tell shoppers what your store is about" /></div>
        <div class="ss-fg"><label>WhatsApp number</label><input v-model="form.whatsappNumber" class="form-input" placeholder="+233…" /></div>
        <div class="ss-fg"><label>Return policy</label><textarea v-model="form.returnPolicy" rows="2" class="form-input" placeholder="e.g. Returns accepted within 7 days" /></div>
        <div style="display:flex;justify-content:flex-end">
          <button class="btn btn-primary" :disabled="saving" @click="saveProfile">{{ saving ? 'Saving…' : 'Save changes' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ss-banner { height: 130px; border-radius: 12px; background: linear-gradient(135deg, #e2e8f0, #cbd5e1); background-size: cover; background-position: center; cursor: pointer; position: relative; display: grid; place-items: center; }
.ss-banner-empty { color: var(--muted-2); font-size: 13px; font-weight: 600; display: flex; align-items: center; gap: 8px; }
.ss-banner-edit { position: absolute; top: 10px; right: 10px; background: rgba(0,0,0,.5); color: #fff; padding: 5px 10px; border-radius: 8px; font-size: 12px; display: flex; align-items: center; gap: 5px; }
.ss-logo { width: 72px; height: 72px; border-radius: 16px; display: grid; place-items: center; border: 3px solid #fff; box-shadow: 0 4px 14px rgba(0,0,0,.12); }
.ss-logo-cam { position: absolute; right: -4px; bottom: -4px; width: 26px; height: 26px; border-radius: 50%; background: var(--accent); color: #fff; border: 2px solid #fff; display: grid; place-items: center; cursor: pointer; }
.ss-fg { margin-bottom: 14px; display: flex; flex-direction: column; gap: 6px; }
.ss-fg label { font-size: 13px; font-weight: 600; color: var(--ink-2, #475569); }
.form-input { width: 100%; padding: 11px 13px; border: 1px solid var(--border); border-radius: 10px; font-family: inherit; font-size: 14px; color: var(--ink); outline: none; box-sizing: border-box; resize: vertical; }
</style>
