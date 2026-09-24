<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import {
  integrationService,
  type Integration,
  type IntegrationHealthSummary,
  type IntegrationLog,
  type IntegrationStatus,
} from '@/services/integrations'
import {
  webhookService,
  WEBHOOK_EVENTS,
  type WebhookEndpoint,
  type WebhookDelivery,
  type InboundWebhookEvent,
  type WebhookTestResult,
} from '@/services/webhooks'
import StatCard from '@/components/StatCard.vue'
import AppIcon from '@/components/AppIcon.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppTile from '@/components/AppTile.vue'

const tab = ref<'integrations' | 'webhooks' | 'events'>('integrations')
const loading = ref(true)
const error   = ref('')
const busy    = ref<string>('')

const toast = ref<{ visible: boolean; text: string; kind: 'ok' | 'err'; _t?: ReturnType<typeof setTimeout> }>(
  { visible: false, text: '', kind: 'ok' },
)
function notify(text: string, kind: 'ok' | 'err' = 'ok') {
  clearTimeout(toast.value._t)
  toast.value = { visible: true, text, kind, _t: setTimeout(() => { toast.value.visible = false }, 3600) }
}

/* ── Integrations ─────────────────────────────────────────────────────────── */

const integrations = ref<Integration[]>([])
const health       = ref<IntegrationHealthSummary | null>(null)
const filterCat    = ref('ALL')
const filterStatus = ref<'all' | 'connected' | 'problems' | 'not_configured'>('all')
const search       = ref('')

const categories = computed(() => ['ALL', ...Array.from(new Set(integrations.value.map(i => i.category))).sort()])

const filteredIntegrations = computed(() => {
  let list = integrations.value
  if (filterCat.value !== 'ALL') list = list.filter(i => i.category === filterCat.value)
  if (filterStatus.value === 'connected')      list = list.filter(i => i.status === 'CONNECTED')
  if (filterStatus.value === 'problems')       list = list.filter(i => i.status === 'ERROR' || i.status === 'DEGRADED')
  if (filterStatus.value === 'not_configured') list = list.filter(i => !i.configured)
  const q = search.value.trim().toLowerCase()
  if (q) list = list.filter(i =>
    i.name.toLowerCase().includes(q) || i.key.toLowerCase().includes(q) ||
    i.category.toLowerCase().includes(q) || i.provider.toLowerCase().includes(q))
  return list
})

const totals = computed(() => health.value?.totals ?? {
  integrations: integrations.value.length,
  connected: integrations.value.filter(i => i.status === 'CONNECTED').length,
  notConfigured: integrations.value.filter(i => !i.configured).length,
  errors: integrations.value.filter(i => i.status === 'ERROR' || i.status === 'DEGRADED').length,
  disabled: integrations.value.filter(i => !i.isEnabled).length,
  requestsToday: 0,
  failuresToday: 0,
  lastWebhookReceivedAt: null as string | null,
})

async function loadIntegrations() {
  loading.value = true
  error.value = ''
  try {
    const [list, summary] = await Promise.all([integrationService.list(), integrationService.health()])
    integrations.value = list
    health.value = summary
  } catch (e: any) {
    error.value = e?.response?.data?.error?.message || e?.message || 'Failed to load integrations'
  } finally {
    loading.value = false
  }
}

async function testIntegration(item: Integration) {
  busy.value = `test:${item.key}`
  try {
    const res = await integrationService.test(item.key)
    const idx = integrations.value.findIndex(i => i.key === item.key)
    if (idx >= 0) integrations.value[idx] = await integrationService.get(item.key)
    notify(`${item.name}: ${res.message}`, res.available ? 'ok' : 'err')
  } catch (e: any) {
    notify(e?.response?.data?.error?.message || 'Connection test failed', 'err')
  } finally {
    busy.value = ''
  }
}

async function toggleIntegration(item: Integration) {
  busy.value = `toggle:${item.key}`
  try {
    const updated = item.isEnabled
      ? await integrationService.disable(item.key)
      : await integrationService.enable(item.key)
    const idx = integrations.value.findIndex(i => i.key === item.key)
    if (idx >= 0) integrations.value[idx] = updated
    notify(`${item.name} ${updated.isEnabled ? 'enabled' : 'disabled'}`)
  } catch (e: any) {
    notify(e?.response?.data?.error?.message || 'Failed to update integration', 'err')
  } finally {
    busy.value = ''
  }
}

/* ── Credentials modal (secrets are write-only) ───────────────────────────── */

const credentialTarget      = ref<Integration | null>(null)
const credentialValues      = ref<Record<string, string>>({})
const credentialBaseUrl     = ref('')
const credentialEnvironment = ref('DEVELOPMENT')
const credentialConfig      = ref<Record<string, string>>({})
const savingCredentials     = ref(false)

function openCredentials(item: Integration) {
  credentialTarget.value = item
  credentialValues.value = {}
  credentialBaseUrl.value = item.baseUrl ?? ''
  credentialEnvironment.value = item.environment
  credentialConfig.value = Object.fromEntries(
    (item.optionalConfig ?? []).map(f => [f, String((item.config ?? {})[f] ?? '')]),
  )
}
function closeCredentials() { credentialTarget.value = null }

