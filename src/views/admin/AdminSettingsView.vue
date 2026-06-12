<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { adminService } from '@/services/admin'
import { apiErrorMessage } from '@/composables/useAsyncData'
import { toast } from '@/composables/useToast'
import AppIcon from '@/components/AppIcon.vue'

const rows = ref<any[]>([])
const loading = ref(false)
const editing = ref<string | null>(null)
const editValue = ref('')
const saving = ref(false)

function displayValue(v: string) {
  // value is stored as JSON string
  try { const p = JSON.parse(v); return typeof p === 'object' ? JSON.stringify(p) : String(p) } catch { return v }
}

async function load() {
  loading.value = true
  try { rows.value = (await adminService.settings()) || [] }
  catch (e: any) { toast.error(apiErrorMessage(e)) }
  finally { loading.value = false }
}
onMounted(load)

function startEdit(s: any) {
  editing.value = s.key
  editValue.value = displayValue(s.value)
}

async function save(key: string) {
  saving.value = true
  try {
    // try to coerce to number/boolean/json, else keep string
    let v: any = editValue.value
    if (/^-?\d+(\.\d+)?$/.test(v)) v = Number(v)
    else if (v === 'true' || v === 'false') v = v === 'true'
    else { try { v = JSON.parse(v) } catch { /* keep string */ } }
    await adminService.updateSetting(key, v)
    toast.success('Setting updated')
    editing.value = null
    await load()
  } catch (e: any) {
    toast.error(apiErrorMessage(e))
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="view-anim">
    <div class="between" style="margin-bottom:20px">
      <p class="muted" style="margin:0;font-weight:500;font-size:13.5px">Platform configuration</p>
      <button class="btn btn-ghost" @click="load"><AppIcon name="refresh" :size="16" /> Refresh</button>
    </div>

    <div v-if="loading" class="card card-pad" style="text-align:center;padding:48px">Loading…</div>
    <div v-else class="card card-pad">
      <table class="tbl">
        <thead><tr><th>Setting</th><th>Value</th><th class="right">Action</th></tr></thead>
        <tbody>
          <tr v-for="s in rows" :key="s.key">
            <td>
              <div class="cell-strong">{{ s.key }}</div>
              <div class="cell-mut">{{ s.description }}</div>
            </td>
            <td style="min-width:240px">
              <input v-if="editing === s.key" v-model="editValue" class="form-input" style="width:100%;padding:8px 10px;border:1px solid var(--border);border-radius:8px" />
              <span v-else style="font-family:ui-monospace,monospace;font-size:13px">{{ displayValue(s.value) }}</span>
            </td>
            <td class="right">
              <template v-if="editing === s.key">
                <button class="btn btn-primary btn-sm" :disabled="saving" @click="save(s.key)">Save</button>
                <button class="btn btn-ghost btn-sm" @click="editing = null">Cancel</button>
              </template>
              <button v-else class="btn btn-ghost btn-sm" @click="startEdit(s)"><AppIcon name="edit" :size="14" /> Edit</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
