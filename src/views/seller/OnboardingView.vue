<script setup lang="ts">
import { ref, reactive, watch } from 'vue'
import { useRouter } from 'vue-router'
import { storesService } from '@/services/stores'
import AppIcon from '@/components/AppIcon.vue'

const router = useRouter()

const step    = ref(1)
const saving  = ref(false)
const err     = ref('')

interface StoreForm {
  name: string; slug: string; description: string
  whatsapp: string; category: string
}
const form = reactive<StoreForm>({
  name: '', slug: '', description: '', whatsapp: '', category: '',
})

const CATEGORIES = [
  'Fashion & Clothing', 'Electronics', 'Beauty & Health', 'Food & Groceries',
  'Home & Living', 'Sports & Fitness', 'Kids & Baby', 'Accessories',
]

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)
}
watch(() => form.name, v => { form.slug = slugify(v) })

async function createStore() {
  if (!form.name.trim() || !form.slug.trim()) return
  saving.value = true
  err.value = ''
  try {
    await storesService.create({
      name: form.name.trim(),
      slug: form.slug.trim(),
      description: form.description.trim() || undefined,
      whatsappNumber: form.whatsapp.trim() || undefined,
    })
    step.value = 3
  } catch (e: any) {
    err.value = e?.response?.data?.message ?? 'Failed to create store. Please try again.'
  } finally {
    saving.value = false
  }
}

function finish() {
  localStorage.setItem('kinta_store_created', '1')
  router.push('/seller/dashboard')
}
</script>