async function saveCredentials() {
  const target = credentialTarget.value
  if (!target) return
  savingCredentials.value = true
  try {
    // Only send fields the operator actually typed.
    const secrets = Object.fromEntries(
      Object.entries(credentialValues.value).filter(([, v]) => v !== undefined && v !== ''),
    )
    const config = { ...(target.config ?? {}), ...credentialConfig.value }

    let updated = await integrationService.update(target.key, {
      baseUrl: credentialBaseUrl.value,
      environment: credentialEnvironment.value,
      config,
    })
    if (Object.keys(secrets).length) {
      updated = await integrationService.rotateCredentials(target.key, secrets)
    }
    const idx = integrations.value.findIndex(i => i.key === target.key)
    if (idx >= 0) integrations.value[idx] = updated
    notify(`${target.name} credentials saved`)
    closeCredentials()
  } catch (e: any) {
    notify(e?.response?.data?.error?.message || 'Failed to save credentials', 'err')
  } finally {
    savingCredentials.value = false
  }
}

/* ── Integration logs drawer ──────────────────────────────────────────────── */

const logsTarget  = ref<Integration | null>(null)
const logs        = ref<IntegrationLog[]>([])
const logsLoading = ref(false)

async function openLogs(item: Integration) {
  logsTarget.value = item
  logs.value = []
  logsLoading.value = true
  try {
    const res = await integrationService.logs(item.key, { limit: 50 })
    logs.value = res.items
  } catch (e: any) {
    notify(e?.response?.data?.error?.message || 'Failed to load logs', 'err')
  } finally {
    logsLoading.value = false
  }
}
function closeLogs() { logsTarget.value = null }

/* ── Webhooks ─────────────────────────────────────────────────────────────── */

const endpoints = ref<WebhookEndpoint[]>([])
const endpointForm = ref<{
  open: boolean; id: string | null; name: string; provider: string; url: string
  secret: string; events: string[]; description: string; active: boolean
}>({ open: false, id: null, name: '', provider: 'CUSTOM', url: '', secret: '', events: ['*'], description: '', active: true })

const savingEndpoint  = ref(false)
const generatedSecret = ref('')

function openEndpointForm(item?: WebhookEndpoint) {
  endpointForm.value = item
    ? {
        open: true, id: item.id, name: item.name, provider: item.provider, url: item.url,
        secret: '', events: [...item.events], description: item.description ?? '', active: item.active,
      }
    : { open: true, id: null, name: '', provider: 'CUSTOM', url: '', secret: '', events: ['*'], description: '', active: true }
  generatedSecret.value = ''
}
function closeEndpointForm() { endpointForm.value.open = false }

async function loadWebhooks() {
  try {
    endpoints.value = await webhookService.list()
  } catch (e: any) {
    notify(e?.response?.data?.error?.message || 'Failed to load webhooks', 'err')
  }
}

async function saveEndpoint() {
  const f = endpointForm.value
  if (!f.name.trim() || !f.url.trim()) { notify('Name and URL are required', 'err'); return }
  savingEndpoint.value = true
  try {
    if (f.id) {
      const updated = await webhookService.update(f.id, {
        name: f.name, provider: f.provider, url: f.url,
        events: f.events, description: f.description, active: f.active,
        ...(f.secret ? { secret: f.secret } : {}),
      })
      const idx = endpoints.value.findIndex(e => e.id === f.id)
      if (idx >= 0) endpoints.value[idx] = updated
      notify(`${f.name} updated`)
      closeEndpointForm()
    } else {
      const created = await webhookService.create({
        name: f.name, provider: f.provider, url: f.url,
        events: f.events, description: f.description, active: f.active,
        ...(f.secret ? { secret: f.secret } : {}),
      })
      endpoints.value = [created, ...endpoints.value]
      notify(`${f.name} created`)
      if (!f.secret && created.secretMasked) generatedSecret.value = created.secretMasked
      else closeEndpointForm()
    }
  } catch (e: any) {
    notify(e?.response?.data?.error?.message || 'Failed to save webhook', 'err')
  } finally {
    savingEndpoint.value = false
  }
}

async function toggleEndpoint(item: WebhookEndpoint) {
  busy.value = `wh:${item.id}`
  try {
    const updated = item.active ? await webhookService.disable(item.id) : await webhookService.enable(item.id)
    const idx = endpoints.value.findIndex(e => e.id === item.id)
    if (idx >= 0) endpoints.value[idx] = updated
    notify(`${item.name} ${updated.active ? 'enabled' : 'disabled'}`)
  } catch (e: any) {
    notify(e?.response?.data?.error?.message || 'Failed to update webhook', 'err')
  } finally {
    busy.value = ''
  }
}

async function deleteEndpoint(item: WebhookEndpoint) {
  if (!confirm(`Delete webhook endpoint "${item.name}"? Its delivery history is removed too.`)) return
  busy.value = `wh:${item.id}`
  try {
    await webhookService.remove(item.id)
    endpoints.value = endpoints.value.filter(e => e.id !== item.id)
    notify(`${item.name} deleted`)
  } catch (e: any) {
    notify(e?.response?.data?.error?.message || 'Failed to delete webhook', 'err')
  } finally {
    busy.value = ''
  }
}

/* ── Webhook tester ───────────────────────────────────────────────────────── */

const testTarget = ref<WebhookEndpoint | null>(null)
const testEvent  = ref('order.created')
const testResult = ref<WebhookTestResult | null>(null)
const testing    = ref(false)

function openTester(item: WebhookEndpoint) {
  testTarget.value = item
  testEvent.value = item.events.find(e => e !== '*') ?? 'order.created'
  testResult.value = null
}
function closeTester() { testTarget.value = null; testResult.value = null }

