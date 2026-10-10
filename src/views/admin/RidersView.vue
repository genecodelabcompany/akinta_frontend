<script setup lang="ts">
import { ref, computed, onMounted, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { TINTS } from '@/data'
import { adminService } from '@/services/admin'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import StatCard from '@/components/StatCard.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)
const search = ref('')
const raw = ref<any[]>([])
const loading = ref(false)

const TINTLIST = ['green', 'blue', 'gold', 'violet', 'rose', 'teal', 'slate']
function tintFor(id: string) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TINTLIST[h % TINTLIST.length] }

const riders = computed(() =>
  raw.value.map((r) => ({
    name: `${r.user?.firstName ?? ''} ${r.user?.lastName ?? ''}`.trim() || r.user?.email || 'Rider',
    email: r.user?.email || '—',
    vehicle: r.vehicleType || '—',
    plate: r.vehiclePlate || '—',
    rating: Number(r.rating || 0),
    available: !!r.isAvailable,
    deliveries: r.totalDeliveries || 0,
    earnings: Number(r.totalEarnings || 0),
    joined: r.user?.createdAt ? new Date(r.user.createdAt).toLocaleDateString() : '—',
    tint: tintFor(r.id),
  })),
)

const list = computed(() => (search.value ? riders.value.filter((r) => r.name.toLowerCase().includes(search.value.toLowerCase())) : riders.value))
const totalDeliveries = computed(() => riders.value.reduce((s, r) => s + r.deliveries, 0))
const totalEarnings = computed(() => riders.value.reduce((s, r) => s + r.earnings, 0))
const availableCount = computed(() => riders.value.filter((r) => r.available).length)

async function load() {
  loading.value = true
  try { raw.value = (await adminService.riders()) || [] }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(load)
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Delivery network and partners</p>
      <div class="search"><AppIcon name="search" :size="17" /><input v-model="search" placeholder="Search riders…" /></div>
    </div>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="truck" tint="blue" label="Total riders" :value="String(riders.length)" delta="" :up="true" />
      <StatCard icon="check" tint="green" label="Available now" :value="String(availableCount)" delta="" :up="true" />
      <StatCard icon="box" tint="violet" label="Total deliveries" :value="String(totalDeliveries)" delta="" :up="true" />
      <StatCard icon="dollar" tint="gold" label="Total earnings" :value="fmt(totalEarnings, { decimals: 0 })" delta="" :up="true" />
    </div>

    <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading…</div>
    <div v-else-if="!list.length" class="card card-pad" style="text-align:center;padding:48px 24px">
      <AppIcon name="truck" :size="40" style="color:var(--muted);margin-bottom:12px" />
      <h3 style="margin:0 0 6px">No riders yet</h3>
      <p class="cell-mut" style="margin:0">Logistics partners who register will appear here.</p>
    </div>

    <div v-else class="card card-pad">
      <table class="tbl">
        <thead>
          <tr><th>Rider</th><th>Vehicle</th><th>Rating</th><th>Status</th><th>Deliveries</th><th>Joined</th><th class="right">Earnings</th></tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in list" :key="i">
            <td>
              <div class="prod-cell">
                <div :style="{ width: '38px', height: '38px', borderRadius: '10px', background: TINTS[r.tint][0], color: TINTS[r.tint][1], display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: '12px', flex: '0 0 38px' }">
                  {{ r.name.split(' ').map((w) => w[0]).slice(0, 2).join('') }}
                </div>
                <div><div class="cell-strong">{{ r.name }}</div><div class="cell-mut">{{ r.email }}</div></div>
              </div>
            </td>
            <td>{{ r.vehicle }}<span v-if="r.plate !== '—'" class="cell-mut"> · {{ r.plate }}</span></td>
            <td><div class="center" style="gap:4px"><AppIcon name="star" :size="13" style="color:#F59E0B" />{{ r.rating }}</div></td>
            <td><AppBadge :status="r.available ? 'active' : 'Offline'" /></td>
            <td>{{ r.deliveries }}</td>
            <td class="muted">{{ r.joined }}</td>
            <td class="right cell-strong">{{ fmt(r.earnings) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
