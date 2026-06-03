<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { waCatalog, TINTS } from '@/data'
import StatCard from '@/components/StatCard.vue'
import AppTile from '@/components/AppTile.vue'
import AppBadge from '@/components/AppBadge.vue'
import AppIcon from '@/components/AppIcon.vue'
import ToggleSwitch from '@/components/ToggleSwitch.vue'
import PageHead from '@/components/PageHead.vue'

const currency = inject(CurrencyKey)!
const fmt = computed(() => currency.fmt.value)

const automations = ref([
  { t: 'Welcome message',      d: 'Greets every new chat with your store intro',         icon: 'whatsapp', tint: 'teal',   on: true  },
  { t: 'Catalog auto-reply',   d: 'Sends product cards when a customer asks for prices',  icon: 'layers',   tint: 'blue',   on: true  },
  { t: 'Order confirmation',   d: 'Confirms orders and shares escrow protection info',    icon: 'check',    tint: 'green',  on: true  },
  { t: 'Abandoned cart nudge', d: 'Follows up after 2h if checkout is incomplete',       icon: 'cart',     tint: 'gold',   on: false },
])
</script>

<template>
  <div class="view-anim">
    <PageHead title="WhatsApp Store" sub="Sell directly in chat — catalog, broadcasts and auto-replies">
      <button class="btn btn-primary"><AppIcon name="megaphone" :size="16" /> New broadcast</button>
    </PageHead>

    <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:var(--gap)">
      <StatCard icon="whatsapp" tint="teal"  label="WhatsApp sales (7d)" :value="fmt(6240)" delta="32%" :up="true" />
      <StatCard icon="users"    tint="blue"  label="Chats opened"        value="284"         delta="18%" :up="true" />
      <StatCard icon="check"    tint="green" label="Response rate"       value="98%"         delta="5%"  :up="true" />
      <StatCard icon="layers"   tint="gold"  label="Catalog items synced" value="8 / 8"      foot="all in sync" delta="—" :up="true" />
    </div>

    <div class="grid" style="grid-template-columns:1fr 340px;align-items:start">
      <div class="col" style="gap:var(--gap)">
        <div class="card card-pad">
          <div class="card-head">
            <h3>Connected number</h3>
            <AppBadge status="active" text="Connected" />
          </div>
          <div class="center" style="gap:12px">
            <AppTile icon="whatsapp" tint="teal" :size="48" :radius="14" />
            <div>
              <div class="cell-strong" style="font-size:16px">+233 24 555 0192</div>
              <div class="muted" style="font-size:13px">Boss Wear GH · Business API</div>
            </div>
            <button class="btn btn-ghost btn-sm" style="margin-left:auto">Manage</button>
          </div>
        </div>

        <div class="card card-pad">
          <div class="card-head"><h3>Automation</h3></div>
          <div v-for="a in automations" :key="a.t" class="insight">
            <span class="ico" :style="{background:TINTS[a.tint][0],color:TINTS[a.tint][1]}">
              <AppIcon :name="a.icon" :size="19" />
            </span>
            <div style="flex:1">
              <div class="t1">{{ a.t }}</div>
              <div class="t2">{{ a.d }}</div>
            </div>
            <ToggleSwitch v-model="a.on" />
          </div>
        </div>
      </div>

      <!-- WhatsApp phone preview -->
      <div class="wa-phone">
        <div class="wa-screen">
          <div class="wa-head">
            <div style="width:34px;height:34px;border-radius:50%;background:#0c4d44;display:grid;placeItems:center;font-weight:700;font-size:13px">BW</div>
            <div style="flex:1">
              <div style="font-weight:700;font-size:14px">Boss Wear GH</div>
              <div style="font-size:11px;opacity:.8">online · typically replies fast</div>
            </div>
          </div>
          <div class="wa-body">
            <div class="wa-msg wa-in">
              Welcome to KINTA Store! 🎉 What would you like to do today?
              <div class="wa-time">10:24</div>
            </div>
            <div class="wa-quick">
              <button>Browse products</button>
              <button>Track order</button>
              <button>Promotions</button>
            </div>
            <div class="wa-msg wa-out">
              Show me your sneakers
              <div class="wa-time">10:25</div>
            </div>
            <div v-for="p in waCatalog" :key="p.name" class="wa-card">
              <div class="ph-stripe" style="height:90px"><span class="lab">photo</span></div>
              <div style="padding:8px 10px">
                <div style="font-weight:700;font-size:13px">{{ p.name }}</div>
                <div style="color:#075E54;font-weight:700;font-size:13px;margin-top:2px">{{ fmt(p.price) }}</div>
                <button style="margin-top:7px;width:100%;background:#075E54;color:#fff;border:none;border-radius:8px;padding:7px;font-weight:600;font-size:12px;cursor:pointer">
                  Add to cart
                </button>
              </div>
            </div>
            <div class="wa-msg wa-in">
              Tap any item to add it. Pay securely — your money is held in escrow until you confirm delivery. 🛡️
              <div class="wa-time">10:25</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
