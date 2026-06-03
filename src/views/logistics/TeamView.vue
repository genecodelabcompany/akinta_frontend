<script setup lang="ts">
import { computed, inject } from 'vue'
import { CurrencyKey } from '@/composables/useCurrency'
import { riderStats } from '@/data/logistics'
import AppIcon from '@/components/AppIcon.vue'
import AppBadge from '@/components/AppBadge.vue'

const currency   = inject(CurrencyKey)!
const fmt        = computed(() => currency.fmt.value)

const sorted         = computed(() => [...riderStats].sort((a, b) => (b.score ?? 0) - (a.score ?? 0)))
const activeRiders   = computed(() => riderStats.filter(r => r.status === 'active').length)
const totalEarnings  = computed(() => riderStats.reduce((s, r) => s + r.earnings_today, 0))
const avgRating      = computed(() => (riderStats.reduce((s, r) => s + r.rating, 0) / riderStats.length).toFixed(1))
const totalJobs      = computed(() => riderStats.reduce((s, r) => s + r.jobs_today, 0))

function scoreColor(score: number) {
  if (score >= 90) return { text: '#15803d', bg: '#dcfce7' }
  if (score >= 75) return { text: '#92400e', bg: '#fef9c3' }
  return { text: '#b91c1c', bg: '#fef2f2' }
}
function scoreLabel(score: number) {
  if (score >= 90) return 'Excellent'
  if (score >= 75) return 'Good'
  return 'Needs attention'
}
</script>

