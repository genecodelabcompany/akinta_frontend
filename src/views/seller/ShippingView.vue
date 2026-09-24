<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import StatCard from '@/components/StatCard.vue'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import ToggleSwitch from '@/components/ToggleSwitch.vue'
import PageHead from '@/components/PageHead.vue'

// ── Book pickup modal ──────────────────────────────────────────────────────
const showPickupModal = ref(false)
const pickupForm = ref({ address: '', date: '', notes: '' })
const bookingDone = ref(false)
const booking = ref(false)

async function confirmPickup() {
  if (!pickupForm.value.address || !pickupForm.value.date) return
  booking.value = true
  await new Promise(r => setTimeout(r, 1200))
  booking.value = false
  bookingDone.value = true
  await new Promise(r => setTimeout(r, 1400))
  showPickupModal.value = false
  bookingDone.value = false
  pickupForm.value = { address: '', date: '', notes: '' }
}

// ── Delivery settings modal ────────────────────────────────────────────────
const showSettingsModal = ref(false)
const defCourier = ref('KINTA Express')
const autoPickup = ref(true)
const smsUpdates = ref(true)

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const shipments = [
  { id:'KNT12344', item:'White Canvas Sneakers', icon:'bag',  tint:'blue',   customer:'Tunde Bakare',   city:'Lagos, NG',     courier:'KINTA Express', stage:'In transit',      eta:'May 22' },
  { id:'KNT12343', item:'Leather Side Bag',      icon:'bag',  tint:'gold',   customer:'Zanele Dlamini', city:'Johannesburg',  courier:'KINTA Express', stage:'Picked up',       eta:'May 23' },
  { id:'KNT12337', item:'White Canvas Sneakers', icon:'bag',  tint:'blue',   customer:'David Otieno',   city:'Nairobi, KE',   courier:'SpeedDash',     stage:'In transit',      eta:'May 21' },
  { id:'KNT12340', item:"Men's Wrist Watch",     icon:'clock',tint:'violet', customer:'Kofi Mensah',    city:'Accra, GH',     courier:'KINTA Express', stage:'Awaiting pickup', eta:'May 24' },
  { id:'KNT12336', item:'Classic Black T-Shirt', icon:'tag',  tint:'slate',  customer:'Ngozi Eze',      city:'Abuja, NG',     courier:'SpeedDash',     stage:'Awaiting pickup', eta:'May 25' },
]

const stageBadge: Record<string,string> = {
  'In transit': 'Shipped', 'Picked up': 'Processing',
  'Awaiting pickup': 'Pending', 'Delivered': 'Delivered',
}

const zones = ref([
  { z:'Within city (Accra)', fee:15,  days:'1–2 days',  on:true  },
  { z:'Nationwide (Ghana)',  fee:30,  days:'2–4 days',  on:true  },
  { z:'Pan-African',         fee:120, days:'5–9 days',  on:true  },
  { z:'Local pickup',        fee:0,   days:'Same day',  on:false },
])
</script>

