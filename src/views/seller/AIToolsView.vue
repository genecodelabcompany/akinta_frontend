<script setup lang="ts">
import { ref, computed, nextTick, onMounted } from 'vue'
import AppTile from '@/components/AppTile.vue'
import AppIcon from '@/components/AppIcon.vue'
import PageHead from '@/components/PageHead.vue'
import AiMarkdown from '@/components/AiMarkdown.vue'
import CopyButton from '@/components/CopyButton.vue'
import { aiService, describeAiError, type AiProviderHealth } from '@/services/ai'

// ─── Tool catalogue ────────────────────────────────────────────────────────
const tools = [
  { id: 'description', t: 'Product description generator', d: 'Turn a product name into a polished, SEO-ready description.', icon: 'robot',    tint: 'violet' },
  { id: 'adcopy',      t: 'Ad copy generator',             d: 'Create scroll-stopping ad copy for WhatsApp, IG and TikTok.', icon: 'megaphone',tint: 'rose'   },
  { id: 'chat',        t: 'Sales assistant',               d: 'Ask anything about your store performance in plain language.', icon: 'sparkles', tint: 'green'  },
  { id: 'recommend',   t: 'Product recommendations',       d: 'Surface the right upsell for each customer automatically.',   icon: 'layers',   tint: 'blue'   },
  { id: 'trends',      t: 'Trend analyzer',                d: 'Spot rising categories and demand before competitors.',       icon: 'chart',    tint: 'gold'   },
  { id: 'pricing',     t: 'Pricing optimizer',             d: 'Suggest prices that maximise margin and conversion.',         icon: 'tag',      tint: 'teal'   },
]

const activeTool = ref('description')
const busy = ref(false)
const error = ref('')

/** Provider status so the page can explain *why* a tool is unavailable. */
const aiHealth = ref<AiProviderHealth | null>(null)
const aiHealthError = ref('')

async function loadAiHealth() {
  try {
    aiHealth.value = await aiService.getHealth()
    aiHealthError.value = ''
  } catch (e: any) {
    aiHealth.value = null
    aiHealthError.value = describeAiError(e).message
  }
}

onMounted(loadAiHealth)

function selectTool(id: string) {
  activeTool.value = id
  error.value = ''
}

const activeToolMeta = computed(() => tools.find(t => t.id === activeTool.value)!)

// ─── 1. Product description ────────────────────────────────────────────────
const descProduct = ref('')
const descAttributes = ref('')
const descTone = ref('professional')
const descOutput = ref('')

async function runDescription() {
  if (!descProduct.value.trim()) return
  busy.value = true
  error.value = ''
  descOutput.value = ''
  try {
    const text = await aiService.generateDescription(descProduct.value, descAttributes.value, descTone.value)
    typewriter(text, descOutput)
  } catch (e: any) {
    error.value = describeAiError(e).message
  } finally {
    busy.value = false
  }
}

// ─── 2. Ad copy ───────────────────────────────────────────────────────────
const adProduct = ref('')
const adPlatform = ref('Instagram')
const adAudience = ref('')
const adOutput = ref('')

async function runAdCopy() {
  if (!adProduct.value.trim()) return
  busy.value = true
  error.value = ''
  adOutput.value = ''
  try {
    const text = await aiService.generateAdCopy(adProduct.value, adPlatform.value, adAudience.value)
    typewriter(text, adOutput)
  } catch (e: any) {
    error.value = describeAiError(e).message
  } finally {
    busy.value = false
  }
}

// ─── 3. Sales assistant chat ──────────────────────────────────────────────
interface ChatMsg { role: 'user' | 'assistant'; text: string }
const chatMessages = ref<ChatMsg[]>([])
const chatInput = ref('')
const chatContainer = ref<HTMLElement | null>(null)