<template>
  <div class="view-anim">

    <!-- Header -->
    <div class="tv-header">
      <div>
        <h2 class="tv-title">Driver Team</h2>
        <p class="tv-sub">Live rider performance and management</p>
      </div>
      <div class="center gap10">
        <button class="btn btn-ghost btn-sm"><AppIcon name="download" :size="14" /> Export</button>
        <button class="btn btn-primary"><AppIcon name="plus" :size="15" /> Invite rider</button>
      </div>
    </div>

    <!-- Team KPIs -->
    <div class="tv-kpi-row">
      <div class="tv-kpi">
        <div class="tv-kpi-icon" style="background:#dcfce7;color:#15803d"><AppIcon name="users" :size="18" /></div>
        <div class="tv-kpi-val">{{ riderStats.length }}</div>
        <div class="tv-kpi-lbl">Total Riders</div>
      </div>
      <div class="tv-kpi">
        <div class="tv-kpi-icon" style="background:#dbeafe;color:#1d4ed8"><AppIcon name="zap" :size="18" /></div>
        <div class="tv-kpi-val">{{ activeRiders }}</div>
        <div class="tv-kpi-lbl">Online Now</div>
      </div>
      <div class="tv-kpi">
        <div class="tv-kpi-icon" style="background:#fef9c3;color:#92400e"><AppIcon name="check" :size="18" /></div>
        <div class="tv-kpi-val">{{ totalJobs }}</div>
        <div class="tv-kpi-lbl">Jobs Today</div>
      </div>
      <div class="tv-kpi">
        <div class="tv-kpi-icon" style="background:#dcfce7;color:#15803d"><AppIcon name="dollar" :size="18" /></div>
        <div class="tv-kpi-val">{{ fmt(totalEarnings, { decimals: 0 }) }}</div>
        <div class="tv-kpi-lbl">Team Earnings Today</div>
      </div>
      <div class="tv-kpi">
        <div class="tv-kpi-icon" style="background:#fef9c3;color:#92400e"><AppIcon name="star" :size="18" /></div>
        <div class="tv-kpi-val">{{ avgRating }}★</div>
        <div class="tv-kpi-lbl">Avg Rating</div>
      </div>
    </div>

    <!-- Leaderboard -->
    <div class="tv-lb-section">
      <div class="tv-lb-header">
        <h3 class="tv-lb-title">Performance Leaderboard</h3>
        <p class="tv-lb-sub">Ranked by performance score</p>
      </div>

      <!-- Top 3 podium -->
      <div class="tv-podium">
        <!-- 2nd place -->
        <div class="tv-podium-item tv-podium-2" v-if="sorted[1]">
          <div class="tv-podium-rank tv-rank-silver">2</div>
          <img :src="`https://i.pravatar.cc/100?img=${sorted[1].avatar}`" :alt="sorted[1].name" class="tv-podium-av" />
          <div class="tv-podium-name">{{ sorted[1].name.split(' ')[0] }}</div>
          <div class="tv-podium-score" style="color:#475569">{{ sorted[1].score ?? 0 }}</div>
          <div class="tv-podium-jobs">{{ sorted[1].jobs_today }} jobs</div>
          <div class="tv-podium-bar tv-bar-silver" />
        </div>
        <!-- 1st place -->
        <div class="tv-podium-item tv-podium-1" v-if="sorted[0]">
          <div class="tv-podium-crown">
            <AppIcon name="crown" :size="18" style="color:#F59E0B" />
          </div>
          <div class="tv-podium-rank tv-rank-gold">1</div>
          <img :src="`https://i.pravatar.cc/100?img=${sorted[0].avatar}`" :alt="sorted[0].name" class="tv-podium-av tv-podium-av-1" />
          <div class="tv-podium-name">{{ sorted[0].name.split(' ')[0] }}</div>
          <div class="tv-podium-score" style="color:#92400e;font-size:22px">{{ sorted[0].score ?? 0 }}</div>
          <div class="tv-podium-jobs">{{ sorted[0].jobs_today }} jobs</div>
          <div class="tv-podium-bar tv-bar-gold" />
        </div>
        <!-- 3rd place -->
        <div class="tv-podium-item tv-podium-3" v-if="sorted[2]">
          <div class="tv-podium-rank tv-rank-bronze">3</div>
          <img :src="`https://i.pravatar.cc/100?img=${sorted[2].avatar}`" :alt="sorted[2].name" class="tv-podium-av" />
          <div class="tv-podium-name">{{ sorted[2].name.split(' ')[0] }}</div>
          <div class="tv-podium-score" style="color:#9a3412">{{ sorted[2].score ?? 0 }}</div>
          <div class="tv-podium-jobs">{{ sorted[2].jobs_today }} jobs</div>
          <div class="tv-podium-bar tv-bar-bronze" />
        </div>
      </div>
    </div>

    <!-- Full roster table -->
    <div class="card">
      <div class="tv-table-head">
        <h3 style="font-size:16px;font-weight:700;margin:0">Full Roster</h3>
      </div>
      <div class="tv-roster">
        <div
          v-for="(r, i) in sorted"
          :key="r.name"
          class="tv-rider-row"
        >
          <!-- Rank -->
          <div class="tv-rider-rank" :class="i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : 'default'">
            {{ i + 1 }}
          </div>

          <!-- Avatar + info -->
          <img :src="`https://i.pravatar.cc/80?img=${r.avatar}`" :alt="r.name" class="tv-rider-av" />
          <div class="tv-rider-info">
            <div class="tv-rider-name">{{ r.name }}</div>
            <div class="tv-rider-meta">{{ r.vehicle }} · {{ r.phone }}</div>
          </div>

          <!-- Status -->
          <div class="tv-rider-status">
            <AppBadge :status="r.status" />
          </div>

          <!-- Rating -->
          <div class="tv-rider-rating">
            <AppIcon name="star" :size="13" style="color:#F59E0B;fill:#F59E0B" />
            <span>{{ r.rating }}</span>
          </div>

          <!-- Jobs -->
          <div class="tv-rider-jobs">
            <div class="tv-stat-val">{{ r.jobs_today }}</div>
            <div class="tv-stat-lbl">Jobs today</div>
          </div>

          <!-- Earnings -->
          <div class="tv-rider-earnings">
            <div class="tv-stat-val" style="color:var(--accent)">{{ fmt(r.earnings_today, { decimals: 0 }) }}</div>
            <div class="tv-stat-lbl">Today's pay</div>
          </div>

          <!-- Score -->
          <div class="tv-score-wrap">
            <div
              class="tv-score-badge"
              :style="{ background: scoreColor(r.score ?? 0).bg, color: scoreColor(r.score ?? 0).text }"
            >
              {{ r.score ?? 0 }}
            </div>
            <div class="tv-score-bar-wrap">
              <div
                class="tv-score-bar"
                :style="{
                  width: `${r.score ?? 0}%`,
                  background: (r.score ?? 0) >= 90 ? 'var(--accent)' : (r.score ?? 0) >= 75 ? '#F59E0B' : 'var(--danger)'
                }"
              />
            </div>
            <div class="tv-score-lbl" :style="{ color: scoreColor(r.score ?? 0).text }">
              {{ scoreLabel(r.score ?? 0) }}
            </div>
          </div>

          <!-- Action -->
          <div class="tv-rider-action">
            <button v-if="r.status === 'active'" class="btn btn-ghost btn-sm">
              <AppIcon name="send" :size="13" /> Message
            </button>
            <button v-else class="btn btn-primary btn-sm">
              <AppIcon name="bell" :size="13" /> Notify
            </button>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<style scoped>
.tv-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: var(--gap); flex-wrap: wrap; }
.tv-title  { font-size: 22px; font-weight: 800; margin: 0 0 4px; }
.tv-sub    { font-size: 13.5px; color: var(--muted); margin: 0; }
.gap10 { gap: 10px; }

/* KPI row */
.tv-kpi-row  { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; margin-bottom: var(--gap); }
.tv-kpi      { background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-lg); padding: 18px 20px; box-shadow: var(--shadow-sm); }
.tv-kpi-icon { width: 38px; height: 38px; border-radius: 11px; display: grid; place-items: center; margin-bottom: 12px; }
.tv-kpi-val  { font-family: var(--font-head); font-size: 22px; font-weight: 900; color: var(--ink); letter-spacing: -.02em; margin-bottom: 3px; }
.tv-kpi-lbl  { font-size: 12px; color: var(--muted); font-weight: 500; }

