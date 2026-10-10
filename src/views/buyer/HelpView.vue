<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useRouter } from 'vue-router'
import { supportService } from '@/services/support'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import AppIcon from '@/components/AppIcon.vue'
import AppTile from '@/components/AppTile.vue'

const router = useRouter()
const search = ref('')
const openId = ref<number | null>(0)

// Curated help content for the KINTA marketplace.
const faqs = [
  { q: 'How does buyer protection (escrow) work?', a: 'When you pay, your money is held safely in KINTA escrow — the seller is only paid after your order is delivered and confirmed. If something goes wrong, you can open a dispute and we’ll review it before any funds are released.' },
  { q: 'What payment methods can I use?', a: 'You can pay with a card via Paystack at checkout, or use your KINTA wallet balance. Wallet payments are instant; card payments are processed securely and your order is confirmed once payment succeeds.' },
  { q: 'How do I track my order?', a: 'Go to Orders in the sidebar to see every order and its live status — from Paid to Packed, Shipped, and Delivered. You’ll also get a notification each time the status changes.' },
  { q: 'How long does delivery take?', a: 'Delivery time depends on the seller and your location. Once a seller ships your order, a rider picks it up and delivers it. You can follow progress under Orders.' },
  { q: 'Can I get a refund?', a: 'Yes. If your order hasn’t been delivered or there’s an issue, open a dispute from the order or message support. Because funds are held in escrow until delivery, eligible refunds are returned to your wallet.' },
  { q: 'What is the KINTA wallet?', a: 'Your wallet holds your KINTA balance. You can pay for orders with it, receive refunds into it, and earn referral rewards. Find it under Wallet in the sidebar.' },
  { q: 'How does Refer & Earn work?', a: 'Invite friends with your referral link. When they shop, you earn a percentage of their orders as wallet credit — up to 5%. Check the Refer & Earn card for your link.' },
  { q: 'How do I buy from China?', a: 'Use the “Buy from China” option on the home page to source and import products. Sellers can match you with suppliers, and your purchase is still protected by escrow.' },
  { q: 'How do I change my delivery address?', a: 'Open Addresses in the sidebar to add, edit, or set a default delivery address. You can save several and pick one at checkout.' },
  { q: 'Is my payment information secure?', a: 'Yes. Card payments are handled by Paystack — KINTA never stores your full card details. All money movement is logged and protected by escrow.' },
]

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return faqs
  return faqs.filter((f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q))
})
function toggle(i: number) { openId.value = openId.value === i ? null : i }

/* ── Contact support ───────────────────────────────────────── */
const showContact = ref(false)
const sending = ref(false)
const form = reactive({ subject: '', message: '' })