async function runWebhookTest() {
  if (!testTarget.value) return
  testing.value = true
  try {
    testResult.value = await webhookService.test(testTarget.value.id, testEvent.value)
    notify(
      testResult.value.success ? 'Test event delivered' : `Delivery failed (HTTP ${testResult.value.response.status ?? 'n/a'})`,
      testResult.value.success ? 'ok' : 'err',
    )
  } catch (e: any) {
    notify(e?.response?.data?.error?.message || 'Webhook test failed', 'err')
  } finally {
    testing.value = false
  }
}

/* ── Delivery history ─────────────────────────────────────────────────────── */

const deliveriesTarget = ref<WebhookEndpoint | null>(null)
const deliveries       = ref<WebhookDelivery[]>([])
const deliveriesLoading = ref(false)

async function openDeliveries(item: WebhookEndpoint) {
  deliveriesTarget.value = item
  deliveries.value = []
  deliveriesLoading.value = true
  try {
    const res = await webhookService.deliveries(item.id, { limit: 50 })
    deliveries.value = res.items
  } catch (e: any) {
    notify(e?.response?.data?.error?.message || 'Failed to load deliveries', 'err')
  } finally {
    deliveriesLoading.value = false
  }
}
function closeDeliveries() { deliveriesTarget.value = null }

async function retryDelivery(delivery: WebhookDelivery) {
  busy.value = `dl:${delivery.id}`
  try {
    const updated = await webhookService.retry(delivery.id)
    const idx = deliveries.value.findIndex(d => d.id === delivery.id)
    if (idx >= 0) deliveries.value[idx] = updated
    notify(
      updated.status === 'SUCCESS' ? 'Delivery succeeded' : `Delivery ${updated.status.toLowerCase()} (attempt ${updated.attempts})`,
      updated.status === 'SUCCESS' ? 'ok' : 'err',
    )
  } catch (e: any) {
    notify(e?.response?.data?.error?.message || 'Retry failed', 'err')
  } finally {
    busy.value = ''
  }
}

/* ── Inbound events ───────────────────────────────────────────────────────── */

const inbound         = ref<InboundWebhookEvent[]>([])
const inboundLoading  = ref(false)
const inboundProvider = ref('')

async function loadInbound() {
  inboundLoading.value = true
  try {
    const res = await webhookService.events({
      limit: 50,
      ...(inboundProvider.value ? { provider: inboundProvider.value } : {}),
    })
    inbound.value = res.items
  } catch (e: any) {
    notify(e?.response?.data?.error?.message || 'Failed to load inbound events', 'err')
  } finally {
    inboundLoading.value = false
  }
}

/* ── Display helpers ──────────────────────────────────────────────────────── */

const STATUS_BADGE: Record<string, string> = {
  CONNECTED: 'active', DEGRADED: 'Pending', ERROR: 'Cancelled', DISABLED: 'draft', NOT_CONFIGURED: 'draft',
}
const STATUS_LABEL: Record<string, string> = {
  CONNECTED: 'Connected', DEGRADED: 'Degraded', ERROR: 'Error', DISABLED: 'Disabled', NOT_CONFIGURED: 'Not configured',
}
const DELIVERY_BADGE: Record<string, string> = {
  SUCCESS: 'active', PENDING: 'Pending', RETRYING: 'Pending', FAILED: 'Cancelled', DEAD: 'Cancelled',
}
const ENVIRONMENTS = ['DEVELOPMENT', 'STAGING', 'PRODUCTION']

