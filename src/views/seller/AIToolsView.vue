<script setup lang="ts">
import { ref } from 'vue'
import AppTile from '@/components/AppTile.vue'
import AppIcon from '@/components/AppIcon.vue'
import AppBadge from '@/components/AppBadge.vue'
import PageHead from '@/components/PageHead.vue'

const tools = [
  { t: 'Product description generator', d: 'Turn a product name into a polished, SEO-ready description.',      icon: 'robot',    tint: 'violet' },
  { t: 'Ad copy generator',             d: 'Create scroll-stopping ad copy for WhatsApp, IG and TikTok.',      icon: 'megaphone',tint: 'rose'   },
  { t: 'Sales assistant',               d: 'Ask anything about your store performance in plain language.',      icon: 'sparkles', tint: 'green'  },
  { t: 'Product recommendations',       d: 'Surface the right upsell for each customer automatically.',        icon: 'layers',   tint: 'blue'   },
  { t: 'Trend analyzer',                d: 'Spot rising categories and demand before competitors.',            icon: 'chart',    tint: 'gold'   },
  { t: 'Pricing optimizer',             d: 'Suggest prices that maximise margin and conversion.',              icon: 'tag',      tint: 'teal'   },
]

const prompt = ref('Classic Black T-Shirt, 100% cotton, unisex')
const output = ref('')
const busy = ref(false)

function generate() {
  busy.value = true
  output.value = ''
  const text = `Meet the Classic Black T-Shirt — your everyday essential, reimagined. Cut from breathable 100% combed cotton with a clean unisex fit, it layers effortlessly and holds its shape wash after wash. A true wardrobe workhorse: pair it with denim for the weekend or under a blazer for the office.\n\n• Premium 180gsm cotton  • Pre-shrunk, fade-resistant  • Unisex sizing XS–XXL\n\nBacked by KINTA escrow protection and fast nationwide delivery.`
  let i = 0
  const id = setInterval(() => {
    i += 4
    output.value = text.slice(0, i)
    if (i >= text.length) { clearInterval(id); busy.value = false }
  }, 16)
}
</script>

<template>
  <div class="view-anim">
    <PageHead title="AI Tools" sub="Your built-in commerce co-pilot">
      <span class="badge b-escrow no-dot">
        <AppIcon name="sparkles" :size="14" /> Powered by KINTA AI
      </span>
    </PageHead>

    <div class="grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:var(--gap)">
      <button
        v-for="t in tools" :key="t.t"
        class="card card-pad"
        style="text-align:left;display:flex;gap:14px;align-items:flex-start;cursor:pointer;border:none;width:100%"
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
        <h3>Try: Product description generator</h3>
        <span class="muted" style="font-size:13px">Demo</span>
      </div>
      <div class="grid" style="grid-template-columns:1fr 1fr;gap:18px">
        <div>
          <label class="muted" style="font-size:12.5px;font-weight:600">Product details</label>
          <textarea
            v-model="prompt"
            rows="4"
            style="width:100%;margin-top:8px;padding:13px;border-radius:12px;border:1px solid var(--border);font-family:inherit;font-size:14px;resize:vertical;color:var(--ink);outline:none"
          />
          <button
            class="btn btn-primary"
            style="margin-top:12px"
            :disabled="busy"
            @click="generate"
          >
            <AppIcon name="sparkles" :size="16" />
            {{ busy ? 'Generating…' : 'Generate description' }}
          </button>
        </div>
        <div>
          <label class="muted" style="font-size:12.5px;font-weight:600">Generated copy</label>
          <div style="margin-top:8px;padding:15px;border-radius:12px;border:1px solid var(--border);background:var(--surface-2);min-height:150px;font-size:13.5px;line-height:1.6;white-space:pre-wrap;color:var(--ink-2)">
            <span v-if="output">{{ output }}<span v-if="busy" style="border-right:2px solid var(--accent);margin-left:1px">&nbsp;</span></span>
            <span v-else class="muted">Your AI-generated product description will appear here…</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
