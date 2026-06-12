<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { aiService } from '@/services/ai'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import AppTile from '@/components/AppTile.vue'
import AppIcon from '@/components/AppIcon.vue'
import PageHead from '@/components/PageHead.vue'

type Kind = 'text' | 'adcopy' | 'pricing'
interface Tool { id: string; t: string; d: string; icon: string; tint: string; kind: Kind; label: string; placeholder: string; cta: string }

const tools: Tool[] = [
  { id: 'description', t: 'Product description generator', d: 'Turn a product name into a polished, SEO-ready description.', icon: 'robot', tint: 'violet', kind: 'text', label: 'Product details', placeholder: 'Classic Black T-Shirt, 100% cotton, unisex', cta: 'Generate description' },
  { id: 'adcopy', t: 'Ad copy generator', d: 'Create scroll-stopping ad copy for WhatsApp, IG and TikTok.', icon: 'megaphone', tint: 'rose', kind: 'adcopy', label: 'Product name', placeholder: 'Classic Black T-Shirt', cta: 'Generate ad copy' },
  { id: 'assistant', t: 'Sales assistant', d: 'Ask anything about your store performance in plain language.', icon: 'sparkles', tint: 'green', kind: 'text', label: 'Ask the assistant', placeholder: 'How are my sales doing this week?', cta: 'Ask' },
  { id: 'recommend', t: 'Product recommendations', d: 'Surface the right upsell for each customer automatically.', icon: 'layers', tint: 'blue', kind: 'text', label: 'Product or customer context', placeholder: 'Customer just bought running shoes', cta: 'Recommend' },
  { id: 'trends', t: 'Trend analyzer', d: 'Spot rising categories and demand before competitors.', icon: 'chart', tint: 'gold', kind: 'text', label: 'Category', placeholder: 'Sneakers / Fashion', cta: 'Analyze trends' },
  { id: 'pricing', t: 'Pricing optimizer', d: 'Suggest prices that maximise margin and conversion.', icon: 'tag', tint: 'teal', kind: 'pricing', label: 'Product name', placeholder: 'Classic Black T-Shirt', cta: 'Optimize price' },
]

const activeId = ref('description')
const active = computed(() => tools.find((x) => x.id === activeId.value)!)

const form = reactive({ text: 'Classic Black T-Shirt, 100% cotton, unisex', platform: 'WhatsApp', cost: 0, currentPrice: 0 })
const output = ref('')
const busy = ref(false)

function selectTool(id: string) {
  activeId.value = id
  output.value = ''
  form.text = ''
  if (id === 'description') form.text = 'Classic Black T-Shirt, 100% cotton, unisex'
}

function typeOut(text: string) {
  output.value = ''
  let i = 0
  busy.value = true
  const id = setInterval(() => {
    i += 5
    output.value = text.slice(0, i)
    if (i >= text.length) { clearInterval(id); busy.value = false }
  }, 10)
}

async function run() {
  const t = active.value
  if (t.kind !== 'pricing' && !form.text.trim()) return toast.error(`Enter ${t.label.toLowerCase()}`)
  if (t.kind === 'pricing' && !form.text.trim()) return toast.error('Enter the product name')
  busy.value = true
  output.value = ''
  try {
    let text = ''
    if (t.id === 'description') text = (await aiService.generateDescription(form.text, form.text)).description
    else if (t.id === 'adcopy') text = (await aiService.generateAdCopy(form.text, form.platform)).adCopy
    else if (t.id === 'assistant') text = (await aiService.chat(form.text))?.message?.content || ''
    else if (t.id === 'recommend') text = (await aiService.recommend(form.text)).recommendations
    else if (t.id === 'trends') text = (await aiService.trends(form.text)).analysis
    else if (t.id === 'pricing') text = (await aiService.pricing({ productName: form.text, cost: Number(form.cost) || undefined, currentPrice: Number(form.currentPrice) || undefined })).suggestion
    typeOut(text || 'No response generated.')
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
    busy.value = false
  }
}
</script>