<template>
  <div class="ob-wrap">
    <div class="ob-card">

      <!-- Logo -->
      <div class="ob-logo">
        <span style="font-size:22px;font-weight:900;color:var(--accent);letter-spacing:-.04em">KINTA</span>
      </div>

      <!-- Progress -->
      <div class="ob-steps">
        <div v-for="n in 3" :key="n" :class="['ob-dot', n <= step ? 'active' : '', n < step ? 'done' : '']">
          <AppIcon v-if="n < step" name="check" :size="11" />
          <span v-else>{{ n }}</span>
        </div>
        <div class="ob-line" :style="{ width: `${(step - 1) * 50}%` }" />
      </div>

      <!-- ── Step 1: Welcome ─────────────────────────────────────────────── -->
      <template v-if="step === 1">
        <div class="ob-hero">
          <div class="ob-hero-icon">🛒</div>
          <h1 class="ob-title">Welcome to KINTA Sellers</h1>
          <p class="ob-sub">
            Set up your store in 2 minutes and start selling to thousands of buyers across Africa.
            Every order is escrow-protected — you get paid when buyers confirm delivery.
          </p>
        </div>

        <div class="ob-features">
          <div v-for="f in [
            { icon: 'shield',    title: 'Escrow protection',      desc: 'Funds are held safely until buyers confirm delivery' },
            { icon: 'chartBar',  title: 'Real-time analytics',     desc: 'Track sales, views and conversions live' },
            { icon: 'whatsapp',  title: 'WhatsApp commerce',        desc: 'Sell directly through WhatsApp broadcasts' },
            { icon: 'robot',     title: 'AI-powered tools',         desc: 'Auto-generate product descriptions and ad copy' },
          ]" :key="f.title" class="ob-feature">
            <div class="ob-ficon">
              <AppIcon :name="f.icon" :size="18" style="color:var(--accent)" />
            </div>
            <div>
              <div class="ob-ft">{{ f.title }}</div>
              <div class="ob-fd">{{ f.desc }}</div>
            </div>
          </div>
        </div>

        <button class="btn btn-primary ob-btn" @click="step = 2">
          Get started <AppIcon name="arrow-right" :size="15" />
        </button>
      </template>

      <!-- ── Step 2: Create Store ───────────────────────────────────────── -->
      <template v-else-if="step === 2">
        <div style="margin-bottom:24px">
          <h2 class="ob-title" style="font-size:22px">Create your store</h2>
          <p class="ob-sub" style="margin:0">This is how buyers will find and recognise your brand.</p>
        </div>

        <div class="ob-form">
          <div class="ob-field">
            <label class="form-label">Store name *</label>
            <input v-model="form.name" class="form-input" placeholder="e.g. Kwame's Fashion Hub" maxlength="60" />
          </div>

          <div class="ob-field">
            <label class="form-label">Store URL *</label>
            <div class="ob-slug-row">
              <span class="ob-slug-prefix">kinta.com/store/</span>
              <input
                v-model="form.slug"
                style="border:none;outline:none;flex:1;font-size:14px;background:transparent;color:var(--ink);padding:0 12px;height:42px"
                placeholder="kwames-fashion-hub"
                maxlength="40"
                @input="form.slug = slugify(($event.target as HTMLInputElement).value)"
              />
            </div>
            <span class="ob-hint">Only lowercase letters, numbers and hyphens. Choose carefully — can't be changed.</span>
          </div>

          <div class="ob-row">
            <div class="ob-field">
              <label class="form-label">Category</label>
              <select v-model="form.category" class="form-input">
                <option value="">Select category…</option>
                <option v-for="c in CATEGORIES" :key="c">{{ c }}</option>
              </select>
            </div>
            <div class="ob-field">
              <label class="form-label">WhatsApp number</label>
              <input v-model="form.whatsapp" class="form-input" placeholder="+233 24 000 0000" />
            </div>
          </div>

          <div class="ob-field">
            <label class="form-label">Store description</label>
            <textarea
              v-model="form.description"
              class="form-input"
              rows="2"
              style="resize:vertical;font-family:inherit"
              placeholder="What do you sell? Tell buyers what makes your store special…"
              maxlength="300"
            />
          </div>

          <div v-if="err" class="ob-err">{{ err }}</div>
        </div>

        <div class="ob-footer">
          <button class="btn btn-ghost" @click="step = 1">Back</button>
          <button
            class="btn btn-primary ob-btn"
            :disabled="!form.name.trim() || !form.slug.trim() || saving"
            @click="createStore"
          >
            <AppIcon v-if="saving" name="sparkles" :size="15" />
            {{ saving ? 'Creating store…' : 'Create my store' }}
            <AppIcon v-if="!saving" name="arrow-right" :size="15" />
          </button>
        </div>
      </template>

      <!-- ── Step 3: Done ───────────────────────────────────────────────── -->
      <template v-else>
        <div class="ob-success">
          <div class="ob-success-icon">🎉</div>
          <h2 class="ob-title">Your store is live!</h2>
          <p class="ob-sub">
            <strong>{{ form.name }}</strong> has been created. Your store is under review and will
            be approved shortly. In the meantime, add your first products.
          </p>

          <div class="ob-next-steps">
            <div v-for="s in [
              { n: '1', t: 'Add your first product', d: 'Upload photos and set your price' },
              { n: '2', t: 'Share your store link', d: `kinta.com/store/${form.slug}` },
              { n: '3', t: 'Get your first order',  d: 'Buyers can find you in the catalog' },
            ]" :key="s.n" class="ob-ns">
              <div class="ob-ns-num">{{ s.n }}</div>
              <div>
                <div class="ob-ft">{{ s.t }}</div>
                <div class="ob-fd">{{ s.d }}</div>
              </div>
            </div>
          </div>

          <button class="btn btn-primary ob-btn" style="margin-top:28px" @click="finish">
            Go to dashboard <AppIcon name="arrow-right" :size="15" />
          </button>
        </div>
      </template>

    </div>
  </div>
</template>

<style scoped>
.ob-wrap {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 50%, #f0f9ff 100%);
  padding: 24px;
}

.ob-card {
  background: #fff;
  border-radius: 20px;
  box-shadow: 0 20px 60px rgba(0,0,0,.1), 0 4px 16px rgba(0,0,0,.06);
  padding: 40px 44px;
  width: 100%;
  max-width: 560px;
}

.ob-logo { text-align: center; margin-bottom: 28px; }

