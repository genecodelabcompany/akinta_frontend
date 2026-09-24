<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import api from '@/services/api'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'

// ─── Types ────────────────────────────────────────────────────────────────────
interface Ticket {
  id: string
  subject: string
  status: string
  createdAt: string
  messages?: { body: string; createdAt: string; sender?: any }[]
}

// ─── Tickets list ─────────────────────────────────────────────────────────────
const tickets  = ref<Ticket[]>([])
const loading  = ref(true)
const selected = ref<Ticket | null>(null)

onMounted(async () => {
  try {
    const { data } = await api.get('/support/tickets/me')
    tickets.value = data.data ?? []
  } finally {
    loading.value = false
  }
})

async function openTicket(t: Ticket) {
  try {
    const { data } = await api.get(`/support/tickets/${t.id}`)
    selected.value = data.data ?? t
  } catch {
    selected.value = t
  }
}

// ─── New ticket form ─────────────────────────────────────────────────────────
const showForm  = ref(false)
const sending   = ref(false)
const formDone  = ref(false)
const formError = ref('')

const CATEGORIES = ['Order issue', 'Payment problem', 'Delivery concern', 'Account help', 'Product question', 'Other']

const form = reactive({ subject: '', category: '', message: '' })

async function submitTicket() {
  if (!form.subject || !form.message) {
    formError.value = 'Subject and message are required.'
    return
  }
  sending.value  = true
  formError.value = ''
  try {
    const { data } = await api.post('/support/tickets', {
      subject:  form.subject,
      category: form.category || undefined,
      message:  form.message,
    })
    tickets.value.unshift(data.data)
    form.subject = ''; form.category = ''; form.message = ''
    showForm.value = false
    formDone.value = true
    setTimeout(() => { formDone.value = false }, 4000)
  } catch (e: any) {
    formError.value = e?.response?.data?.message ?? 'Failed to submit. Try again.'
  } finally {
    sending.value = false
  }
}

// ─── Reply ────────────────────────────────────────────────────────────────────
const replyText   = ref('')
const replySaving = ref(false)

async function sendReply() {
  if (!replyText.value.trim() || !selected.value) return
  replySaving.value = true
  try {
    const { data } = await api.post(`/support/tickets/${selected.value.id}/messages`, { body: replyText.value })
    if (!selected.value.messages) selected.value.messages = []
    selected.value.messages.push(data.data)
    replyText.value = ''
  } finally {
    replySaving.value = false
  }
}

// ─── Status helpers ───────────────────────────────────────────────────────────
const STATUS_COLOR: Record<string, string> = {
  OPEN: '#1d4ed8', IN_PROGRESS: '#0f766e', WAITING_CUSTOMER: '#b45309',
  RESOLVED: '#15803d', CLOSED: '#64748b',
}
const STATUS_BG: Record<string, string> = {
  OPEN: '#dbeafe', IN_PROGRESS: '#ccfbf1', WAITING_CUSTOMER: '#fef9c3',
  RESOLVED: '#dcfce7', CLOSED: '#f1f5f9',
}