/* Podium */
.tv-lb-section { background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-xl); padding: 28px 32px; margin-bottom: var(--gap); }
.tv-lb-header  { text-align: center; margin-bottom: 28px; }
.tv-lb-title   { font-size: 18px; font-weight: 800; margin: 0 0 4px; }
.tv-lb-sub     { font-size: 13px; color: var(--muted); margin: 0; }

.tv-podium { display: flex; align-items: flex-end; justify-content: center; gap: 16px; }
.tv-podium-item { display: flex; flex-direction: column; align-items: center; gap: 6px; flex: 0 0 140px; }
.tv-podium-1 { order: 2; }
.tv-podium-2 { order: 1; }
.tv-podium-3 { order: 3; }
.tv-podium-crown { margin-bottom: -4px; }
.tv-podium-rank {
  width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center;
  font-size: 13px; font-weight: 800; margin-bottom: 4px;
}
.tv-rank-gold   { background: #fef9c3; color: #92400e; box-shadow: 0 2px 8px rgba(245,158,11,.3); }
.tv-rank-silver { background: #f1f5f9; color: #475569; }
.tv-rank-bronze { background: #fff7ed; color: #9a3412; }
.tv-podium-av   { width: 72px; height: 72px; border-radius: 50%; border: 3px solid var(--border); }
.tv-podium-av-1 { width: 88px; height: 88px; border-color: #fcd34d; box-shadow: 0 8px 24px rgba(245,158,11,.3); }
.tv-podium-name  { font-size: 14px; font-weight: 700; color: var(--ink); }
.tv-podium-score { font-family: var(--font-head); font-size: 18px; font-weight: 900; }
.tv-podium-jobs  { font-size: 12px; color: var(--muted); }
.tv-podium-bar   { width: 100%; border-radius: 8px 8px 0 0; }
.tv-bar-gold   { height: 80px; background: linear-gradient(to top, #fef9c3, #fde68a); }
.tv-bar-silver { height: 56px; background: linear-gradient(to top, #f1f5f9, #e2e8f0); }
.tv-bar-bronze { height: 40px; background: linear-gradient(to top, #fff7ed, #fed7aa); }

/* Roster table */
.tv-table-head { padding: 18px 20px 12px; border-bottom: 1px solid var(--border-3); }
.tv-roster { display: flex; flex-direction: column; }
.tv-rider-row {
  display: grid;
  grid-template-columns: 36px 44px 1fr 90px 70px 80px 100px 160px 120px;
  align-items: center; gap: 12px; padding: 14px 20px;
  border-bottom: 1px solid var(--border-3); transition: background var(--t-fast); cursor: pointer;
}
.tv-rider-row:last-child { border-bottom: none; }
.tv-rider-row:hover { background: var(--surface-2); }

.tv-rider-rank {
  width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center;
  font-size: 12px; font-weight: 800;
}
.tv-rider-rank.gold   { background: #fef9c3; color: #92400e; }
.tv-rider-rank.silver { background: #f1f5f9; color: #475569; }
.tv-rider-rank.bronze { background: #fff7ed; color: #9a3412; }
.tv-rider-rank.default { background: var(--surface-3); color: var(--muted); }

.tv-rider-av   { width: 40px; height: 40px; border-radius: 50%; }
.tv-rider-info { min-width: 0; }
.tv-rider-name { font-size: 14px; font-weight: 700; color: var(--ink); }
.tv-rider-meta { font-size: 12px; color: var(--muted); margin-top: 2px; }
.tv-rider-rating { display: flex; align-items: center; gap: 4px; font-size: 13.5px; font-weight: 700; color: var(--ink-2); }
.tv-stat-val  { font-size: 14px; font-weight: 700; color: var(--ink); }
.tv-stat-lbl  { font-size: 11px; color: var(--muted); margin-top: 1px; }

/* Score */
.tv-score-wrap { display: flex; flex-direction: column; gap: 4px; }
.tv-score-badge { display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 24px; border-radius: 6px; font-size: 12px; font-weight: 800; }
.tv-score-bar-wrap { height: 5px; background: var(--border); border-radius: 10px; overflow: hidden; }
.tv-score-bar { height: 100%; border-radius: 10px; transition: width .5s ease; }
.tv-score-lbl { font-size: 11px; font-weight: 600; }

@media (max-width: 1000px) {
  .tv-kpi-row { grid-template-columns: 1fr 1fr; }
  .tv-rider-row { grid-template-columns: 36px 40px 1fr 80px 70px; }
  .tv-rider-rating, .tv-rider-jobs, .tv-rider-earnings, .tv-score-wrap, .tv-rider-action { display: none; }
}
</style>