async function sendChat() {
  const msg = chatInput.value.trim()
  if (!msg || busy.value) return
  chatMessages.value.push({ role: 'user', text: msg })
  chatInput.value = ''
  busy.value = true
  error.value = ''

  await nextTick()
  scrollChat()

  try {
    // Pass full history so LLM has conversation context
    const history = chatMessages.value
      .slice(0, -1) // exclude the message we just pushed (it's the current user turn)
      .map(m => ({ role: m.role, content: m.text }))
    const reply = await aiService.chat(msg, history)
    chatMessages.value.push({ role: 'assistant', text: reply })
  } catch (e: any) {
    chatMessages.value.push({ role: 'assistant', text: '⚠️ ' + (e?.response?.data?.message ?? e?.message ?? 'Something went wrong.') })
  } finally {
    busy.value = false
    await nextTick()
    scrollChat()
  }
}

function scrollChat() {
  if (chatContainer.value) chatContainer.value.scrollTop = chatContainer.value.scrollHeight
}

function handleChatKey(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat() }
}

// ─── 4. Product recommendations ───────────────────────────────────────────
const recContext = ref('')
const recOutput = ref('')

async function runRecommendations() {
  if (!recContext.value.trim()) return
  busy.value = true
  error.value = ''
  recOutput.value = ''
  try {
    const text = await aiService.getRecommendations(recContext.value)
    typewriter(text, recOutput)
  } catch (e: any) {
    error.value = describeAiError(e).message
  } finally {
    busy.value = false
  }
}

// ─── 5. Trend analyzer ────────────────────────────────────────────────────
const trendCategory = ref('')
const trendOutput = ref('')

async function runTrends() {
  if (!trendCategory.value.trim()) return
  busy.value = true
  error.value = ''
  trendOutput.value = ''
  try {
    const text = await aiService.analyzeTrends(trendCategory.value)
    typewriter(text, trendOutput)
  } catch (e: any) {
    error.value = describeAiError(e).message
  } finally {
    busy.value = false
  }
}

// ─── 6. Pricing optimizer ─────────────────────────────────────────────────
const priceProduct = ref('')
const priceCost = ref<number | ''>('')
const priceCurrent = ref<number | ''>('')
const priceCurrency = ref('GHS')
const priceOutput = ref('')

async function runPricing() {
  if (!priceProduct.value.trim() || !priceCost.value || !priceCurrent.value) return
  busy.value = true
  error.value = ''
  priceOutput.value = ''
  try {
    const text = await aiService.optimizePricing(
      priceProduct.value,
      Number(priceCost.value),
      Number(priceCurrent.value),
      priceCurrency.value,
    )
    typewriter(text, priceOutput)
  } catch (e: any) {
    error.value = describeAiError(e).message
  } finally {
    busy.value = false
  }
}

// ─── Typewriter helper ────────────────────────────────────────────────────
function typewriter(text: string, target: { value: string }) {
  const str = typeof text === 'string' ? text : JSON.stringify(text, null, 2)
  let i = 0
  const id = setInterval(() => {
    i += 5
    target.value = str.slice(0, i)
    if (i >= str.length) clearInterval(id)
  }, 14)
}
</script>