function fmtDate(d: string) {
  try { return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' }) }
  catch { return d }
}

// ─── FAQ ──────────────────────────────────────────────────────────────────────
const faqs = [
  { q: 'How does escrow payment work?',     a: 'Your payment is held securely by KINTA until you confirm delivery. The seller only receives funds after you mark the order as delivered.' },
  { q: 'How do I track my order?',          a: 'Go to Orders → select your order → tap "Track". You\'ll see real-time rider location and status updates.' },
  { q: 'Can I get a refund?',               a: 'Yes. If your item doesn\'t arrive or is not as described, open a dispute within 48 hours of the delivery window. KINTA will review and process a refund if eligible.' },
  { q: 'How do I become a seller?',         a: 'Sign up, choose the Seller role, complete your store profile and KYC, then start listing products. Approval usually takes under 24 hours.' },
  { q: 'What payment methods are supported?', a: 'Mobile Money (MTN, Vodafone, AirtelTigo), Visa/Mastercard debit cards, and bank transfers. More methods coming soon.' },
]
const openFaq = ref<number | null>(null)
</script>

<template>
  <div class="view-anim">

    <!-- Success toast -->
    <div v-if="formDone" class="hp-toast">
      <AppIcon name="check" :size="15" /> Ticket submitted! We'll respond within 24 hours.
    </div>

    <div class="hp-layout">

      <!-- ── Left: tickets + new ticket ──────────────────────────────────── -->
      <div class="hp-left">

        <!-- Header -->
        <div class="between" style="margin-bottom:18px">
          <div>
            <h2 style="font-size:20px;font-weight:800;margin:0 0 3px">Help & Support</h2>
            <p style="font-size:13px;color:var(--muted);margin:0">We're here to help</p>
          </div>
          <button class="btn btn-primary btn-sm" @click="showForm = !showForm">
            <AppIcon name="plus" :size="14" />
            New ticket
          </button>
        </div>

        <!-- New ticket form -->
        <div v-if="showForm" class="card card-pad hp-form">
          <h4 style="font-size:15px;font-weight:700;margin:0 0 16px">Open a support ticket</h4>

          <div class="hp-field">
            <label>Subject <span class="hp-req">*</span></label>
            <input v-model="form.subject" placeholder="e.g. My order hasn't arrived" />
          </div>

          <div class="hp-field">
            <label>Category <span class="hp-opt">(optional)</span></label>
            <select v-model="form.category">
              <option value="">Select a category</option>
              <option v-for="c in CATEGORIES" :key="c" :value="c">{{ c }}</option>
            </select>
          </div>

          <div class="hp-field">
            <label>Message <span class="hp-req">*</span></label>
            <textarea
              v-model="form.message"
              rows="4"
              placeholder="Describe your issue in detail…"
            />
          </div>

          <div v-if="formError" class="hp-alert hp-alert-err">
            <AppIcon name="x" :size="13" /> {{ formError }}
          </div>

          <div class="center gap10" style="margin-top:16px;justify-content:flex-end">
            <button class="btn btn-ghost btn-sm" @click="showForm = false">Cancel</button>
            <button class="btn btn-primary btn-sm" :disabled="sending" @click="submitTicket">
              <span v-if="sending" class="hp-spin" />
              <AppIcon v-else name="send" :size="13" />
              {{ sending ? 'Sending…' : 'Submit ticket' }}
            </button>
          </div>
        </div>

        <!-- Ticket list -->
        <div v-if="loading" style="display:flex;flex-direction:column;gap:10px">
          <div v-for="i in 3" :key="i" class="hp-skeleton" />
        </div>

        <div v-else-if="tickets.length === 0 && !showForm" class="hp-empty">
          <AppTile icon="help" tint="blue" :size="52" :radius="14" />
          <p>No support tickets yet.<br />Open a ticket if you need help.</p>
        </div>

        <div v-else class="hp-ticket-list">
          <button
            v-for="t in tickets"
            :key="t.id"
            class="hp-ticket"
            :class="{ active: selected?.id === t.id }"
            @click="openTicket(t)"
          >
            <div class="between">
              <span class="hp-ticket-subject">{{ t.subject }}</span>
              <span
                class="hp-badge"
                :style="{ color: STATUS_COLOR[t.status] ?? '#64748b', background: STATUS_BG[t.status] ?? '#f1f5f9' }"
              >{{ t.status?.replace('_', ' ') }}</span>
            </div>
            <div class="hp-ticket-date">{{ fmtDate(t.createdAt) }}</div>
          </button>
        </div>

        <!-- FAQ -->
        <div style="margin-top:28px">
          <h3 style="font-size:16px;font-weight:700;margin:0 0 14px">Frequently asked questions</h3>
          <div class="hp-faq-list">
            <div
              v-for="(f, i) in faqs"
              :key="i"
              class="hp-faq-item"
            >
              <button class="hp-faq-q" @click="openFaq = openFaq === i ? null : i">
                <span>{{ f.q }}</span>
                <AppIcon :name="openFaq === i ? 'up' : 'chevDown'" :size="16" style="color:var(--muted);flex:0 0 16px" />
              </button>
              <div v-if="openFaq === i" class="hp-faq-a">{{ f.a }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- ── Right: ticket thread ─────────────────────────────────────────── -->
      <div v-if="selected" class="card hp-thread">
        <div class="hp-thread-head">
          <div>
            <div style="font-size:15px;font-weight:700;color:var(--ink)">{{ selected.subject }}</div>
            <span
              class="hp-badge"
              :style="{ color: STATUS_COLOR[selected.status] ?? '#64748b', background: STATUS_BG[selected.status] ?? '#f1f5f9' }"
            >{{ selected.status?.replace('_', ' ') }}</span>
          </div>
          <button class="icon-btn" @click="selected = null"><AppIcon name="x" /></button>
        </div>

        <div class="hp-thread-body">
          <div
            v-for="(m, i) in (selected.messages ?? [])"
            :key="i"
            class="hp-msg"
            :class="m.sender ? 'support' : 'me'"
          >
            <div class="hp-msg-bubble">{{ m.body }}</div>
            <div class="hp-msg-time">{{ fmtDate(m.createdAt) }}</div>
          </div>

          <div v-if="!selected.messages?.length" class="hp-empty" style="padding:20px 0">
            <AppIcon name="whatsapp" :size="28" style="color:var(--muted-2)" />
            <p style="font-size:13px">No messages yet. Our team will respond shortly.</p>
          </div>
        </div>

        <!-- Reply box -->
        <div class="hp-reply-bar">
          <input
            v-model="replyText"
            class="hp-reply-input"
            placeholder="Type a reply…"
            @keyup.enter="sendReply"
          />
          <button
            class="hp-send-btn"
            :disabled="!replyText.trim() || replySaving"
            @click="sendReply"
          >
            <AppIcon name="send" :size="15" />
          </button>
        </div>
      </div>

    </div>
  </div>
</template>

<style scoped>
.hp-layout { display: grid; grid-template-columns: 1fr 380px; gap: 20px; align-items: start; }

/* ── Left panel ────────────────────────────────────────────────────────────── */
.hp-ticket-list { display: flex; flex-direction: column; gap: 8px; }

.hp-ticket {
  width: 100%; text-align: left; background: var(--surface);
  border: 1.5px solid var(--border); border-radius: var(--r-lg);
  padding: 13px 16px; cursor: pointer;
  transition: border-color var(--t-fast), background var(--t-fast);
}
.hp-ticket:hover { border-color: var(--accent); background: var(--green-50); }
.hp-ticket.active { border-color: var(--accent); background: var(--green-50); }

.hp-ticket-subject { font-size: 13.5px; font-weight: 600; color: var(--ink); }
.hp-ticket-date { font-size: 12px; color: var(--muted-2); margin-top: 4px; }

.hp-badge {
  font-size: 11px; font-weight: 700;
  padding: 3px 9px; border-radius: 20px; white-space: nowrap;
}

.hp-empty {
  display: flex; flex-direction: column; align-items: center; gap: 10px;
  padding: 40px 20px; text-align: center; color: var(--muted);
}
.hp-empty p { font-size: 13.5px; line-height: 1.6; margin: 0; }

.hp-skeleton {
  height: 60px; border-radius: var(--r-lg);
  background: linear-gradient(90deg, var(--surface-2) 25%, var(--surface-3) 50%, var(--surface-2) 75%);
  background-size: 200% 100%; animation: shimmer 1.4s infinite;
}
@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

/* ── Form ────────────────────────────────────────────────────────────────── */
.hp-form { margin-bottom: 16px; }
.hp-field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
.hp-field label { font-size: 13px; font-weight: 600; color: var(--ink-2); }

.hp-field input,
.hp-field select,
.hp-field textarea {
  border: 1.5px solid var(--border); border-radius: 10px;
  padding: 10px 14px; font-size: 14px; color: var(--ink);
  background: var(--bg); font-family: inherit; outline: none;
  transition: border-color var(--t-fast), box-shadow var(--t-fast);
  resize: vertical;
}
.hp-field input { height: 42px; }
.hp-field input:focus,
.hp-field select:focus,
.hp-field textarea:focus { border-color: var(--accent); box-shadow: var(--shadow-focus); }
.hp-field input::placeholder,
.hp-field textarea::placeholder { color: var(--muted-2); }

.hp-req { color: var(--danger); }
.hp-opt { color: var(--muted-2); font-weight: 400; font-size: 12px; }

.hp-alert { display: flex; align-items: center; gap: 7px; font-size: 13px; padding: 10px 14px; border-radius: 10px; }
.hp-alert-err { background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; }

/* ── FAQ ────────────────────────────────────────────────────────────────── */
.hp-faq-list { display: flex; flex-direction: column; gap: 0; border: 1px solid var(--border); border-radius: var(--r-lg); overflow: hidden; }
.hp-faq-item { border-bottom: 1px solid var(--border-3); }
.hp-faq-item:last-child { border-bottom: none; }
.hp-faq-q {
  width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 12px;
  background: none; border: none; padding: 14px 16px; cursor: pointer;
  font-size: 14px; font-weight: 600; color: var(--ink); text-align: left;
  transition: background var(--t-fast);
}
.hp-faq-q:hover { background: var(--surface-2); }
.hp-faq-a { padding: 0 16px 14px; font-size: 13.5px; color: var(--muted); line-height: 1.65; }

/* ── Thread panel ───────────────────────────────────────────────────────── */
.hp-thread { display: flex; flex-direction: column; height: 520px; overflow: hidden; }
.hp-thread-head {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
  padding: 16px 20px; border-bottom: 1px solid var(--border); flex: 0 0 auto;
}
.hp-thread-body { flex: 1; overflow-y: auto; padding: 16px 20px; display: flex; flex-direction: column; gap: 10px; }

.hp-msg { display: flex; flex-direction: column; }
.hp-msg.me { align-items: flex-end; }
.hp-msg.support { align-items: flex-start; }

.hp-msg-bubble {
  max-width: 80%; padding: 9px 14px; border-radius: 14px;
  font-size: 13.5px; line-height: 1.55; word-break: break-word;
}
.hp-msg.me .hp-msg-bubble { background: var(--accent); color: #fff; border-bottom-right-radius: 4px; }
.hp-msg.support .hp-msg-bubble { background: var(--surface-2); color: var(--ink); border-bottom-left-radius: 4px; }

.hp-msg-time { font-size: 11px; color: var(--muted-2); margin-top: 3px; padding: 0 2px; }

.hp-reply-bar {
  display: flex; align-items: center; gap: 8px;
  padding: 12px 16px; border-top: 1px solid var(--border); flex: 0 0 auto;
}
.hp-reply-input {
  flex: 1; height: 38px; border: 1.5px solid var(--border); border-radius: 10px;
  padding: 0 12px; font-size: 14px; color: var(--ink); background: var(--bg);
  font-family: inherit; outline: none;
  transition: border-color var(--t-fast);
}
.hp-reply-input:focus { border-color: var(--accent); }

.hp-send-btn {
  width: 36px; height: 36px; border-radius: 9px; border: none; cursor: pointer;
  background: var(--accent); color: #fff; display: grid; place-items: center;
  transition: background var(--t-fast); flex: 0 0 36px;
}
.hp-send-btn:hover:not(:disabled) { background: var(--green-700); }
.hp-send-btn:disabled { opacity: .4; cursor: default; }

/* ── Toast ─────────────────────────────────────────────────────────────── */
.hp-toast {
  display: flex; align-items: center; gap: 8px;
  background: #f0fdf4; border: 1px solid #bbf7d0; color: #15803d;
  font-size: 13.5px; font-weight: 600; padding: 11px 16px; border-radius: 10px;
  margin-bottom: 16px;
}

/* ── Spinner ───────────────────────────────────────────────────────────── */
.hp-spin {
  width: 13px; height: 13px; border-radius: 50%;
  border: 2px solid rgba(255,255,255,.35); border-top-color: #fff;
  animation: spin .6s linear infinite; flex: 0 0 13px;
}
@keyframes spin { to { transform: rotate(360deg); } }

@media (max-width: 860px) {
  .hp-layout { grid-template-columns: 1fr; }
  .hp-thread { height: 400px; }
}
</style>