function timeAgo(iso: string | null | undefined): string {
  if (!iso) return '—'
  const diff = Date.now() - new Date(iso).getTime()
  if (diff < 60_000) return 'just now'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`
  return `${Math.floor(diff / 86_400_000)}d ago`
}

function shortDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleString(undefined, {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}

function toggleEvent(event: string) {
  const list = endpointForm.value.events
  endpointForm.value.events = list.includes(event) ? list.filter(e => e !== event) : [...list, event]
}

onMounted(async () => {
  await Promise.all([loadIntegrations(), loadWebhooks()])
})
</script>

<template>
  <div class="view-anim">

    <div class="between" style="margin-bottom:22px;flex-wrap:wrap;gap:12px">
      <div>
        <h2 style="font-size:22px;font-weight:800;margin:0">API &amp; Webhooks</h2>
        <p class="muted" style="font-size:13.5px;margin:3px 0 0">
          Provider integrations, credentials, health monitoring and webhook delivery
        </p>
      </div>
      <div class="center" style="gap:10px;flex-wrap:wrap">
        <span class="env-pill">{{ (health?.environment ?? 'development').toUpperCase() }}</span>
        <div class="seg">
          <button :class="{ on: tab === 'integrations' }" @click="tab = 'integrations'">Integrations</button>
          <button :class="{ on: tab === 'webhooks' }" @click="tab = 'webhooks'">Webhooks</button>
          <button :class="{ on: tab === 'events' }" @click="tab = 'events'; loadInbound()">Inbound events</button>
        </div>
        <button class="btn btn-ghost" @click="tab === 'webhooks' ? loadWebhooks() : loadIntegrations()">
          <AppIcon name="refresh" :size="16" /> Refresh
        </button>
      </div>
    </div>

    <!-- ── Integrations ──────────────────────────────────────────────────────── -->
    <template v-if="tab === 'integrations'">
      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
        <StatCard icon="check"  tint="green" label="Connected"      :value="String(totals.connected)"     delta="healthy providers"   :up="true" />
        <StatCard icon="server" tint="gold"  label="Not configured" :value="String(totals.notConfigured)" delta="credentials missing" :up="false" />
        <StatCard icon="zap"    tint="blue"  label="Requests today" :value="String(totals.requestsToday)" delta="across providers"    :up="true" />
        <StatCard icon="x"      tint="rose"  label="Failures today" :value="String(totals.failuresToday)" delta="since midnight"      :up="totals.failuresToday === 0" />
      </div>

      <div class="card card-pad">
        <div class="toolbar">
          <div class="seg">
            <button :class="{ on: filterStatus === 'all' }" @click="filterStatus = 'all'">All</button>
            <button :class="{ on: filterStatus === 'connected' }" @click="filterStatus = 'connected'">Connected</button>
            <button :class="{ on: filterStatus === 'problems' }" @click="filterStatus = 'problems'">Errors</button>
            <button :class="{ on: filterStatus === 'not_configured' }" @click="filterStatus = 'not_configured'">Not configured</button>
          </div>
          <div class="center" style="gap:10px;flex-wrap:wrap">
            <select class="form-input" style="width:auto;min-width:150px" v-model="filterCat">
              <option v-for="c in categories" :key="c" :value="c">{{ c === 'ALL' ? 'All categories' : c }}</option>
            </select>
            <div class="search" style="min-width:220px">
              <AppIcon name="search" :size="16" />
              <input v-model="search" placeholder="Search provider…" />
            </div>
          </div>
        </div>

        <div v-if="loading" class="center" style="padding:60px 0;flex-direction:column;gap:14px">
          <div class="spinner" />
          <p class="muted" style="margin:0">Loading integrations…</p>
        </div>

        <div v-else-if="error" class="center" style="padding:60px 0;flex-direction:column;gap:14px">
          <AppIcon name="x" :size="36" style="color:#dc2626" />
          <h3 style="margin:0">Failed to load integrations</h3>
          <p class="muted">{{ error }}</p>
          <button class="btn btn-primary" @click="loadIntegrations">Retry</button>
        </div>

        <table v-else class="tbl">
          <thead>
            <tr>
              <th>Provider</th><th>Category</th><th>Status</th><th>Latency</th>
              <th>Last success</th><th>Last error</th><th>Today</th><th class="right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="i in filteredIntegrations" :key="i.id">
              <td>
                <div class="prod-cell">
                  <AppTile
                    :icon="i.category === 'PAYMENTS' ? 'dollar' : i.category === 'AI' ? 'sparkles' : 'globe'"
                    :tint="i.status === 'CONNECTED' ? 'green' : i.configured ? 'gold' : 'slate'"
                    :size="36"
                  />
                  <div>
                    <div class="cell-strong">{{ i.name }}</div>
                    <div class="cell-mut">{{ i.provider }} · {{ i.environment }}</div>
                  </div>
                </div>
              </td>
              <td class="muted">{{ i.category }}</td>
              <td>
                <AppBadge :status="STATUS_BADGE[i.status] || 'draft'" :text="STATUS_LABEL[i.status] || i.status" />
                <div v-if="!i.isEnabled" class="cell-mut" style="margin-top:2px">disabled</div>
              </td>
              <td class="muted">{{ i.latencyMs != null ? `${i.latencyMs} ms` : '—' }}</td>
              <td class="muted">{{ timeAgo(i.lastSuccessAt) }}</td>
              <td class="muted" :title="i.lastError || ''">
                {{ i.lastError ? i.lastError.slice(0, 30) + (i.lastError.length > 30 ? '…' : '') : '—' }}
              </td>
              <td class="muted">
                {{ i.stats.requestsToday }}<span v-if="i.stats.failuresToday" style="color:#dc2626"> / {{ i.stats.failuresToday }} failed</span>
              </td>
              <td class="right">
                <div class="center" style="gap:6px;justify-content:flex-end">
                  <button class="btn btn-ghost btn-sm" :disabled="busy === `test:${i.key}`" @click="testIntegration(i)">
                    {{ busy === `test:${i.key}` ? 'Testing…' : 'Test' }}
                  </button>
                  <button class="btn btn-ghost btn-sm" @click="openCredentials(i)">
                    <AppIcon name="edit" :size="13" /> Configure
                  </button>
                  <button class="icon-btn" style="width:32px;height:32px" title="Request log" @click="openLogs(i)">
                    <AppIcon name="eye" :size="14" />
                  </button>
                  <button
                    class="icon-btn" style="width:32px;height:32px" title="Enable / disable"
                    :disabled="busy === `toggle:${i.key}`" @click="toggleIntegration(i)"
                  >
                    <AppIcon :name="i.isEnabled ? 'check' : 'down'" :size="14" />
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="filteredIntegrations.length === 0">
              <td colspan="8">
                <div class="empty">
                  <div class="empty-icon"><AppIcon name="server" :size="26" /></div>
                  <h4>No integrations match this filter</h4>
                  <p>Try another category or clear the search.</p>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <!-- ── Webhooks ──────────────────────────────────────────────────────────── -->
    <template v-else-if="tab === 'webhooks'">
      <div class="card card-pad">
        <div class="toolbar">
          <div>
            <h3 style="margin:0;font-size:16px;font-weight:700">Webhook endpoints</h3>
            <p class="muted" style="font-size:12.5px;margin:3px 0 0">
              Signed deliveries with automatic retries (5s → 30s → 2m → 10m → 30m)
            </p>
          </div>
          <button class="btn btn-primary btn-sm" @click="openEndpointForm()">
            <AppIcon name="plus" :size="14" /> New endpoint
          </button>
        </div>

        <table class="tbl">
          <thead>
            <tr>
              <th>Endpoint</th><th>Provider</th><th>Events</th><th>Status</th>
              <th>Deliveries</th><th>Last response</th><th class="right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="e in endpoints" :key="e.id">
              <td>
                <div class="cell-strong">{{ e.name }}</div>
                <div class="cell-mut" style="word-break:break-all">{{ e.url }}</div>
              </td>
              <td class="muted">{{ e.provider }}</td>
              <td class="muted" style="max-width:220px">
                {{ e.events.includes('*') ? 'All events' : e.events.join(', ') }}
              </td>
              <td>
                <AppBadge :status="e.active ? 'active' : 'draft'" :text="e.active ? 'Active' : 'Disabled'" />
              </td>
              <td class="muted">
                {{ e.stats.success }} ok
                <span v-if="e.stats.failed" style="color:#dc2626"> · {{ e.stats.failed }} failed</span>
                <span v-if="e.stats.pending" style="color:#b45309"> · {{ e.stats.pending }} pending</span>
              </td>
              <td class="muted">
                <span v-if="e.stats.lastResponseCode">{{ e.stats.lastResponseCode }}</span>
                <span v-else>—</span>
                <div class="cell-mut">{{ timeAgo(e.stats.lastDeliveryAt) }}</div>
              </td>
              <td class="right">
                <div class="center" style="gap:6px;justify-content:flex-end">
                  <button class="btn btn-ghost btn-sm" @click="openTester(e)">Test</button>
                  <button class="btn btn-ghost btn-sm" @click="openDeliveries(e)">Deliveries</button>
                  <button class="icon-btn" style="width:32px;height:32px" title="Edit" @click="openEndpointForm(e)">
                    <AppIcon name="edit" :size="14" />
                  </button>
                  <button
                    class="icon-btn" style="width:32px;height:32px" title="Enable / disable"
                    :disabled="busy === `wh:${e.id}`" @click="toggleEndpoint(e)"
                  >
                    <AppIcon :name="e.active ? 'check' : 'down'" :size="14" />
                  </button>
                  <button class="icon-btn" style="width:32px;height:32px;color:#dc2626" title="Delete" @click="deleteEndpoint(e)">
                    <AppIcon name="trash" :size="14" />
                  </button>
                </div>
              </td>
            </tr>
            <tr v-if="endpoints.length === 0">
              <td colspan="7">
                <div class="empty">
                  <div class="empty-icon"><AppIcon name="server" :size="26" /></div>
                  <h4>No webhook endpoints yet</h4>
                  <p>Create one to stream KINTA events (orders, payments, escrow) to your systems.</p>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <!-- ── Inbound events ────────────────────────────────────────────────────── -->
    <template v-else>
      <div class="card card-pad">
        <div class="toolbar">
          <div>
            <h3 style="margin:0;font-size:16px;font-weight:700">Inbound provider events</h3>
            <p class="muted" style="font-size:12.5px;margin:3px 0 0">
              Every event is signature-verified and deduplicated — replays are ignored
            </p>
          </div>
          <div class="center" style="gap:10px">
            <select class="form-input" style="width:auto;min-width:150px" v-model="inboundProvider" @change="loadInbound">
              <option value="">All providers</option>
              <option value="paystack">Paystack</option>
              <option value="whatsapp">WhatsApp</option>
            </select>
            <button class="btn btn-ghost btn-sm" @click="loadInbound">
              <AppIcon name="refresh" :size="14" /> Refresh
            </button>
          </div>
        </div>

        <div v-if="inboundLoading" class="center" style="padding:50px 0;flex-direction:column;gap:14px">
          <div class="spinner" />
        </div>

        <table v-else class="tbl">
          <thead>
            <tr><th>Provider</th><th>Event</th><th>Event ID</th><th>Processed</th><th>Received</th><th>Error</th></tr>
          </thead>
          <tbody>
            <tr v-for="ev in inbound" :key="ev.id">
              <td class="cell-strong">{{ ev.provider }}</td>
              <td>{{ ev.eventType }}</td>
              <td class="muted" style="word-break:break-all">{{ ev.eventId }}</td>
              <td>
                <AppBadge :status="ev.processed ? 'active' : 'Cancelled'" :text="ev.processed ? 'Processed' : 'Failed'" />
              </td>
              <td class="muted">{{ shortDate(ev.receivedAt) }}</td>
              <td class="muted" :title="ev.error || ''">{{ ev.error ? ev.error.slice(0, 40) : '—' }}</td>
            </tr>
            <tr v-if="inbound.length === 0">
              <td colspan="6">
                <div class="empty">
                  <div class="empty-icon"><AppIcon name="bell" :size="26" /></div>
                  <h4>No inbound events yet</h4>
                  <p>Verified Paystack and WhatsApp events will appear here.</p>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <!-- ── Credentials modal ─────────────────────────────────────────────────── -->
    <Teleport to="body">
      <template v-if="credentialTarget">
        <div class="modal-scrim" @click="closeCredentials" />
        <div class="modal-wrap">
          <div class="modal-card" style="max-width:520px;width:100%">
            <div class="between" style="margin-bottom:6px">
              <div>
                <h3 style="margin:0;font-size:17px;font-weight:800">{{ credentialTarget.name }}</h3>
                <p class="muted" style="font-size:12.5px;margin:3px 0 0">
                  {{ credentialTarget.provider }} · {{ credentialTarget.category }}
                </p>
              </div>
              <button class="icon-btn" @click="closeCredentials"><AppIcon name="x" /></button>
            </div>

            <p class="muted" style="font-size:12.5px;line-height:1.55;margin:12px 0 18px">
              Secrets are encrypted at rest (AES-256-GCM) and never returned by the API.
              Leave a field blank to keep its current value.
            </p>

            <div class="field">
              <label>Environment</label>
              <select class="form-input" v-model="credentialEnvironment">
                <option v-for="env in ENVIRONMENTS" :key="env" :value="env">{{ env }}</option>
              </select>
            </div>

            <div class="field">
              <label>Base URL</label>
              <input class="form-input" v-model="credentialBaseUrl" placeholder="https://api.provider.com" />
            </div>

            <div v-for="field in credentialTarget.requiredSecrets" :key="field" class="field">
              <label>{{ field }} <span class="req">required</span></label>
              <input
                class="form-input"
                type="password"
                autocomplete="new-password"
                :placeholder="credentialTarget.credentials[field] || 'not set'"
                v-model="credentialValues[field]"
              />
            </div>

            <template v-if="credentialTarget.missingSecrets.length">
              <div class="hint warn">
                Missing required credentials: {{ credentialTarget.missingSecrets.join(', ') }}
              </div>
            </template>

            <div v-if="credentialTarget.optionalConfig.length">
              <h4 style="font-size:13.5px;margin:20px 0 10px">Optional settings</h4>
              <div v-for="field in credentialTarget.optionalConfig" :key="field" class="field">
                <label>{{ field }}</label>
                <input class="form-input" v-model="credentialConfig[field]" />
              </div>
            </div>

            <div class="between" style="margin-top:22px;gap:10px">
              <a
                v-if="credentialTarget.docsUrl"
                class="link"
                :href="credentialTarget.docsUrl"
                target="_blank"
                rel="noopener"
                style="font-size:12.5px"
              >Provider documentation →</a>
              <span v-else />
              <div class="center" style="gap:10px">
                <button class="btn btn-ghost" @click="closeCredentials">Cancel</button>
                <button class="btn btn-primary" :disabled="savingCredentials" @click="saveCredentials">
                  {{ savingCredentials ? 'Saving…' : 'Save credentials' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </template>
    </Teleport>

    <!-- ── Endpoint form modal ───────────────────────────────────────────────── -->
    <Teleport to="body">
      <template v-if="endpointForm.open">
        <div class="modal-scrim" @click="closeEndpointForm" />
        <div class="modal-wrap">
          <div class="modal-card" style="max-width:520px;width:100%">
            <div class="between" style="margin-bottom:18px">
              <h3 style="margin:0;font-size:17px;font-weight:800">
                {{ endpointForm.id ? 'Edit webhook endpoint' : 'New webhook endpoint' }}
              </h3>
              <button class="icon-btn" @click="closeEndpointForm"><AppIcon name="x" /></button>
            </div>

            <div class="field">
              <label>Name</label>
              <input class="form-input" v-model="endpointForm.name" placeholder="Ops alerting" />
            </div>

            <div class="field">
              <label>Provider</label>
              <select class="form-input" v-model="endpointForm.provider">
                <option value="CUSTOM">Custom / your own service</option>
                <option value="INTERNAL">Internal service</option>
                <option value="PAYSTACK">Paystack</option>
                <option value="WHATSAPP">WhatsApp</option>
              </select>
            </div>

            <div class="field">
              <label>Endpoint URL</label>
              <input class="form-input" v-model="endpointForm.url" placeholder="https://ops.example.com/kinta" />
            </div>

            <div class="field">
              <label>Signing secret <span class="opt">optional — generated when blank</span></label>
              <input class="form-input" v-model="endpointForm.secret" type="password" autocomplete="new-password"
                     placeholder="leave blank to auto-generate" />
            </div>

            <div class="field">
              <label>Events</label>
              <div class="events-grid">
                <label class="ev">
                  <input type="checkbox" :checked="endpointForm.events.includes('*')" @change="toggleEvent('*')" />
                  <span>All events</span>
                </label>
                <label v-for="ev in WEBHOOK_EVENTS" :key="ev" class="ev">
                  <input type="checkbox" :checked="endpointForm.events.includes(ev)" @change="toggleEvent(ev)" />
                  <span>{{ ev }}</span>
                </label>
              </div>
            </div>

            <div class="field">
              <label>Description <span class="opt">optional</span></label>
              <input class="form-input" v-model="endpointForm.description" />
            </div>

            <div class="between" style="margin-top:20px">
              <label class="ev">
                <input type="checkbox" v-model="endpointForm.active" />
                <span>Active</span>
              </label>
              <div class="center" style="gap:10px">
                <button class="btn btn-ghost" @click="closeEndpointForm">Cancel</button>
                <button class="btn btn-primary" :disabled="savingEndpoint" @click="saveEndpoint">
                  {{ savingEndpoint ? 'Saving…' : (endpointForm.id ? 'Save changes' : 'Create endpoint') }}
                </button>
              </div>
            </div>

            <div v-if="generatedSecret" class="hint ok" style="margin-top:18px">
              <strong>Copy your signing secret now — it is shown only once:</strong>
              <code class="secret">{{ generatedSecret }}</code>
              <span class="muted" style="font-size:12px">
                Verify deliveries with HMAC-SHA256 over <code>timestamp + "." + rawBody</code>
                using the <code>x-kinta-signature</code> header.
              </span>
            </div>
          </div>
        </div>
      </template>
    </Teleport>

    <!-- ── Webhook tester ────────────────────────────────────────────────────── -->
    <Teleport to="body">
      <template v-if="testTarget">
        <div class="modal-scrim" @click="closeTester" />
        <div class="modal-wrap">
          <div class="modal-card" style="max-width:520px;width:100%">
            <div class="between" style="margin-bottom:18px">
              <div>
                <h3 style="margin:0;font-size:17px;font-weight:800">Test webhook</h3>
                <p class="muted" style="font-size:12.5px;margin:3px 0 0;word-break:break-all">{{ testTarget.url }}</p>
              </div>
              <button class="icon-btn" @click="closeTester"><AppIcon name="x" /></button>
            </div>

            <div class="center" style="gap:10px">
              <select class="form-input" style="flex:1" v-model="testEvent">
                <option v-for="ev in WEBHOOK_EVENTS" :key="ev" :value="ev">{{ ev }}</option>
              </select>
              <button class="btn btn-primary" :disabled="testing" @click="runWebhookTest">
                <AppIcon name="send" :size="14" /> {{ testing ? 'Sending…' : 'Send test' }}
              </button>
            </div>

            <div v-if="testResult" style="margin-top:18px">
              <div class="between" style="margin-bottom:10px">
                <AppBadge
                  :status="testResult.success ? 'active' : 'Cancelled'"
                  :text="testResult.success ? 'Delivered' : 'Failed'"
                />
                <span class="muted" style="font-size:12.5px">
                  HTTP {{ testResult.response.status ?? 'n/a' }} · {{ testResult.response.latencyMs }} ms
                </span>
              </div>

              <div class="code-block">
                <div class="code-label">Request</div>
                <pre>{{ JSON.stringify(testResult.request, null, 2) }}</pre>
              </div>
              <div class="code-block">
                <div class="code-label">Response</div>
                <pre>{{ testResult.response.body || '(empty body)' }}</pre>
              </div>
            </div>
          </div>
        </div>
      </template>
    </Teleport>

    <!-- ── Integration logs drawer ───────────────────────────────────────────── -->
    <div class="drawer-scrim" :class="{ open: !!logsTarget }" @click="closeLogs" />
    <div class="drawer" :class="{ open: !!logsTarget }">
      <template v-if="logsTarget">
        <div class="drawer-head">
          <div>
            <h3 style="font-size:18px;margin:0">{{ logsTarget.name }}</h3>
            <p class="muted" style="font-size:12.5px;margin:3px 0 0">Request &amp; error log — secrets are redacted</p>
          </div>
          <button class="icon-btn" @click="closeLogs"><AppIcon name="x" /></button>
        </div>
        <div class="drawer-body">
          <div v-if="logsLoading" class="center" style="padding:40px 0;flex-direction:column;gap:12px">
            <div class="spinner" />
          </div>
          <div v-else-if="logs.length === 0" class="muted" style="font-size:13px">No log entries yet.</div>
          <div v-else class="log-list">
            <div v-for="l in logs" :key="l.id" class="log-row">
              <div class="between">
                <span class="cell-strong" style="font-size:13px">{{ l.operation }}</span>
                <span class="muted" style="font-size:11.5px">{{ shortDate(l.createdAt) }}</span>
              </div>
              <div class="center" style="gap:8px;margin-top:4px;flex-wrap:wrap">
                <AppBadge :status="l.success ? 'active' : 'Cancelled'" :text="l.success ? 'OK' : 'Failed'" :no-dot="true" />
                <span v-if="l.statusCode" class="cell-mut">HTTP {{ l.statusCode }}</span>
                <span v-if="l.latencyMs != null" class="cell-mut">{{ l.latencyMs }} ms</span>
                <span v-if="l.endpoint" class="cell-mut">{{ l.endpoint }}</span>
              </div>
              <div v-if="l.errorMessage" class="cell-mut" style="margin-top:4px">{{ l.errorCode }} — {{ l.errorMessage }}</div>
            </div>
          </div>
        </div>
      </template>
    </div>

    <!-- ── Deliveries drawer ─────────────────────────────────────────────────── -->
    <div class="drawer-scrim" :class="{ open: !!deliveriesTarget }" @click="closeDeliveries" />
    <div class="drawer" :class="{ open: !!deliveriesTarget }">
      <template v-if="deliveriesTarget">
        <div class="drawer-head">
          <div>
            <h3 style="font-size:18px;margin:0">Deliveries</h3>
            <p class="muted" style="font-size:12.5px;margin:3px 0 0">{{ deliveriesTarget.name }}</p>
          </div>
          <button class="icon-btn" @click="closeDeliveries"><AppIcon name="x" /></button>
        </div>
        <div class="drawer-body">
          <div v-if="deliveriesLoading" class="center" style="padding:40px 0;flex-direction:column;gap:12px">
            <div class="spinner" />
          </div>
          <div v-else-if="deliveries.length === 0" class="muted" style="font-size:13px">No deliveries yet.</div>
          <div v-else class="log-list">
            <div v-for="d in deliveries" :key="d.id" class="log-row">
              <div class="between">
                <span class="cell-strong" style="font-size:13px">{{ d.event }}</span>
                <AppBadge :status="DELIVERY_BADGE[d.status] || 'draft'" :text="d.status" :no-dot="true" />
              </div>
              <div class="center" style="gap:8px;margin-top:4px;flex-wrap:wrap">
                <span class="cell-mut">attempt {{ d.attempts }}/{{ d.maxAttempts }}</span>
                <span v-if="d.responseCode" class="cell-mut">HTTP {{ d.responseCode }}</span>
                <span v-if="d.durationMs != null" class="cell-mut">{{ d.durationMs }} ms</span>
                <span v-if="d.nextRetryAt" class="cell-mut">next retry {{ shortDate(d.nextRetryAt) }}</span>
              </div>
              <div v-if="d.error" class="cell-mut" style="margin-top:4px">{{ d.error }}</div>
              <button
                class="btn btn-ghost btn-xs" style="margin-top:8px"
                :disabled="busy === `dl:${d.id}`" @click="retryDelivery(d)"
              >
                {{ busy === `dl:${d.id}` ? 'Retrying…' : 'Retry now' }}
              </button>
            </div>
          </div>
        </div>
      </template>
    </div>

    <!-- ── Toast ─────────────────────────────────────────────────────────────── -->
    <Teleport to="body">
      <Transition name="adm-toast">
        <div v-if="toast.visible" class="adm-toast" :class="{ err: toast.kind === 'err' }">
          <AppIcon :name="toast.kind === 'err' ? 'x' : 'check'" :size="15" />
          <span>{{ toast.text }}</span>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.spinner {
  width: 34px; height: 34px; border: 3px solid var(--border);
  border-top-color: var(--accent); border-radius: 50%;
  animation: spin .7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg) } }

.env-pill {
  display: inline-flex; align-items: center; padding: 5px 12px;
  border-radius: 20px; background: var(--surface-3); color: var(--ink-2);
  font-size: 11px; font-weight: 800; letter-spacing: .06em;
}

.toolbar {
  display: flex; align-items: center; justify-content: space-between;
  gap: 12px; flex-wrap: wrap; margin-bottom: 16px;
}

.field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
.field label { font-size: 12.5px; font-weight: 600; color: var(--ink-2); }
.field .req {
  font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em;
  color: var(--accent); background: var(--green-50); padding: 1px 6px; border-radius: 5px; margin-left: 4px;
}
.field .opt { font-size: 11px; color: var(--muted-2); font-weight: 500; margin-left: 4px; }

.hint {
  display: flex; flex-direction: column; gap: 6px; padding: 11px 14px;
  border-radius: var(--r-lg); font-size: 12.5px; line-height: 1.55;
}
.hint.warn { background: #fffbeb; border: 1px solid #fde68a; color: #92400e; }
.hint.ok   { background: #f0fdf4; border: 1px solid #bbf7d0; color: #15803d; }
.hint code, .hint .secret {
  font-family: ui-monospace, 'SF Mono', Menlo, monospace; font-size: 11.5px;
  background: rgba(0, 0, 0, .06); padding: 2px 6px; border-radius: 5px; word-break: break-all;
}

.events-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 6px; max-height: 190px; overflow-y: auto;
  border: 1px solid var(--border); border-radius: var(--r-sm); padding: 10px;
}
.ev { display: flex; align-items: center; gap: 7px; font-size: 12.5px; color: var(--ink-2); cursor: pointer; }
.ev input { accent-color: var(--accent); }

.code-block { margin-bottom: 12px; }
.code-label {
  font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em;
  color: var(--muted-2); margin-bottom: 5px;
}
.code-block pre {
  margin: 0; padding: 12px 14px; border-radius: var(--r-sm);
  background: var(--surface-2); border: 1px solid var(--border-3);
  font-family: ui-monospace, 'SF Mono', Menlo, monospace; font-size: 11.5px;
  color: var(--ink-2); max-height: 220px; overflow: auto; white-space: pre-wrap; word-break: break-word;
}

.log-list { display: flex; flex-direction: column; gap: 10px; }
.log-row {
  padding: 12px 14px; border: 1px solid var(--border-3); border-radius: var(--r-lg);
  background: var(--surface-2);
}

.adm-toast {
  position: fixed; left: 50%; bottom: 30px; z-index: 120; transform: translateX(-50%);
  display: flex; align-items: center; gap: 9px; padding: 12px 18px; border-radius: 12px;
  background: #f0fdf4; border: 1px solid #bbf7d0; color: #15803d;
  box-shadow: var(--shadow-lg); font-size: 13.5px; font-weight: 600; max-width: 92vw;
}
.adm-toast.err { background: #fef2f2; border-color: #fecaca; color: #b91c1c; }
.adm-toast svg { flex: 0 0 15px; }

.adm-toast-enter-active { transition: opacity .22s, transform .22s; }
.adm-toast-leave-active { transition: opacity .18s, transform .18s; }
.adm-toast-enter-from { opacity: 0; transform: translateX(-50%) translateY(12px); }
.adm-toast-leave-to   { opacity: 0; transform: translateX(-50%) translateY(8px); }

@media (max-width: 900px) {
  .toolbar { flex-direction: column; align-items: stretch; }
}
</style>
