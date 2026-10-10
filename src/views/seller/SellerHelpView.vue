<script setup lang="ts">
import { ref, reactive, computed, onMounted, nextTick } from 'vue'
import { supportService } from '@/services/support'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import PageHead from '@/components/PageHead.vue'
import AppIcon from '@/components/AppIcon.vue'

const search = ref('')
const openId = ref<number | null>(0)

const faqs = [
  { q: 'How and when do I get paid?', a: 'When a buyer pays, the money is held in KINTA escrow. After the order is delivered and confirmed, your share (sale minus commission) is released to your seller wallet. Withdraw it to your bank or mobile money from Payments & Wallet.' },
  { q: 'How does escrow protect me?', a: 'Escrow guarantees the buyer has already paid before you ship — so you never ship to a non-paying customer. Funds are released to you on delivery. Disputes are reviewed by KINTA before any refund.' },
  { q: 'How do I add and manage products?', a: 'Go to Products → Add product. Set name, price, stock and images. Your plan limits how many products you can list (Free = 10, Starter = 100, Pro = 1,000, Enterprise = unlimited).' },
  { q: 'How do I fulfil an order?', a: 'Paid orders appear in Shipping & Delivery. Mark each Packed, then Shipped — a rider then picks it up and delivers. Escrow releases your payout once delivery is confirmed.' },
  { q: 'What is KYC and why is it required?', a: 'KYC verifies your identity for compliance and payouts. Submit your ID and business details; once approved your store goes live and you can receive payouts.' },
  { q: 'How does the WhatsApp Store work?', a: 'Connect your WhatsApp number to sell in chat — share your catalog, send broadcasts, and use auto-replies. Manage it under WhatsApp Store.' },
  { q: 'How do I upgrade my plan?', a: 'Go to Subscription and choose a plan. Higher tiers unlock more products, AI requests, sourcing requests, staff accounts and advanced analytics.' },
  { q: 'How does Sourcing from China work?', a: 'Upload a product photo under Sourcing from China and we match you with wholesale suppliers (Alibaba/1688) with prices and MOQs — great for importing stock.' },
  { q: 'What commission does KINTA take?', a: 'A small commission is deducted from each sale (shown on your transactions). The rest is released to your wallet on delivery. Your exact rate is on your seller profile.' },
]

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return faqs
  return faqs.filter((f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q))
})
function toggle(i: number) { openId.value = openId.value === i ? null : i }

/* ── Conversations ─────────────────────────────────────────── */
const tickets = ref<any[]>([])
const loadingT = ref(false)
async function loadTickets() {
  loadingT.value = true
  try { tickets.value = (await supportService.myTickets()) || [] }
  catch { tickets.value = [] }
  finally { loadingT.value = false }
}
onMounted(loadTickets)

const active = ref<any>(null)
const draft = ref('')
const sending = ref(false)
const threadEl = ref<HTMLElement | null>(null)
const fmtTime = (d: string) => new Date(d).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
const mine = (m: any) => m.senderRole === 'CUSTOMER'

