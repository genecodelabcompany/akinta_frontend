<script setup lang="ts">
import { ref, reactive, computed, onMounted, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { sourcingService } from '@/services/sourcing'
import { uploadsService } from '@/services/uploads'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import PageHead from '@/components/PageHead.vue'
import AppTile from '@/components/AppTile.vue'
import AppIcon from '@/components/AppIcon.vue'
import AppBadge from '@/components/AppBadge.vue'

const currency = inject(CurrencyKey)!
const requests = ref<any[]>([])
const loading = ref(false)

const fileInput = ref<HTMLInputElement | null>(null)
const form = reactive({ imageUrl: '', description: '' })
const uploading = ref(false)
const submitting = ref(false)

function pickImage() { fileInput.value?.click() }
async function onImage(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (!file.type.startsWith('image/')) return toast.error('Choose an image')
  uploading.value = true
  try {
    const up = await uploadsService.avatar(file, 512) // compress to 512px square
    form.imageUrl = up.url
  } catch (err: any) { toast.error(apiErrorMessage(err)) }
  finally { uploading.value = false; if (fileInput.value) fileInput.value.value = '' }
}

async function submit() {
  if (!form.imageUrl) return toast.error('Upload a product photo first')
  submitting.value = true
  try {
    await sourcingService.create({ imageUrl: form.imageUrl, description: form.description || undefined })
    toast.success('Sourcing request submitted — suppliers matched')
    form.imageUrl = ''
    form.description = ''
    await load()
  } catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { submitting.value = false }
}

function tags(r: any): string[] {
  try { return JSON.parse(r.aiAnalysis)?.tags || [] } catch { return [] }
}

async function load() {
  loading.value = true
  try { requests.value = (await sourcingService.myRequests()) || [] }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(load)
</script>

<template>
  <div class="view-anim">
    <PageHead title="Sourcing from China" sub="Snap a product, get matched with verified wholesale suppliers" />

    <div class="grid" style="grid-template-columns:380px 1fr;align-items:start;gap:var(--gap)">
      <!-- Submit form -->
      <div class="card card-pad">
        <h3 style="margin:0 0 14px;font-size:16px;font-weight:800">New sourcing request</h3>

        <div class="src-drop" @click="pickImage">
          <input ref="fileInput" type="file" accept="image/*" style="display:none" @change="onImage" />
          <template v-if="form.imageUrl">
            <img :src="form.imageUrl" alt="" style="max-height:160px;border-radius:10px;object-fit:contain" />
            <div class="muted" style="font-size:12px;margin-top:8px">Tap to change photo</div>
          </template>
          <template v-else>
            <AppIcon :name="uploading ? 'refresh' : 'upload'" :size="26" style="color:var(--muted-2)" />
            <div style="font-weight:600;font-size:14px;margin-top:10px">{{ uploading ? 'Uploading…' : 'Upload product photo' }}</div>
            <div class="muted" style="font-size:12px;margin-top:4px">JPG or PNG · we'll find matching suppliers</div>
          </template>
        </div>

        <div style="margin-top:14px">
          <label class="muted" style="font-size:12.5px;font-weight:600">Description (optional)</label>
          <textarea v-model="form.description" rows="3" class="src-input" placeholder="e.g. Leather sneakers, white sole, bulk order" style="margin-top:6px;resize:vertical" />
        </div>

        <button class="btn btn-primary" style="width:100%;justify-content:center;margin-top:14px" :disabled="submitting || uploading" @click="submit">
          <AppIcon name="globe" :size="16" /> {{ submitting ? 'Matching suppliers…' : 'Find suppliers' }}
        </button>
      </div>

      <!-- Requests + matches -->
      <div class="col" style="gap:var(--gap)">
        <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading…</div>

        <div v-else-if="!requests.length" class="card card-pad" style="display:grid;place-items:center;padding:56px;text-align:center">
          <AppTile icon="globe" tint="green" :size="56" :radius="16" />
          <h3 style="margin-top:16px;font-size:18px">No sourcing requests yet</h3>
          <p class="muted" style="max-width:360px;margin-top:8px;line-height:1.6">Upload a product photo and we'll match you with verified wholesale suppliers on Alibaba &amp; 1688.</p>
        </div>

        <div v-for="r in requests" :key="r.id" class="card card-pad">
          <div class="between" style="margin-bottom:12px">
            <div class="center" style="gap:12px">
              <img v-if="r.imageUrl" :src="r.imageUrl" alt="" style="width:48px;height:48px;border-radius:10px;object-fit:cover;border:1px solid var(--border)" />
              <AppTile v-else icon="globe" tint="green" :size="48" />
              <div>
                <div class="cell-strong">{{ r.description || 'Sourcing request' }}</div>
                <div class="cell-mut">{{ new Date(r.createdAt).toLocaleDateString() }} · {{ r.matches?.length || 0 }} matches</div>
              </div>
            </div>
            <AppBadge :status="String(r.status).toLowerCase()" />
          </div>

          <div v-if="tags(r).length" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
            <span v-for="t in tags(r)" :key="t" class="badge no-dot" style="background:var(--surface-3);color:var(--ink-2);text-transform:capitalize">{{ t }}</span>
          </div>

          <div v-if="r.matches?.length" class="src-matches">
            <div v-for="m in r.matches" :key="m.id" class="src-match">
              <div style="flex:1;min-width:0">
                <div class="cell-strong" style="font-size:14px">{{ m.supplierName }}</div>
                <div class="cell-mut">{{ m.platform }} · MOQ {{ m.moq }} · {{ Math.round(Number(m.confidence) * 100) }}% match</div>
              </div>
              <div style="text-align:right">
                <div class="cell-strong">{{ currency.fmt.value(Number(m.estimatedPrice)) }}<span class="muted" style="font-size:11px">/unit</span></div>
                <a v-if="m.productUrl" :href="m.productUrl" target="_blank" rel="noopener" class="link" style="font-size:12px">View supplier →</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.src-drop { border: 2px dashed var(--border); border-radius: 14px; padding: 28px 16px; text-align: center; cursor: pointer; display: flex; flex-direction: column; align-items: center; transition: border-color .15s; }
.src-drop:hover { border-color: var(--accent); }
.src-input { width: 100%; padding: 11px 13px; border: 1px solid var(--border); border-radius: 10px; font-family: inherit; font-size: 14px; color: var(--ink); outline: none; box-sizing: border-box; }
.src-matches { display: flex; flex-direction: column; gap: 8px; border-top: 1px solid var(--border-2); padding-top: 12px; }
.src-match { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border: 1px solid var(--border-2); border-radius: 10px; background: var(--surface-2); }
</style>
