<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { logisticsNavItems, logisticsNavFootItems } from '@/data/logistics'
import AppIcon from '@/components/AppIcon.vue'
import KintaLogo from '@/components/KintaLogo.vue'

defineProps<{ open: boolean }>()
defineEmits<{ close: [] }>()

const route   = useRoute()
const router  = useRouter()
const online  = ref(true)

const isActive = (path: string) => route.path === path

async function navigate(path: string) {
  await router.push(path)
}

function toggleOnline() { online.value = !online.value }
</script>

<template>
  <aside :class="['sidebar', open ? 'open' : '']">

    <!-- Brand -->
    <div class="brand" style="flex-direction:column;align-items:flex-start;gap:4px;padding-bottom:14px">
      <KintaLogo :size="32" />
      <div class="ls-portal-label">LOGISTICS</div>
    </div>

    <!-- Ops status bar -->
    <div class="ls-ops-bar">
      <div class="ls-ops-dot-wrap">
        <span :class="['ls-ops-dot', online ? 'online' : 'offline']" />
        <span class="ls-ops-dot-ring" :class="online ? 'online' : ''" />
      </div>
      <div class="ls-ops-text">
        <div class="ls-ops-status">{{ online ? 'Available' : 'Offline' }}</div>
        <div class="ls-ops-sub">{{ online ? '4 active jobs' : 'Not accepting jobs' }}</div>
      </div>
      <button class="ls-toggle-btn" :class="online ? 'on' : ''" @click="toggleOnline">
        <div class="ls-toggle-knob" />
      </button>
    </div>

    <!-- Nav -->
    <nav class="nav" style="padding-top:4px">
      <div class="nav-label">Operations</div>

      <button
        v-for="n in logisticsNavItems"
        :key="n.id"
        :class="['nav-item', isActive(n.path) ? 'active' : '']"
        @click="navigate(n.path)"
      >
        <AppIcon :name="n.icon" :size="18" />
        <span>{{ n.label }}</span>
        <span v-if="n.badge" class="nav-badge">{{ n.badge }}</span>
      </button>

      <div class="nav-label" style="margin-top:8px">Account</div>

      <button
        v-for="n in logisticsNavFootItems"
        :key="n.id"
        :class="['nav-item', isActive(n.path) ? 'active' : '']"
        @click="navigate(n.path)"
      >
        <AppIcon :name="n.icon" :size="18" />
        <span>{{ n.label }}</span>
      </button>
    </nav>

    <!-- Rider profile -->
    <div class="ls-profile-card">
      <img
        src="https://i.pravatar.cc/80?img=1"
        alt="Rider avatar"
        class="ls-profile-av"
      />
      <div class="ls-profile-info">
        <div class="ls-profile-name">Kwame Mensah</div>
        <div class="ls-profile-rating">
          <span style="color:#F59E0B;font-size:12px">★</span>
          4.9 · Motorcycle
        </div>
      </div>
      <div class="ls-profile-score">
        <div class="ls-score-val">98</div>
        <div class="ls-score-lbl">Score</div>
      </div>
    </div>

  </aside>
</template>

<style scoped>
.ls-portal-label {
  font-size: 10px; font-weight: 800; letter-spacing: .12em;
  color: #F59E0B; padding-left: 43px; text-transform: uppercase;
}

/* Ops bar */
.ls-ops-bar {
  display: flex; align-items: center; gap: 10px;
  background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.1);
  border-radius: 12px; padding: 10px 12px; margin: 0 10px 6px;
}
.ls-ops-dot-wrap { position: relative; width: 12px; height: 12px; flex: 0 0 12px; }
.ls-ops-dot {
  position: absolute; inset: 2px; border-radius: 50%;
}
.ls-ops-dot.online  { background: #4ade80; }
.ls-ops-dot.offline { background: #94a3b8; }
.ls-ops-dot-ring {
  position: absolute; inset: 0; border-radius: 50%; border: 2px solid transparent;
  animation: none;
}
.ls-ops-dot-ring.online {
  border-color: rgba(74,222,128,.4);
  animation: ringPulse 2s infinite;
}
@keyframes ringPulse { 0%,100%{transform:scale(1);opacity:1}50%{transform:scale(1.8);opacity:0} }
.ls-ops-text { flex: 1; min-width: 0; }
.ls-ops-status { font-size: 12.5px; font-weight: 700; color: rgba(255,255,255,.9); }
.ls-ops-sub    { font-size: 11px; color: rgba(255,255,255,.4); margin-top: 1px; }

/* Toggle */
.ls-toggle-btn {
  width: 34px; height: 19px; border-radius: 20px; background: rgba(255,255,255,.15);
  border: none; cursor: pointer; position: relative; transition: background .2s; flex: 0 0 34px;
  padding: 0;
}
.ls-toggle-btn.on { background: #4ade80; }
.ls-toggle-knob {
  position: absolute; top: 2px; left: 2px; width: 15px; height: 15px;
  border-radius: 50%; background: #fff; transition: transform .2s;
  box-shadow: 0 1px 3px rgba(0,0,0,.2);
}
.ls-toggle-btn.on .ls-toggle-knob { transform: translateX(15px); }

/* Profile card */
.ls-profile-card {
  display: flex; align-items: center; gap: 9px; margin: 10px;
  background: rgba(255,255,255,.06); border: 1px solid rgba(255,255,255,.08);
  border-radius: 12px; padding: 10px 12px;
}
.ls-profile-av { width: 38px; height: 38px; border-radius: 50%; flex: 0 0 38px; border: 2px solid rgba(74,222,128,.4); }
.ls-profile-info { flex: 1; min-width: 0; }
.ls-profile-name { font-size: 13px; font-weight: 700; color: rgba(255,255,255,.9); }
.ls-profile-rating { font-size: 11px; color: rgba(255,255,255,.45); margin-top: 2px; }
.ls-profile-score { text-align: center; }
.ls-score-val { font-family: var(--font-head); font-size: 15px; font-weight: 800; color: #4ade80; }
.ls-score-lbl { font-size: 10px; color: rgba(255,255,255,.35); }
</style>