<template>
  <div class="view-anim">
    <PageHead title="AI Tools" sub="Your built-in commerce co-pilot">
      <span class="badge b-escrow no-dot">
        <AppIcon name="sparkles" :size="14" /> Powered by KINTA AI
      </span>
    </PageHead>

    <!-- Tool grid -->
    <div class="grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:var(--gap)">
      <button
        v-for="tool in tools"
        :key="tool.id"
        class="card card-pad tool-card"
        :class="{ 'tool-card--active': activeTool === tool.id }"
        @click="selectTool(tool.id)"
      >
        <AppTile :icon="tool.icon" :tint="tool.tint" :size="46" :radius="13" />
        <div style="flex:1;text-align:left">
          <div style="font-weight:700;font-size:15px;color:var(--ink)">{{ tool.t }}</div>
          <div class="muted" style="font-size:13px;margin-top:4px;line-height:1.5">{{ tool.d }}</div>
        </div>
      </button>
    </div>

    <!-- Active tool panel -->
    <div class="card card-pad">
      <div class="card-head" style="margin-bottom:18px">
        <div style="display:flex;align-items:center;gap:10px">
          <AppTile :icon="activeToolMeta.icon" :tint="activeToolMeta.tint" :size="34" :radius="10" />
          <h3 style="margin:0">{{ activeToolMeta.t }}</h3>
        </div>
      </div>

      <!-- Error banner -->
      <div v-if="error" class="error-banner">
        <AppIcon name="alert" :size="15" /> {{ error }}
      </div>

      <!-- Provider problems only — the healthy state needs no banner. -->
      <div v-if="aiHealth && aiHealth.status === 'NOT_CONFIGURED'" class="error-banner">
        <AppIcon name="alert" :size="15" />
        AI is not configured on the server. An administrator must set OPENROUTER_API_KEY.
      </div>
      <div v-else-if="aiHealthError" class="error-banner">
        <AppIcon name="alert" :size="15" /> {{ aiHealthError }}
      </div>

      <!-- ── 1. Product description ── -->
      <div v-if="activeTool === 'description'" class="grid" style="grid-template-columns:1fr 1fr;gap:20px">
        <div style="display:flex;flex-direction:column;gap:14px">
          <div>
            <label class="field-label">Product name *</label>
            <input v-model="descProduct" class="field" placeholder="e.g. Classic Black T-Shirt" />
          </div>
          <div>
            <label class="field-label">Details / attributes</label>
            <textarea v-model="descAttributes" class="field" rows="3"
              placeholder="100% cotton, unisex, sizes XS-XXL, pre-shrunk…" />
          </div>
          <div>
            <label class="field-label">Tone</label>
            <select v-model="descTone" class="field">
              <option value="professional">Professional</option>
              <option value="casual">Casual &amp; friendly</option>
              <option value="enthusiastic">Enthusiastic</option>
              <option value="luxury">Luxury / premium</option>
            </select>
          </div>
          <button class="btn btn-primary" :disabled="busy || !descProduct.trim()" @click="runDescription">
            <AppIcon name="sparkles" :size="15" />
            {{ busy ? 'Generating…' : 'Generate description' }}
          </button>
        </div>
        <div>
          <label class="field-label">Generated description</label>
          <div class="output-box">
            <AiMarkdown v-if="descOutput" :text="descOutput" />
            <span v-else class="muted">Your AI-generated description will appear here…</span>
          </div>
          <CopyButton v-if="descOutput" :text="descOutput" style="margin-top:10px" />
        </div>
      </div>

      <!-- ── 2. Ad copy ── -->
      <div v-else-if="activeTool === 'adcopy'" class="grid" style="grid-template-columns:1fr 1fr;gap:20px">
        <div style="display:flex;flex-direction:column;gap:14px">
          <div>
            <label class="field-label">Product name *</label>
            <input v-model="adProduct" class="field" placeholder="e.g. Ankara Print Sneakers" />
          </div>
          <div>
            <label class="field-label">Platform</label>
            <select v-model="adPlatform" class="field">
              <option>Instagram</option>
              <option>Facebook</option>
              <option>TikTok</option>
              <option>Twitter</option>
              <option>WhatsApp</option>
            </select>
          </div>
          <div>
            <label class="field-label">Target audience (optional)</label>
            <input v-model="adAudience" class="field" placeholder="e.g. Women 18-35 in Accra" />
          </div>
          <button class="btn btn-primary" :disabled="busy || !adProduct.trim()" @click="runAdCopy">
            <AppIcon name="sparkles" :size="15" />
            {{ busy ? 'Generating…' : 'Generate ad copy' }}
          </button>
        </div>
        <div>
          <label class="field-label">Generated copy</label>
          <div class="output-box">
            <AiMarkdown v-if="adOutput" :text="adOutput" />
            <span v-else class="muted">Your ad copy will appear here…</span>
          </div>
          <CopyButton v-if="adOutput" :text="adOutput" style="margin-top:10px" />
        </div>
      </div>

      <!-- ── 3. Sales assistant chat ── -->
      <div v-else-if="activeTool === 'chat'" style="display:flex;flex-direction:column;gap:10px">
        <div ref="chatContainer" class="chat-box">
          <div v-if="chatMessages.length === 0" class="chat-empty">
            <AppIcon name="sparkles" :size="32" style="color:var(--accent);margin-bottom:10px" />
            <p style="margin:0;font-weight:600">Ask me anything about your store</p>
            <p class="muted" style="font-size:13px;margin-top:6px">
              Try: "What are my top selling products?" or "How is my revenue this month?"
            </p>
          </div>
          <template v-else>
            <div
              v-for="(msg, i) in chatMessages"
              :key="i"
              class="chat-bubble"
              :class="msg.role === 'user' ? 'chat-bubble--user' : 'chat-bubble--ai'"
            >
              <AiMarkdown v-if="msg.role !== 'user'" :text="msg.text" variant="chat" />
              <span v-else style="white-space:pre-wrap">{{ msg.text }}</span>
            </div>
            <div v-if="busy" class="chat-bubble chat-bubble--ai">
              <span class="typing-dots"><span /><span /><span /></span>
            </div>
          </template>
        </div>
        <div class="chat-input-row">
          <textarea
            v-model="chatInput"
            class="field"
            rows="2"
            placeholder="Ask about orders, revenue, customers… (Enter to send)"
            style="flex:1;resize:none;margin:0"
            @keydown="handleChatKey"
          />
          <button class="btn btn-primary" :disabled="busy || !chatInput.trim()" @click="sendChat" style="align-self:flex-end">
            <AppIcon name="send" :size="16" />
          </button>
        </div>
      </div>

      <!-- ── 4. Product recommendations ── -->
      <div v-else-if="activeTool === 'recommend'" class="grid" style="grid-template-columns:1fr 1fr;gap:20px">
        <div style="display:flex;flex-direction:column;gap:14px">
          <div>
            <label class="field-label">Customer context *</label>
            <textarea v-model="recContext" class="field" rows="6"
              placeholder="Describe the customer — e.g. 'Customer bought sneakers last week, budget around GHS 200, interested in streetwear'" />
          </div>
          <button class="btn btn-primary" :disabled="busy || !recContext.trim()" @click="runRecommendations">
            <AppIcon name="sparkles" :size="15" />
            {{ busy ? 'Analysing…' : 'Get recommendations' }}
          </button>
        </div>
        <div>
          <label class="field-label">Recommendations</label>
          <div class="output-box">
            <AiMarkdown v-if="recOutput" :text="recOutput" />
            <span v-else class="muted">Personalised product recommendations will appear here…</span>
          </div>
          <CopyButton v-if="recOutput" :text="recOutput" style="margin-top:10px" />
        </div>
      </div>

      <!-- ── 5. Trend analyzer ── -->
      <div v-else-if="activeTool === 'trends'" class="grid" style="grid-template-columns:1fr 1fr;gap:20px">
        <div style="display:flex;flex-direction:column;gap:14px">
          <div>
            <label class="field-label">Category *</label>
            <input v-model="trendCategory" class="field" placeholder="e.g. Women's fashion, Electronics, Skincare…" />
          </div>
          <p class="muted" style="font-size:13px;line-height:1.6;margin:0">
            Enter a product category to get AI-powered trend insights, rising demand signals, and competitor opportunities specific to African markets.
          </p>
          <button class="btn btn-primary" :disabled="busy || !trendCategory.trim()" @click="runTrends">
            <AppIcon name="sparkles" :size="15" />
            {{ busy ? 'Analysing…' : 'Analyse trends' }}
          </button>
        </div>
        <div>
          <label class="field-label">Trend insights</label>
          <div class="output-box" style="min-height:200px">
            <AiMarkdown v-if="trendOutput" :text="trendOutput" />
            <span v-else class="muted">Trend analysis and market signals will appear here…</span>
          </div>
          <CopyButton v-if="trendOutput" :text="trendOutput" style="margin-top:10px" />
        </div>
      </div>

      <!-- ── 6. Pricing optimizer ── -->
      <div v-else-if="activeTool === 'pricing'" class="grid" style="grid-template-columns:1fr 1fr;gap:20px">
        <div style="display:flex;flex-direction:column;gap:14px">
          <div>
            <label class="field-label">Product name *</label>
            <input v-model="priceProduct" class="field" placeholder="e.g. Wireless Earbuds Pro" />
          </div>
          <div class="grid" style="grid-template-columns:1fr 1fr;gap:10px">
            <div>
              <label class="field-label">Cost price *</label>
              <input v-model="priceCost" type="number" min="0" class="field" placeholder="0.00" />
            </div>
            <div>
              <label class="field-label">Current price *</label>
              <input v-model="priceCurrent" type="number" min="0" class="field" placeholder="0.00" />
            </div>
          </div>
          <div>
            <label class="field-label">Currency</label>
            <select v-model="priceCurrency" class="field">
              <option>GHS</option>
              <option>NGN</option>
              <option>KES</option>
              <option>ZAR</option>
              <option>USD</option>
            </select>
          </div>
          <button
            class="btn btn-primary"
            :disabled="busy || !priceProduct.trim() || !priceCost || !priceCurrent"
            @click="runPricing"
          >
            <AppIcon name="sparkles" :size="15" />
            {{ busy ? 'Optimising…' : 'Optimise pricing' }}
          </button>
        </div>
        <div>
          <label class="field-label">Pricing recommendation</label>
          <div class="output-box" style="min-height:200px">
            <AiMarkdown v-if="priceOutput" :text="priceOutput" />
            <span v-else class="muted">Your AI pricing recommendation will appear here…</span>
          </div>
          <CopyButton v-if="priceOutput" :text="priceOutput" style="margin-top:10px" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.tool-card {
  text-align: left;
  display: flex;
  gap: 14px;
  align-items: flex-start;
  cursor: pointer;
  border: 2px solid transparent;
  width: 100%;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.tool-card:hover {
  border-color: var(--accent);
}
.tool-card--active {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 15%, transparent);
}