<template>
  <div class="view-anim">
    <PageHead title="Shipping & Delivery" sub="Track active shipments and manage delivery zones">
      <div class="center" style="gap:10px">
        <button class="btn btn-ghost" @click="showSettingsModal = true"><AppIcon name="settings" :size="16" /> Delivery settings</button>
        <button class="btn btn-primary" @click="showPickupModal = true"><AppIcon name="truck" :size="16" /> Book pickup</button>
      </div>
    </PageHead>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="truck" tint="blue"  label="In transit"      value="18"       foot="active shipments" delta="—" :up="true" />
      <StatCard icon="clock" tint="gold"  label="Awaiting pickup" value="6"        foot="ready to ship"   delta="—" :up="true" />
      <StatCard icon="check" tint="green" label="Delivered (7d)"  value="142"      delta="12%"            :up="true" />
      <StatCard icon="pkg"   tint="rose"  label="Avg. delivery"   value="2.4 days" delta="0.3d faster"    :up="true" />
    </div>

    <div class="grid" style="grid-template-columns:2fr 1fr;align-items:start">
      <div class="card card-pad">
        <div class="card-head">
          <h3>Active shipments</h3>
          <div class="search" style="min-width:200px"><AppIcon name="search" :size="17" /><input placeholder="Search shipments…" /></div>
        </div>
        <table class="tbl">
          <thead>
            <tr><th>Order</th><th>Destination</th><th>Courier</th><th>Status</th><th class="right">ETA</th></tr>
          </thead>
          <tbody>
            <tr v-for="s in shipments" :key="s.id">
              <td>
                <div class="prod-cell">
                  <AppTile :icon="s.icon" :tint="s.tint" :size="34" />
                  <div>
                    <div class="cell-strong">#{{ s.id }}</div>
                    <div class="cell-mut">{{ s.customer }}</div>
                  </div>
                </div>
              </td>
              <td class="muted">{{ s.city }}</td>
              <td>{{ s.courier }}</td>
              <td><AppBadge :status="stageBadge[s.stage]" :text="s.stage" /></td>
              <td class="right cell-strong">{{ s.eta }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="card card-pad">
        <div class="card-head"><h3>Delivery zones</h3></div>
        <div v-for="z in zones" :key="z.z" class="insight">
          <span class="ico" :style="{background:z.on?'#e3f5ea':'#eef2f7',color:z.on?'#15893f':'#475569'}">
            <AppIcon name="globe" :size="19" />
          </span>
          <div style="flex:1">
            <div class="t1">{{ z.z }}</div>
            <div class="t2">{{ z.fee === 0 ? 'Free' : fmt(z.fee) }} · {{ z.days }}</div>
          </div>
          <ToggleSwitch v-model="z.on" />
        </div>
      </div>
    </div>

    <!-- ── Book Pickup Modal ────────────────────────────────────────────── -->
    <Teleport to="body">
      <template v-if="showPickupModal">
        <div class="modal-scrim" @click="showPickupModal = false" />
        <div class="modal-wrap">
          <div class="modal-card" style="max-width:420px;width:100%">
            <div class="between" style="margin-bottom:20px">
              <h3 style="margin:0;font-size:17px;font-weight:800;color:var(--ink)">Book a pickup</h3>
              <button class="icon-btn" @click="showPickupModal = false"><AppIcon name="x" /></button>
            </div>

            <div v-if="bookingDone" style="text-align:center;padding:20px 0 10px">
              <div style="width:60px;height:60px;border-radius:50%;background:var(--accent);display:grid;place-items:center;margin:0 auto 14px;box-shadow:0 8px 24px rgba(22,163,74,.3)">
                <AppIcon name="check" :size="28" style="color:#fff" />
              </div>
              <h4 style="margin:0 0 6px;font-size:17px">Pickup scheduled!</h4>
              <p class="muted" style="font-size:13px;margin:0">KINTA Express will arrive on {{ pickupForm.date }}.</p>
            </div>

            <template v-else>
              <div style="display:flex;flex-direction:column;gap:14px">
                <div>
                  <label class="form-label">Pickup address *</label>
                  <input v-model="pickupForm.address" class="form-input" placeholder="e.g. 14 Cantonments Road, Accra" />
                </div>
                <div>
                  <label class="form-label">Preferred date *</label>
                  <input v-model="pickupForm.date" type="date" class="form-input" />
                </div>
                <div>
                  <label class="form-label">Notes (optional)</label>
                  <textarea v-model="pickupForm.notes" class="form-input" rows="2" style="resize:vertical;font-family:inherit" placeholder="e.g. Call before arriving" />
                </div>
              </div>
              <div class="between" style="margin-top:20px;gap:10px">
                <button class="btn btn-ghost" @click="showPickupModal = false">Cancel</button>
                <button class="btn btn-primary"
                  :disabled="!pickupForm.address || !pickupForm.date || booking"
                  @click="confirmPickup">
                  <AppIcon v-if="booking" name="sparkles" :size="15" />
                  <AppIcon v-else name="truck" :size="15" />
                  {{ booking ? 'Scheduling…' : 'Schedule pickup' }}
                </button>
              </div>
            </template>
          </div>
        </div>
      </template>
    </Teleport>

    <!-- ── Delivery Settings Modal ──────────────────────────────────────── -->
    <Teleport to="body">
      <template v-if="showSettingsModal">
        <div class="modal-scrim" @click="showSettingsModal = false" />
        <div class="modal-wrap">
          <div class="modal-card" style="max-width:400px;width:100%">
            <div class="between" style="margin-bottom:20px">
              <h3 style="margin:0;font-size:17px;font-weight:800;color:var(--ink)">Delivery settings</h3>
              <button class="icon-btn" @click="showSettingsModal = false"><AppIcon name="x" /></button>
            </div>

            <div style="display:flex;flex-direction:column;gap:16px">
              <div>
                <label class="form-label">Default courier</label>
                <select v-model="defCourier" class="form-input">
                  <option>KINTA Express</option>
                  <option>SpeedDash</option>
                  <option>GhanaPost</option>
                </select>
              </div>
              <div class="between" style="padding:12px;background:var(--surface-2);border-radius:10px">
                <div>
                  <div style="font-weight:700;font-size:13.5px;color:var(--ink)">Auto-request pickup</div>
                  <div style="font-size:12px;color:var(--muted)">Automatically book pickup when order is placed</div>
                </div>
                <ToggleSwitch v-model="autoPickup" />
              </div>
              <div class="between" style="padding:12px;background:var(--surface-2);border-radius:10px">
                <div>
                  <div style="font-weight:700;font-size:13.5px;color:var(--ink)">SMS updates to buyers</div>
                  <div style="font-size:12px;color:var(--muted)">Send tracking SMS at each delivery stage</div>
                </div>
                <ToggleSwitch v-model="smsUpdates" />
              </div>
            </div>

            <div class="between" style="margin-top:20px;gap:10px">
              <button class="btn btn-ghost" @click="showSettingsModal = false">Cancel</button>
              <button class="btn btn-primary" @click="showSettingsModal = false">
                <AppIcon name="check" :size="15" /> Save settings
              </button>
            </div>
          </div>
        </div>
      </template>
    </Teleport>

  </div>
</template>
