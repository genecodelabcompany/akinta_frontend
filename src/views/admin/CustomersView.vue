<script setup lang="ts">
import { ref, computed, inject, onMounted } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { adminService, type AdminCustomer } from '@/services/admin'
import { TINTS } from '@/data'
import StatCard from '@/components/StatCard.vue'
import AppIcon from '@/components/AppIcon.vue'

const currency = inject(CurrencyKey)!
const fmt      = computed(() => currency.fmt.value)

const loading = ref(true)
const error   = ref('')
const search   = ref('')

const customers = ref<AdminCustomer[]>([])

const list = computed(() =>
  search.value
    ? customers.value.filter(c =>
        `${c.user.firstName} ${c.user.lastName}`.toLowerCase().includes(search.value.toLowerCase()) ||
        c.user.email.toLowerCase().includes(search.value.toLowerCase())
      )
    : customers.value
)

async function load() {
  loading.value = true
  error.value = ''
  try {
    customers.value = await adminService.getCustomers()
  } catch (e: any) {
    error.value = e?.response?.data?.message || e?.message || 'Failed to load customers'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="view-anim">

    <!-- Loading -->
    <div v-if="loading" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <div class="spinner" />
      <p class="muted">Loading customers…</p>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="center" style="padding:80px 0;flex-direction:column;gap:16px">
      <AppIcon name="x" :size="40" style="color:#dc2626" />
      <h3 style="margin:0">Failed to load customers</h3>
      <p class="muted">{{ error }}</p>
      <button class="btn btn-primary" @click="load">Retry</button>
    </div>

    <template v-else>
      <div class="between" style="margin-bottom:20px">
        <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">All registered users</p>
        <div class="search"><AppIcon name="search" :size="17" /><input v-model="search" placeholder="Search customers…" /></div>
      </div>

      <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
        <StatCard icon="users"  tint="blue"   label="Total users"    :value="String(customers.length)" delta="—"  :up="true" />
        <StatCard icon="star"   tint="gold"   label="Active 30d"     :value="String(customers.length)" delta="—"  :up="true" />
        <StatCard icon="dollar" tint="green"  label="Avg. LTV"       value="—"     delta="—" :up="true" />
        <StatCard icon="gift"   tint="violet" label="Retention rate" value="—"     delta="—" :up="true" />
      </div>

      <div class="card card-pad">
        <table class="tbl">
          <thead>
            <tr><th>Customer</th><th>Email</th><th>Joined</th></tr>
          </thead>
          <tbody>
            <tr v-for="(c, i) in list" :key="c.id">
              <td>
                <div class="prod-cell">
                  <div :style="{width:'38px',height:'38px',borderRadius:'50%',background:TINTS.green[0],color:TINTS.green[1],display:'grid',placeItems:'center',fontWeight:700,fontSize:'14px',flex:'0 0 38px'}">
                    {{ `${c.user.firstName} ${c.user.lastName}`.split(' ').map((w:string)=>w[0]).join('') }}
                  </div>
                  <div>
                    <div class="cell-strong">{{ c.user.firstName }} {{ c.user.lastName }}</div>
                    <div class="cell-mut">Customer #{{ i + 1 }}</div>
                  </div>
                </div>
              </td>
              <td class="muted">{{ c.user.email }}</td>
              <td class="muted">{{ new Date(c.user.createdAt).toLocaleDateString() }}</td>
            </tr>
            <tr v-if="list.length === 0">
              <td colspan="3" style="text-align:center;padding:40px;color:var(--muted)">No customers found.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>

<style scoped>
.spinner { width: 36px; height: 36px; border: 3px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin .7s linear infinite; }
@keyframes spin { to { transform: rotate(360deg) } }
</style>