.field-label {
  display: block;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink-2);
  margin-bottom: 6px;
}
.field {
  width: 100%;
  padding: 11px 13px;
  border-radius: 10px;
  border: 1px solid var(--border);
  font-family: inherit;
  font-size: 14px;
  color: var(--ink);
  background: var(--surface);
  outline: none;
  box-sizing: border-box;
  transition: border-color 0.15s;
}
.field:focus {
  border-color: var(--accent);
}

.output-box {
  padding: 15px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--surface-2);
  min-height: 180px;
  /* Long analyses (trend scans) are scrollable so the page layout stays stable. */
  max-height: 460px;
  overflow-y: auto;
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--ink-2);
}
/* Tidy scrollbar for long AI output */
.output-box::-webkit-scrollbar {
  width: 8px;
}
.output-box::-webkit-scrollbar-thumb {
  background: var(--border);
  border-radius: 8px;
}
.output-box::-webkit-scrollbar-thumb:hover {
  background: var(--muted-2);
}

/* Chat */
.chat-box {
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface-2);
  height: 340px;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.chat-empty {
  margin: auto;
  text-align: center;
  padding: 24px;
}
.chat-bubble {
  max-width: 75%;
  padding: 10px 14px;
  border-radius: 14px;
  font-size: 13.5px;
  line-height: 1.55;
}
.chat-bubble--user {
  align-self: flex-end;
  background: var(--accent);
  color: #fff;
  border-bottom-right-radius: 4px;
}
.chat-bubble--ai {
  align-self: flex-start;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--ink);
  border-bottom-left-radius: 4px;
}
.chat-input-row {
  display: flex;
  gap: 10px;
  align-items: flex-end;
}

/* Typing dots */
.typing-dots {
  display: inline-flex;
  gap: 4px;
  align-items: center;
  height: 18px;
}
.typing-dots span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--ink-3, #999);
  animation: tdots 1.2s infinite;
}
.typing-dots span:nth-child(2) { animation-delay: 0.2s; }
.typing-dots span:nth-child(3) { animation-delay: 0.4s; }
@keyframes tdots {
  0%, 60%, 100% { transform: translateY(0); }
  30% { transform: translateY(-5px); }
}

/* Error */
.error-banner {
  display: flex; align-items: center; gap: 8px;
  background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c;
  border-radius: 10px; padding: 11px 14px; font-size: 13px; font-weight: 600;
  margin-bottom: 16px;
}

/* Provider status (failures only) */
.error-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #fff0f0;
  border: 1px solid #ffc0c0;
  border-radius: 10px;
  padding: 10px 14px;
  font-size: 13.5px;
  color: #c00;
  margin-bottom: 16px;
}
</style>