.ob-steps {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0;
  margin-bottom: 36px;
  position: relative;
}
.ob-dot {
  width: 32px; height: 32px; border-radius: 50%;
  display: grid; place-items: center;
  font-size: 13px; font-weight: 800;
  border: 2.5px solid var(--border);
  color: var(--muted); background: #fff;
  position: relative; z-index: 1;
  transition: all .3s;
}
.ob-dot + .ob-dot { margin-left: 80px; }
.ob-dot.active { border-color: var(--accent); color: var(--accent); }
.ob-dot.done   { border-color: var(--accent); background: var(--accent); color: #fff; }
.ob-line {
  position: absolute;
  top: 50%; left: 50%; transform: translate(-50%, -50%);
  height: 2.5px; background: var(--accent);
  transition: width .4s ease;
  border-radius: 2px;
  z-index: 0;
}

.ob-hero { text-align: center; margin-bottom: 28px; }
.ob-hero-icon { font-size: 48px; margin-bottom: 14px; }
.ob-title { font-size: 26px; font-weight: 900; color: var(--ink); margin: 0 0 10px; letter-spacing: -.03em; }
.ob-sub   { font-size: 15px; color: var(--muted); line-height: 1.6; margin: 0 0 8px; }

.ob-features { display: flex; flex-direction: column; gap: 14px; margin-bottom: 28px; }
.ob-feature {
  display: flex; align-items: flex-start; gap: 12px;
  padding: 12px 14px;
  background: var(--surface-2);
  border-radius: 12px;
  border: 1px solid var(--border-3);
}
.ob-ficon {
  width: 36px; height: 36px; border-radius: 10px;
  background: var(--green-soft);
  display: grid; place-items: center;
  flex: 0 0 36px;
}
.ob-ft { font-size: 14px; font-weight: 700; color: var(--ink); margin-bottom: 2px; }
.ob-fd { font-size: 12.5px; color: var(--muted); }

.ob-btn {
  width: 100%;
  justify-content: center;
  padding: 14px;
  font-size: 15px;
  font-weight: 700;
  border-radius: 12px;
  gap: 8px;
}

.ob-form  { display: flex; flex-direction: column; gap: 16px; margin-bottom: 24px; }
.ob-field { display: flex; flex-direction: column; gap: 5px; }
.ob-row   { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

.ob-slug-row {
  display: flex; align-items: center;
  border: 1.5px solid var(--border); border-radius: 10px;
  overflow: hidden; background: var(--surface);
}
.ob-slug-prefix {
  padding: 0 10px; font-size: 12.5px; color: var(--muted);
  background: var(--surface-2); height: 42px;
  display: flex; align-items: center;
  border-right: 1px solid var(--border);
  white-space: nowrap; flex-shrink: 0;
}
.ob-hint { font-size: 11.5px; color: var(--muted-2); }

.ob-footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.ob-footer .ob-btn { flex: 1; width: auto; }

.ob-err {
  color: var(--danger); font-size: 13px;
  padding: 10px 14px; background: #fef2f2;
  border-radius: 8px; border: 1px solid #fecaca;
}

.ob-success { text-align: center; }
.ob-success-icon { font-size: 52px; margin-bottom: 14px; }
.ob-next-steps { display: flex; flex-direction: column; gap: 12px; margin-top: 24px; text-align: left; }
.ob-ns {
  display: flex; align-items: center; gap: 14px;
  padding: 12px 16px; background: var(--surface-2);
  border-radius: 12px; border: 1px solid var(--border-3);
}
.ob-ns-num {
  width: 30px; height: 30px; border-radius: 50%;
  background: var(--green-soft); color: var(--accent);
  font-size: 14px; font-weight: 800;
  display: grid; place-items: center; flex-shrink: 0;
}

@media (max-width: 560px) {
  .ob-card { padding: 28px 20px; }
  .ob-row  { grid-template-columns: 1fr; }
  .ob-dot + .ob-dot { margin-left: 60px; }
}
</style>
