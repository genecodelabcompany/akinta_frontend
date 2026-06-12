<script setup lang="ts">
import { ref, reactive, computed, onMounted, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { whatsappService } from '@/services/whatsapp'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import StatCard from '@/components/StatCard.vue'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import ToggleSwitch from '@/components/ToggleSwitch.vue'
import PageHead from '@/components/PageHead.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const loading = ref(false)
const ov = ref<any>({ connected: false, connectedNumber: null, storeName: '', conversations: 0, messages: 0, catalog: { active: 0, total: 0 }, settings: {}, products: [] })

async function load() {
  loading.value = true
  try { ov.value = await whatsappService.overview() }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(load)

/* ── Automation toggles (persisted) ────────────────────────── */
const AUTO = [
  { key: 'welcomeMessage', t: 'Welcome message', d: 'Greets every new chat with your store intro', icon: 'whatsapp', tint: 'teal' },
  { key: 'catalogAutoReply', t: 'Catalog auto-reply', d: 'Sends product cards when a customer asks for prices', icon: 'layers', tint: 'blue' },
  { key: 'orderConfirmation', t: 'Order confirmation', d: 'Confirms orders and shares escrow protection info', icon: 'check', tint: 'green' },
]
const savingSetting = ref(false)
async function toggleSetting(key: string, value: boolean) {
  ov.value.settings[key] = value
  savingSetting.value = true
  try {
    const res = await whatsappService.updateSettings({ settings: { [key]: value } })
    ov.value.settings = res.settings
  } catch (e: any) {
    ov.value.settings[key] = !value // revert
    toast.error(apiErrorMessage(e))
  } finally { savingSetting.value = false }
}

/* ── Connected number ──────────────────────────────────────── */
const editingNumber = ref(false)
const numberDraft = ref('')
const savingNumber = ref(false)
function startEditNumber() { numberDraft.value = ov.value.connectedNumber || ''; editingNumber.value = true }
async function saveNumber() {
  savingNumber.value = true
  try {
    const res = await whatsappService.updateSettings({ whatsappNumber: numberDraft.value.trim() })
    ov.value.connectedNumber = res.connectedNumber
    editingNumber.value = false
    toast.success('WhatsApp number saved')
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { savingNumber.value = false }
}

/* ── Broadcast ─────────────────────────────────────────────── */
const showBroadcast = ref(false)
const sending = ref(false)
const bc = reactive({ phoneNumber: '', message: '' })
async function sendBroadcast() {
  if (!bc.phoneNumber.trim() || !bc.message.trim()) return toast.error('Enter a recipient and message')
  sending.value = true
  try {
    await whatsappService.broadcast(bc.phoneNumber.trim(), bc.message.trim())
    toast.success(ov.value.connected ? 'Broadcast sent' : 'Broadcast queued (logged — connect WhatsApp to deliver)')
    showBroadcast.value = false
    bc.phoneNumber = ''
    bc.message = ''
    await load()
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    sending.value = false
  }
}

const initials = computed(() => (ov.value.storeName || 'ST').split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase())
</script>

<template>
  <div class="view-anim">
    <PageHead title="WhatsApp Store" sub="Sell directly in chat — catalog, broadcasts and auto-replies">
      <button class="btn btn-primary" @click="showBroadcast = true"><AppIcon name="megaphone" :size="16" /> New broadcast</button>
    </PageHead>

    <!-- Connection status banner -->
    <div v-if="!ov.connected" class="card card-pad" style="display:flex;align-items:center;gap:12px;border-left:3px solid #f59e0b;margin-bottom:var(--gap)">
      <AppIcon name="whatsapp" :size="20" style="color:#f59e0b" />
      <div style="flex:1">
        <div class="cell-strong" style="font-size:14px">WhatsApp Cloud API not connected</div>
        <div class="muted" style="font-size:12.5px">Messages &amp; broadcasts are logged in dev mode. Add <code>WHATSAPP_TOKEN</code> to go live and deliver real chats.</div>
      </div>
    </div>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="whatsapp" tint="teal"  label="Conversations" :value="String(ov.conversations)" delta="" :up="true" />
      <StatCard icon="users"    tint="blue"  label="Messages"      :value="String(ov.messages)"      delta="" :up="true" />
      <StatCard icon="layers"   tint="gold"  label="Catalog synced" :value="`${ov.catalog.active} / ${ov.catalog.total}`" delta="" :up="true" />
      <StatCard icon="check"    tint="green" label="Status"        :value="ov.connected ? 'Live' : 'Setup'" delta="" :up="ov.connected" />
    </div>

    <div class="grid" style="grid-template-columns:1fr 340px;align-items:start">
      <div class="col" style="gap:var(--gap)">
        <div class="card card-pad">
          <div class="card-head">
            <h3>Connected number</h3>
            <AppBadge :status="ov.connected ? 'active' : 'pending'" :text="ov.connected ? 'Connected' : 'Not live'" />
          </div>
          <div class="center" style="gap:12px">
            <AppTile icon="whatsapp" tint="teal" :size="48" :radius="14" />
            <div style="flex:1" v-if="!editingNumber">
              <div class="cell-strong" style="font-size:16px">{{ ov.connectedNumber || 'No number set' }}</div>
              <div class="muted" style="font-size:13px">{{ ov.storeName }} · Business API</div>
            </div>
            <div style="flex:1" v-else>
              <input v-model="numberDraft" class="form-input" placeholder="+233 24 000 0000" style="max-width:240px" />
            </div>
            <template v-if="!editingNumber">
              <button class="btn btn-ghost btn-sm" @click="startEditNumber">Manage</button>
            </template>
            <template v-else>
              <button class="btn btn-primary btn-sm" :disabled="savingNumber" @click="saveNumber">Save</button>
              <button class="btn btn-ghost btn-sm" @click="editingNumber = false">Cancel</button>
            </template>
          </div>
        </div>

        <div class="card card-pad">
          <div class="card-head"><h3>Automation</h3></div>
          <div v-for="a in AUTO" :key="a.key" class="insight">
            <span class="ico" :style="{background:`var(--${a.tint}-soft, #eef2f7)`}">
              <AppIcon :name="a.icon" :size="19" />
            </span>
            <div style="flex:1">
              <div class="t1">{{ a.t }}</div>
              <div class="t2">{{ a.d }}</div>
            </div>
            <ToggleSwitch :model-value="!!ov.settings[a.key]" @update:model-value="(v:boolean) => toggleSetting(a.key, v)" />
          </div>
        </div>
      </div>

      <!-- WhatsApp phone preview (real catalog) -->
      <div class="wa-phone">
        <div class="wa-screen">
          <div class="wa-head">
            <div style="width:34px;height:34px;border-radius:50%;background:#0c4d44;display:grid;place-items:center;font-weight:700;font-size:13px">{{ initials }}</div>
            <div style="flex:1">
              <div style="font-weight:700;font-size:14px">{{ ov.storeName || 'Your Store' }}</div>
              <div style="font-size:11px;opacity:.8">online · typically replies fast</div>
            </div>
          </div>
          <div class="wa-body">
            <div class="wa-msg wa-in">
              Welcome to {{ ov.storeName || 'our store' }}! 🎉 What would you like to do today?
              <div class="wa-time">10:24</div>
            </div>
            <div class="wa-quick">
              <button>Browse products</button>
              <button>Track order</button>
            </div>
            <div class="wa-msg wa-out">Show me your products<div class="wa-time">10:25</div></div>
            <template v-if="ov.products.length">
              <div v-for="p in ov.products.slice(0,3)" :key="p.id" class="wa-card">
                <div class="ph-stripe" style="height:90px"><span class="lab">photo</span></div>
                <div style="padding:8px 10px">
                  <div style="font-weight:700;font-size:13px">{{ p.name }}</div>
                  <div style="color:#075E54;font-weight:700;font-size:13px;margin-top:2px">{{ fmt(Number(p.basePrice)) }}</div>
                  <button style="margin-top:7px;width:100%;background:#075E54;color:#fff;border:none;border-radius:8px;padding:7px;font-weight:600;font-size:12px;cursor:pointer">Add to cart</button>
                </div>
              </div>
            </template>
            <div v-else class="wa-msg wa-in">No products in your catalog yet — add some to show them here.</div>
            <div class="wa-msg wa-in">
              Pay securely — your money is held in escrow until you confirm delivery. 🛡️
              <div class="wa-time">10:25</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Broadcast modal -->
    <Teleport to="body">
    <div v-if="showBroadcast" class="wa-overlay" @click.self="showBroadcast = false">
      <div class="wa-modal">
        <h3 style="margin:0 0 4px">New broadcast</h3>
        <p class="muted" style="margin:0 0 16px;font-size:13px">Send a promotional message to a customer on WhatsApp.</p>
        <div class="wa-fg"><label>Recipient phone</label><input v-model="bc.phoneNumber" class="form-input" placeholder="+233…" /></div>
        <div class="wa-fg"><label>Message</label><textarea v-model="bc.message" class="form-input" rows="4" placeholder="Hello! Check out our new arrivals…"></textarea></div>
        <div class="center" style="gap:10px;justify-content:flex-end;margin-top:8px">
          <button class="btn btn-ghost" @click="showBroadcast = false">Cancel</button>
          <button class="btn btn-primary" :disabled="sending" @click="sendBroadcast">{{ sending ? 'Sending…' : 'Send broadcast' }}</button>
        </div>
      </div>
    </div>
    </Teleport>
  </div>
</template>

<style scoped>
.wa-overlay { position: fixed; inset: 0; background: rgba(15,23,42,.45); display: grid; place-items: center; z-index: 1000; padding: 20px; }
.wa-modal { background: #fff; border-radius: 16px; padding: 24px; width: 100%; max-width: 460px; box-shadow: 0 20px 60px rgba(0,0,0,.25); }
.wa-fg { margin-bottom: 14px; display: flex; flex-direction: column; gap: 6px; }
.wa-fg label { font-size: 13px; font-weight: 600; color: var(--ink-2, #475569); }
.form-input { width: 100%; padding: 11px 13px; border: 1px solid var(--border); border-radius: 10px; font-family: inherit; font-size: 14px; color: var(--ink); outline: none; box-sizing: border-box; }
textarea.form-input { resize: vertical; }
</style>