async function openThread(id: string) {
  try { active.value = await supportService.getTicket(id); await nextTick(); if (threadEl.value) threadEl.value.scrollTop = threadEl.value.scrollHeight }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
}
async function reply() {
  const body = draft.value.trim()
  if (!body || !active.value) return
  sending.value = true
  try {
    await supportService.sendMessage(active.value.id, body)
    draft.value = ''
    active.value = await supportService.getTicket(active.value.id)
    await loadTickets()
    await nextTick(); if (threadEl.value) threadEl.value.scrollTop = threadEl.value.scrollHeight
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { sending.value = false }
}

/* ── Contact ───────────────────────────────────────────────── */
const showContact = ref(false)
const creating = ref(false)
const form = reactive({ subject: '', message: '' })
function openContact() { form.subject = ''; form.message = ''; showContact.value = true }
async function submit() {
  if (!form.subject.trim() || !form.message.trim()) return toast.error('Subject and message are required')
  creating.value = true
  try {
    const t = await supportService.createTicket({ subject: form.subject.trim(), category: 'SELLER', message: form.message.trim() })
    toast.success('Message sent to support')
    showContact.value = false
    await loadTickets()
    await openThread(t.id)
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { creating.value = false }
}
</script>

<template>
  <div class="view-anim">
    <PageHead title="Help & Support" sub="Answers for sellers, plus a direct line to our team">
      <button class="btn btn-primary" @click="openContact"><AppIcon name="chat" :size="16" /> Contact support</button>
    </PageHead>

    <div class="grid" style="grid-template-columns:1.4fr 1fr;align-items:start;gap:var(--gap)">
      <!-- FAQ -->
      <div class="card card-pad">
        <div class="between" style="margin-bottom:16px;flex-wrap:wrap;gap:12px">
          <h3 style="margin:0;font-size:17px;font-weight:800">Seller FAQ</h3>
          <div class="search" style="min-width:220px"><AppIcon name="search" :size="17" /><input v-model="search" placeholder="Search help…" /></div>
        </div>
        <div v-if="!filtered.length" class="muted" style="text-align:center;padding:28px">
          No answers match “{{ search }}”. <button class="link" @click="openContact">Message support</button>.
        </div>
        <div v-for="(f, i) in filtered" :key="i" class="faq">
          <button class="faq-q" @click="toggle(i)">
            <span>{{ f.q }}</span>
            <AppIcon :name="openId === i ? 'chevDown' : 'chevR'" :size="16" style="color:var(--muted);flex:0 0 auto" />
          </button>
          <div v-if="openId === i" class="faq-a">{{ f.a }}</div>
        </div>
      </div>

      <!-- Conversations -->
      <div class="card card-pad">
        <div class="between" style="margin-bottom:14px"><h3 style="margin:0;font-size:17px;font-weight:800">Your conversations</h3></div>
        <div v-if="loadingT" class="muted" style="padding:20px;text-align:center">Loading…</div>
        <div v-else-if="!tickets.length" style="text-align:center;padding:28px 12px">
          <AppIcon name="chat" :size="34" style="color:var(--muted);margin-bottom:8px" />
          <p class="muted" style="margin:0;font-size:13px">No conversations yet. Reach out with “Contact support”.</p>
        </div>
        <button v-for="t in tickets" :key="t.id" class="conv-item" @click="openThread(t.id)">
          <div style="flex:1;min-width:0">
            <div class="cell-strong" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{ t.subject }}</div>
            <div class="cell-mut" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{ t.messages?.[0]?.body }}</div>
          </div>
          <AppIcon name="chevR" :size="15" style="color:var(--muted)" />
        </button>
      </div>
    </div>

    <!-- Thread modal -->
    <Teleport to="body">
    <div v-if="active" class="hp-overlay" @click.self="active = null">
      <div class="hp-thread">
        <div class="hp-head"><div class="cell-strong">{{ active.subject }}</div><button class="icon-btn" @click="active = null"><AppIcon name="x" :size="18" /></button></div>
        <div ref="threadEl" class="hp-body">
          <div v-for="m in active.messages" :key="m.id" :class="['bubble-row', mine(m) ? 'me' : 'them']">
            <div class="bubble"><div class="bubble-meta">{{ mine(m) ? 'You' : 'KINTA Support' }} · {{ fmtTime(m.createdAt) }}</div>{{ m.body }}</div>
          </div>
        </div>
        <form class="hp-composer" @submit.prevent="reply">
          <input v-model="draft" placeholder="Type a message…" />
          <button class="btn btn-primary" :disabled="sending || !draft.trim()">{{ sending ? '…' : 'Send' }}</button>
        </form>
      </div>
    </div>
    </Teleport>

    <!-- Contact modal -->
    <Teleport to="body">
    <div v-if="showContact" class="hp-overlay" @click.self="showContact = false">
      <div class="hp-modal">
        <h3 style="margin:0 0 14px">Contact support</h3>
        <div class="hp-fg"><label>Subject</label><input v-model="form.subject" class="form-input" placeholder="e.g. Payout not received" /></div>
        <div class="hp-fg"><label>Message</label><textarea v-model="form.message" rows="4" class="form-input" placeholder="Describe your issue…" /></div>
        <div class="center" style="gap:10px;justify-content:flex-end;margin-top:6px">
          <button class="btn btn-ghost" @click="showContact = false">Cancel</button>
          <button class="btn btn-primary" :disabled="creating" @click="submit">{{ creating ? 'Sending…' : 'Send message' }}</button>
        </div>
      </div>
    </div>
    </Teleport>
  </div>
</template>

<style scoped>
.faq { border-bottom: 1px solid var(--border-2); }
.faq-q { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 15px 2px; background: none; border: none; cursor: pointer; font-size: 14.5px; font-weight: 600; color: var(--ink); text-align: left; }
.faq-a { padding: 0 2px 16px; font-size: 13.5px; line-height: 1.65; color: var(--muted); }
.conv-item { width: 100%; display: flex; align-items: center; gap: 10px; padding: 12px 10px; border: none; border-bottom: 1px solid var(--border-3); background: none; cursor: pointer; text-align: left; }
.conv-item:hover { background: var(--surface-2); }
.hp-overlay { position: fixed; inset: 0; background: rgba(15,23,42,.45); display: grid; place-items: center; z-index: 1000; padding: 20px; }
.hp-modal { background: #fff; border-radius: 16px; padding: 24px; width: 100%; max-width: 460px; box-shadow: 0 20px 60px rgba(0,0,0,.25); }
.hp-thread { background: #fff; border-radius: 16px; width: 100%; max-width: 540px; height: 70vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,.25); }
.hp-head { display: flex; align-items: center; justify-content: space-between; padding: 16px 18px; border-bottom: 1px solid var(--border-2); }
.hp-body { flex: 1; overflow-y: auto; padding: 18px; display: flex; flex-direction: column; gap: 10px; background: var(--surface-2); }
.bubble-row { display: flex; } .bubble-row.me { justify-content: flex-end; }
.bubble { max-width: 74%; padding: 9px 13px; border-radius: 14px; font-size: 14px; line-height: 1.45; }
.bubble-row.them .bubble { background: #fff; border: 1px solid var(--border); border-bottom-left-radius: 4px; }
.bubble-row.me .bubble { background: var(--accent); color: #fff; border-bottom-right-radius: 4px; }
.bubble-meta { font-size: 10.5px; opacity: .7; margin-bottom: 3px; }
.hp-composer { display: flex; gap: 10px; padding: 12px 14px; border-top: 1px solid var(--border-2); }
.hp-composer input { flex: 1; padding: 11px 14px; border: 1px solid var(--border); border-radius: 24px; outline: none; font-size: 14px; font-family: inherit; }
.hp-fg { margin-bottom: 14px; display: flex; flex-direction: column; gap: 6px; }
.hp-fg label { font-size: 13px; font-weight: 600; color: var(--ink-2, #475569); }
.form-input { width: 100%; padding: 11px 13px; border: 1px solid var(--border); border-radius: 10px; font-family: inherit; font-size: 14px; color: var(--ink); outline: none; box-sizing: border-box; resize: vertical; }
</style>