function openContact() { form.subject = ''; form.message = ''; showContact.value = true }
async function submit() {
  if (!form.subject.trim() || !form.message.trim()) return toast.error('Subject and message are required')
  sending.value = true
  try {
    await supportService.createTicket({ subject: form.subject.trim(), category: 'HELP', message: form.message.trim() })
    toast.success('Message sent — we’ll reply in Messages')
    showContact.value = false
    router.push('/buyer/messages')
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { sending.value = false }
}
</script>

<template>
  <div class="view-anim">
    <div style="margin-bottom:20px">
      <h2 style="margin:0;font-size:22px;font-weight:800">Help & Support</h2>
      <p class="muted" style="margin:2px 0 0;font-size:13px">Find answers fast or reach our team</p>
    </div>

    <!-- Quick contact tiles -->
    <div class="grid" style="grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:var(--gap)">
      <button class="card card-pad help-tile" @click="openContact">
        <AppTile icon="chat" tint="green" :size="42" :radius="14" />
        <div><div class="cell-strong">Message us</div><div class="cell-mut">Start a support conversation</div></div>
      </button>
      <button class="card card-pad help-tile" @click="router.push('/buyer/messages')">
        <AppTile icon="receipt" tint="blue" :size="42" :radius="14" />
        <div><div class="cell-strong">My conversations</div><div class="cell-mut">View past messages & replies</div></div>
      </button>
      <button class="card card-pad help-tile" @click="router.push('/buyer/orders')">
        <AppTile icon="box" tint="gold" :size="42" :radius="14" />
        <div><div class="cell-strong">Track an order</div><div class="cell-mut">See live order status</div></div>
      </button>
    </div>

    <!-- FAQ -->
    <div class="card card-pad">
      <div class="between" style="margin-bottom:16px;flex-wrap:wrap;gap:12px">
        <h3 style="margin:0;font-size:17px;font-weight:800">Frequently asked questions</h3>
        <div class="search" style="min-width:240px"><AppIcon name="search" :size="17" /><input v-model="search" placeholder="Search help…" /></div>
      </div>

      <div v-if="!filtered.length" class="muted" style="text-align:center;padding:32px">
        No answers match “{{ search }}”. <button class="link" @click="openContact">Message support</button> instead.
      </div>

      <div v-for="(f, i) in filtered" :key="i" class="faq">
        <button class="faq-q" @click="toggle(i)">
          <span>{{ f.q }}</span>
          <AppIcon :name="openId === i ? 'chevDown' : 'chevR'" :size="16" style="color:var(--muted);flex:0 0 auto" />
        </button>
        <div v-if="openId === i" class="faq-a">{{ f.a }}</div>
      </div>
    </div>

    <!-- Still need help -->
    <div class="card card-pad" style="margin-top:var(--gap);display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap">
      <div>
        <div class="cell-strong" style="font-size:15px">Still need help?</div>
        <div class="muted" style="font-size:13px;margin-top:2px">Our support team usually replies within a few hours.</div>
      </div>
      <button class="btn btn-primary" @click="openContact"><AppIcon name="chat" :size="16" /> Contact support</button>
    </div>

    <!-- Contact modal -->
    <Teleport to="body">
    <div v-if="showContact" class="hp-overlay" @click.self="showContact = false">
      <div class="hp-modal">
        <h3 style="margin:0 0 14px">Contact support</h3>
        <div class="hp-fg"><label>Subject</label><input v-model="form.subject" class="form-input" placeholder="e.g. Issue with my order" /></div>
        <div class="hp-fg"><label>Message</label><textarea v-model="form.message" rows="4" class="form-input" placeholder="Tell us what’s going on…" /></div>
        <div class="center" style="gap:10px;justify-content:flex-end;margin-top:6px">
          <button class="btn btn-ghost" @click="showContact = false">Cancel</button>
          <button class="btn btn-primary" :disabled="sending" @click="submit">{{ sending ? 'Sending…' : 'Send message' }}</button>
        </div>
      </div>
    </div>
    </Teleport>
  </div>
</template>

<style scoped>
.help-tile { display: flex; align-items: center; gap: 12px; text-align: left; cursor: pointer; border: 1px solid var(--border); transition: border-color .15s, box-shadow .15s; }
.help-tile:hover { border-color: var(--accent); box-shadow: 0 6px 20px rgba(0,0,0,.06); }
.faq { border-bottom: 1px solid var(--border-2); }
.faq-q { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 15px 2px; background: none; border: none; cursor: pointer; font-size: 14.5px; font-weight: 600; color: var(--ink); text-align: left; }
.faq-a { padding: 0 2px 16px; font-size: 13.5px; line-height: 1.65; color: var(--muted); max-width: 760px; }
.hp-overlay { position: fixed; inset: 0; background: rgba(15,23,42,.45); display: grid; place-items: center; z-index: 1000; padding: 20px; }
.hp-modal { background: #fff; border-radius: 16px; padding: 24px; width: 100%; max-width: 480px; box-shadow: 0 20px 60px rgba(0,0,0,.25); }
.hp-fg { margin-bottom: 14px; display: flex; flex-direction: column; gap: 6px; }
.hp-fg label { font-size: 13px; font-weight: 600; color: var(--ink-2, #475569); }
.form-input { width: 100%; padding: 11px 13px; border: 1px solid var(--border); border-radius: 10px; font-family: inherit; font-size: 14px; color: var(--ink); outline: none; box-sizing: border-box; resize: vertical; }
</style>