<template>
  <div class="view-anim">
    <PageHead title="AI Tools" sub="Your built-in commerce co-pilot">
      <span class="badge b-escrow no-dot"><AppIcon name="sparkles" :size="14" /> Powered by KINTA AI</span>
    </PageHead>

    <div class="grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:var(--gap)">
      <button
        v-for="t in tools" :key="t.id"
        class="card card-pad ai-tool"
        :class="{ on: activeId === t.id }"
        @click="selectTool(t.id)"
      >
        <AppTile :icon="t.icon" :tint="t.tint" :size="46" :radius="13" />
        <div>
          <div style="font-weight:700;font-size:15.5px;color:var(--ink)">{{ t.t }}</div>
          <div class="muted" style="font-size:13px;margin-top:4px;line-height:1.5">{{ t.d }}</div>
        </div>
      </button>
    </div>

    <div class="card card-pad">
      <div class="card-head">
        <h3>{{ active.t }}</h3>
        <span class="muted" style="font-size:13px">KINTA AI</span>
      </div>
      <div class="grid" style="grid-template-columns:1fr 1fr;gap:18px">
        <div>
          <label class="muted" style="font-size:12.5px;font-weight:600">{{ active.label }}</label>

          <!-- pricing has its own fields -->
          <template v-if="active.kind === 'pricing'">
            <input v-model="form.text" class="ai-input" :placeholder="active.placeholder" style="margin-top:8px" />
            <div style="display:flex;gap:10px;margin-top:10px">
              <div style="flex:1"><label class="muted" style="font-size:12px">Unit cost</label><input v-model.number="form.cost" type="number" min="0" class="ai-input" placeholder="0" style="margin-top:4px" /></div>
              <div style="flex:1"><label class="muted" style="font-size:12px">Current price</label><input v-model.number="form.currentPrice" type="number" min="0" class="ai-input" placeholder="0" style="margin-top:4px" /></div>
            </div>
          </template>

          <template v-else>
            <textarea v-model="form.text" rows="4" class="ai-input" :placeholder="active.placeholder" style="margin-top:8px;resize:vertical" />
            <div v-if="active.kind === 'adcopy'" style="margin-top:10px">
              <label class="muted" style="font-size:12px">Platform</label>
              <select v-model="form.platform" class="ai-input" style="margin-top:4px">
                <option>WhatsApp</option><option>Instagram</option><option>TikTok</option><option>Facebook</option>
              </select>
            </div>
          </template>

          <button class="btn btn-primary" style="margin-top:12px" :disabled="busy" @click="run">
            <AppIcon name="sparkles" :size="16" /> {{ busy ? 'Working…' : active.cta }}
          </button>
        </div>

        <div>
          <label class="muted" style="font-size:12.5px;font-weight:600">Result</label>
          <div style="margin-top:8px;padding:15px;border-radius:12px;border:1px solid var(--border);background:var(--surface-2);min-height:180px;font-size:13.5px;line-height:1.6;white-space:pre-wrap;color:var(--ink-2)">
            <span v-if="output">{{ output }}<span v-if="busy" style="border-right:2px solid var(--accent);margin-left:1px">&nbsp;</span></span>
            <span v-else-if="busy" class="muted">Thinking…</span>
            <span v-else class="muted">Your AI result will appear here…</span>
          </div>
          <button v-if="output && !busy" class="btn btn-ghost btn-sm" style="margin-top:10px" @click="() => { navigator.clipboard?.writeText(output); toast.success('Copied') }">
            <AppIcon name="receipt" :size="14" /> Copy
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ai-tool { text-align: left; display: flex; gap: 14px; align-items: flex-start; cursor: pointer; width: 100%; border: 1px solid var(--border); transition: border-color .15s, box-shadow .15s; }
.ai-tool:hover { border-color: var(--accent); }
.ai-tool.on { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent) inset; }
.ai-input { width: 100%; padding: 12px 13px; border-radius: 12px; border: 1px solid var(--border); font-family: inherit; font-size: 14px; color: var(--ink); outline: none; box-sizing: border-box; }
</style>
