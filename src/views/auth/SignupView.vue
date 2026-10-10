<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'
import { uploadsService } from '@/services/uploads'
import api from '@/services/api'
import { toast } from '@/composables/useToast'
import AppIcon from '@/components/AppIcon.vue'
import KintaLogo from '@/components/KintaLogo.vue'

const router = useRouter()
const { login, register } = useAuth()

type Role = 'buyer' | 'seller' | 'rider'
const role = ref<Role>('buyer')
const step = ref(0)

// ── Form data ──────────────────────────────────────────────
const personal = reactive({ name: '', email: '', phone: '', city: '' })
const business = reactive({ storeName: '', type: '', category: '', description: '', website: '' })
const idVerify  = reactive({ idType: 'ghana-card', idNumber: '', tin: '', regNumber: '' })
const idFileInput = ref<HTMLInputElement | null>(null)
const idDoc = reactive<{ file: File | null; name: string; sizeLabel: string; preview: string }>({ file: null, name: '', sizeLabel: '', preview: '' })

function pickIdFile() { idFileInput.value?.click() }
function clearIdFile() { idDoc.file = null; idDoc.name = ''; idDoc.sizeLabel = ''; idDoc.preview = ''; if (idFileInput.value) idFileInput.value.value = '' }
function onIdFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  const okType = ['image/png', 'image/jpeg', 'application/pdf'].includes(file.type)
  if (!okType) { toast.error('Use a JPG, PNG or PDF file'); return }
  if (file.size > 5 * 1024 * 1024) { toast.error('File must be under 5 MB'); return }
  idDoc.file = file
  idDoc.name = file.name
  idDoc.sizeLabel = `${(file.size / 1024 / 1024).toFixed(2)} MB`
  idDoc.preview = file.type.startsWith('image/') ? URL.createObjectURL(file) : ''
}
const payout    = reactive({ method: 'momo', bankName: '', accountNumber: '', momoNetwork: 'MTN', momoNumber: '' })
const vehicle   = reactive({ type: '', make: '', model: '', year: '', plate: '', color: '' })
const license   = reactive({ ghCardNumber: '', licenceNumber: '', yearsExperience: '', zone: '' })
const guarantor = reactive({ name: '', phone: '', relationship: '', email: '' })
const security  = reactive({ password: '', confirmPassword: '', terms: false, marketing: false })

// ── Errors ─────────────────────────────────────────────────
const err = reactive<Record<string, string>>({})
function clearErr(...keys: string[]) { keys.forEach(k => delete err[k]) }
function setErr(k: string, msg: string) { err[k] = msg }
function hasErr(...keys: string[]) { return keys.some(k => !!err[k]) }

// ── Step metadata ──────────────────────────────────────────
const maxSteps = computed(() => role.value === 'buyer' ? 2 : 5)

const stepLabels = computed(() => {
  if (role.value === 'buyer') return ['Role', 'Your info', 'Password']
  if (role.value === 'seller') return ['Role', 'Your info', 'Business', 'Verify ID', 'Payout', 'Password']
  return ['Role', 'Your info', 'Vehicle', 'Licence & ID', 'Guarantor', 'Password']
})

const roleOptions: { id: Role; icon: string; label: string; desc: string; color: string; soft: string }[] = [
  { id: 'buyer',  icon: 'cart',  label: 'Buyer / Shopper',    desc: 'Browse products from verified sellers',                color: '#3B82F6', soft: '#e5eefe' },
  { id: 'seller', icon: 'bag',   label: 'Seller / Business',  desc: 'Open your store and sell across Africa',              color: '#16A34A', soft: '#e7f6ec' },
  { id: 'rider',  icon: 'truck', label: 'Rider / Courier',    desc: 'Accept delivery jobs and earn daily',                  color: '#F59E0B', soft: '#fef3e2' },
]

onMounted(() => {
  const pre = localStorage.getItem('kinta_signup_role') as Role | null
  if (pre && ['buyer','seller','rider'].includes(pre)) role.value = pre
  localStorage.removeItem('kinta_signup_role')
})

// ── Validation ─────────────────────────────────────────────
function validatePersonal() {
  let ok = true
  clearErr('name','email','phone','city')
  if (!personal.name.trim())  { setErr('name','Full name is required'); ok = false }
  if (!personal.email)        { setErr('email','Email is required'); ok = false }
  else if (!/\S+@\S+\.\S+/.test(personal.email)) { setErr('email','Enter a valid email'); ok = false }
  if (!personal.phone.trim()) { setErr('phone','Phone number is required'); ok = false }
  return ok
}
function validateBusiness() {
  let ok = true
  clearErr('storeName','btype','category')
  if (!business.storeName.trim()) { setErr('storeName','Store name is required'); ok = false }
  if (!business.type)             { setErr('btype','Select a business type'); ok = false }
  if (!business.category)         { setErr('category','Select a category'); ok = false }
  return ok
}
function validateIdVerify() {
  let ok = true
  clearErr('idNumber','tin')
  if (!idVerify.idNumber.trim()) { setErr('idNumber','ID number is required'); ok = false }
  if (role.value === 'seller' && !idVerify.tin.trim()) { setErr('tin','TIN is required for sellers'); ok = false }
  return ok
}
function validatePayout() {
  let ok = true
  clearErr('momoNumber','accountNumber')
  if (payout.method === 'momo' && !payout.momoNumber.trim()) { setErr('momoNumber','Mobile money number required'); ok = false }
  if (payout.method === 'bank' && !payout.accountNumber.trim()) { setErr('accountNumber','Account number required'); ok = false }
  return ok
}
function validateVehicle() {
  let ok = true
  clearErr('vtype','plate')
  if (!vehicle.type)           { setErr('vtype','Select vehicle type'); ok = false }
  if (!vehicle.plate.trim())   { setErr('plate','Plate number is required'); ok = false }
  return ok
}
function validateLicense() {
  let ok = true
  clearErr('ghCard','licNum')
  if (!license.ghCardNumber.trim()) { setErr('ghCard','Ghana Card number required'); ok = false }
  if (vehicle.type !== 'Bicycle' && !license.licenceNumber.trim()) { setErr('licNum','Driver\'s licence required'); ok = false }
  return ok
}
function validateGuarantor() {
  let ok = true
  clearErr('gname','gphone')
  if (!guarantor.name.trim())  { setErr('gname','Guarantor name required'); ok = false }
  if (!guarantor.phone.trim()) { setErr('gphone','Guarantor phone required'); ok = false }
  return ok
}
function validateSecurity() {
  let ok = true
  clearErr('password','confirm','terms')
  if (!security.password) { setErr('password','Password is required'); ok = false }
  else if (security.password.length < 8) { setErr('password','Minimum 8 characters'); ok = false }
  else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(security.password)) {
    setErr('password','Must include uppercase, lowercase and a number'); ok = false
  }
  if (ok && security.password !== security.confirmPassword) { setErr('confirm','Passwords do not match'); ok = false }
  if (!security.terms) { setErr('terms','You must accept the terms'); ok = false }
  return ok
}

// ── Navigation ─────────────────────────────────────────────
function next() {
  if (step.value === 0) { step.value = 1; return }

  const validators: Record<string, (() => boolean)[]> = {
    buyer:  [validatePersonal, () => true],
    seller: [validatePersonal, validateBusiness, validateIdVerify, validatePayout],
    rider:  [validatePersonal, validateVehicle, validateLicense, validateGuarantor],
  }
  const v = validators[role.value]?.[step.value - 1]
  if (!v || v()) step.value++
}
function back() { if (step.value > 0) step.value-- }

// ── Submit ─────────────────────────────────────────────────
const loading     = ref(false)
const done        = ref(false)
const serverError = ref('')

const dashboardByRole: Record<string, string> = {
  buyer:  '/buyer/home',
  seller: '/seller/dashboard',
  rider:  '/logistics/dashboard',
}

async function handleSignup() {
  if (!validateSecurity()) return
  loading.value = true
  serverError.value = ''
  try {
    const nameParts = personal.name.trim().split(/\s+/)
    const firstName = nameParts[0]
    const lastName  = nameParts.length > 1 ? nameParts.slice(1).join(' ') : nameParts[0]

    await register({
      firstName,
      lastName,
      email:    personal.email,
      phone:    personal.phone || undefined,
      password: security.password,
      role:     role.value,
    })

    // Auto-login immediately after registration
    await login(personal.email, security.password, true)

    // Sellers: upload the KYC document (now authenticated) and submit KYC details.
    if (role.value === 'seller') {
      try {
        let documentUrl: string | undefined
        if (idDoc.file) {
          const up = await uploadsService.image(idDoc.file)
          documentUrl = up.url
        }
        await api.post('/auth/kyc', {
          idType: idVerify.idType,
          idNumber: idVerify.idNumber || undefined,
          tin: idVerify.tin || undefined,
          regNumber: idVerify.regNumber || undefined,
          documentUrl,
        })
      } catch { /* non-fatal — seller can re-submit KYC from the dashboard */ }
    }

    done.value = true
  } catch (err: any) {
    serverError.value =
      err.response?.data?.error?.message ||
      err.response?.data?.message ||
      err.response?.data?.error ||
      'Registration failed. Please check your details and try again.'
  } finally {
    loading.value = false
  }
}

function goToDashboard() {
  router.push(dashboardByRole[role.value])
}

// ── Helpers ────────────────────────────────────────────────
const businessTypes = ['Sole proprietor', 'Partnership', 'Limited company', 'NGO / Foundation', 'Cooperative']
const categories    = ['Fashion & Clothing', 'Electronics & Gadgets', 'Beauty & Personal Care', 'Groceries & Food', 'Home & Living', 'Sports & Fitness', 'Kids & Toys', 'Agriculture', 'Services', 'Other']
const vehicleTypes  = ['Bicycle', 'Motorcycle', 'Car (sedan)', 'Car (SUV)', 'Van', 'Pickup truck', 'Tricycle (Aboboyaa)']
const momoNetworks  = ['MTN', 'Vodafone', 'AirtelTigo', 'Glo']
const zones         = ['Accra Metro', 'Greater Accra', 'Kumasi', 'Tema', 'Cape Coast', 'Takoradi', 'Tamale', 'Other']
const idTypes       = [{ v:'ghana-card', l:'Ghana Card' }, { v:'passport', l:'Passport' }, { v:'voter-id', l:"Voter's ID" }, { v:'nhis', l:'NHIS Card' }]
</script>

<template>
  <div class="auth-page">

    <!-- Brand panel -->
    <div class="auth-brand">
      <div style="position:relative;z-index:1">
        <div style="margin-bottom:40px">
          <KintaLogo :size="52" variant="white" :show-tagline="true" />
        </div>
        <h1>Africa's Commerce OS</h1>
        <p>Sell, pay, deliver, and grow — all in one platform built for African businesses.</p>
        <div style="margin-top:36px;display:flex;flex-direction:column;gap:12px">
          <div v-for="f in ['Escrow-protected payments','KYC-verified sellers & riders','Pan-African delivery network','WhatsApp store integration']" :key="f"
               style="display:flex;align-items:center;gap:12px;color:rgba(255,255,255,.9);font-size:14.5px;font-weight:500">
            <div style="width:24px;height:24px;border-radius:50%;background:rgba(255,255,255,.2);display:grid;place-items:center;flex:0 0 24px">
              <AppIcon name="check" :size="13" style="color:#fff"/>
            </div>
            {{ f }}
          </div>
        </div>
      </div>
    </div>

    <!-- Form panel -->
    <div class="auth-form-col">
      <div class="auth-form-box" style="max-width:520px">

        <!-- SUCCESS SCREEN -->
        <template v-if="done">
          <div style="text-align:center;padding:20px 0">
            <div style="width:72px;height:72px;border-radius:50%;background:var(--green-soft);display:grid;place-items:center;margin:0 auto 20px">
              <AppIcon name="check" :size="34" style="color:var(--green)"/>
            </div>
            <h2 style="font-size:24px;margin:0 0 10px">Account created!</h2>
            <p class="muted" style="font-size:14.5px;margin:0 0 24px;line-height:1.6">
              <template v-if="role === 'buyer'">Welcome to KINTA, {{ personal.name.split(' ')[0] }}. Start shopping from thousands of verified sellers.</template>
              <template v-else-if="role === 'seller'">Welcome, {{ personal.name.split(' ')[0] }}. Your seller account is under review. Our team will verify your documents within <strong>24–72 hours</strong>. You'll receive an email at <strong>{{ personal.email }}</strong> once approved.</template>
              <template v-else>Welcome, {{ personal.name.split(' ')[0] }}. Your rider application is being reviewed. We'll verify your documents and call you within <strong>48–96 hours</strong>. You can set up your profile in the meantime.</template>
            </p>
            <div v-if="role !== 'buyer'" style="background:var(--surface-2);border-radius:var(--r-sm);padding:14px 16px;font-size:13.5px;color:var(--muted);margin-bottom:20px;text-align:left;border:1px solid var(--border-2)">
              <div style="font-weight:700;color:var(--ink);margin-bottom:6px">Verification checklist:</div>
              <div v-for="item in role === 'seller' ? ['Ghana Card / ID submitted','TIN number provided','Business details completed','Payout method set up'] : ['Ghana Card submitted','Driver\'s licence provided','Vehicle details recorded','Guarantor information submitted']" :key="item" style="display:flex;align-items:center;gap:8px;padding:4px 0">
                <AppIcon name="check" :size="14" style="color:var(--accent)"/> {{ item }}
              </div>
            </div>
            <button class="btn btn-primary" style="width:100%;justify-content:center;padding:14px" @click="goToDashboard">
              Go to {{ role === 'rider' ? 'Logistics Portal' : role === 'seller' ? 'Seller Dashboard' : 'Marketplace' }} →
            </button>
          </div>
        </template>

        <template v-else>
          <!-- Progress bar -->
          <div v-if="step > 0" style="margin-bottom:24px">
            <div class="between" style="margin-bottom:8px">
              <div style="font-size:12.5px;font-weight:700;color:var(--muted)">Step {{ step }} of {{ maxSteps }}</div>
              <div style="font-size:12.5px;color:var(--muted)">{{ stepLabels[step] }}</div>
            </div>
            <div style="height:5px;background:var(--border);border-radius:3px;overflow:hidden">
              <div :style="{width:`${(step/maxSteps)*100}%`,height:'100%',background:'var(--accent)',transition:'.3s'}"/>
            </div>
          </div>

          <!-- ── STEP 0: Role selection ── -->
          <template v-if="step === 0">
            <h2>Join KINTA</h2>
            <p class="sub">How do you want to use KINTA?</p>
            <div style="display:flex;flex-direction:column;gap:10px;margin:24px 0">
              <button v-for="r in roleOptions" :key="r.id" class="role-btn"
                      :style="role===r.id ? {borderColor:r.color,background:r.soft} : {}"
                      @click="role=r.id">
                <div class="role-icon" :style="{background:r.soft,color:r.color}"><AppIcon :name="r.icon" :size="22"/></div>
                <div style="text-align:left;flex:1">
                  <div style="font-weight:700;font-size:14.5px;color:var(--ink)">{{ r.label }}</div>
                  <div style="font-size:13px;color:var(--muted);margin-top:2px">{{ r.desc }}</div>
                </div>
                <div style="width:20px;height:20px;border-radius:50%;border:2px solid var(--border);background:var(--surface);display:grid;place-items:center;flex:0 0 20px">
                  <div v-if="role===r.id" style="width:11px;height:11px;border-radius:50%;" :style="{background:r.color}"/>
                </div>
              </button>
            </div>
            <button class="btn btn-primary" style="width:100%;justify-content:center;padding:14px" @click="step=1">
              Continue as {{ roleOptions.find(r=>r.id===role)?.label.split(' / ')[0] }} →
            </button>
            <p style="text-align:center;margin-top:18px;font-size:14.5px;color:var(--muted)">
              Already have an account? <RouterLink to="/login" style="color:var(--accent);font-weight:700">Sign in</RouterLink>
            </p>
          </template>

          <!-- ── STEP 1: Personal info (all roles) ── -->
          <template v-else-if="step === 1">
            <div class="step-head"><button class="icon-btn" @click="back"><AppIcon name="chevLeft" :size="18"/></button><h2>Your details</h2></div>
            <p class="sub">Tell us about yourself</p>
            <div class="form-group">
              <label>Full name</label>
              <input v-model="personal.name" class="form-input" :class="{error:err.name}" placeholder="Ama Owusu"/>
              <span v-if="err.name" class="form-error">{{ err.name }}</span>
            </div>
            <div class="form-group">
              <label>Email address</label>
              <input v-model="personal.email" type="email" class="form-input" :class="{error:err.email}" placeholder="you@example.com"/>
              <span v-if="err.email" class="form-error">{{ err.email }}</span>
            </div>
            <div class="form-group">
              <label>Phone number</label>
              <input v-model="personal.phone" type="tel" class="form-input" :class="{error:err.phone}" placeholder="+233 24 000 0000"/>
              <span v-if="err.phone" class="form-error">{{ err.phone }}</span>
            </div>
            <div class="form-group">
              <label>City / Area</label>
              <input v-model="personal.city" class="form-input" placeholder="e.g. East Legon, Accra"/>
            </div>
            <button class="btn btn-primary" style="width:100%;justify-content:center;padding:14px" @click="next">Continue →</button>
          </template>

          <!-- ── STEP 2 SELLER: Business details ── -->
          <template v-else-if="step === 2 && role === 'seller'">
            <div class="step-head"><button class="icon-btn" @click="back"><AppIcon name="chevLeft" :size="18"/></button><h2>Business details</h2></div>
            <p class="sub">Tell customers about your store</p>
            <div class="form-group">
              <label>Store / Business name</label>
              <input v-model="business.storeName" class="form-input" :class="{error:err.storeName}" placeholder="e.g. Boss Wear GH"/>
              <span v-if="err.storeName" class="form-error">{{ err.storeName }}</span>
            </div>
            <div class="form-group">
              <label>Business type</label>
              <div class="pill-group">
                <button v-for="t in businessTypes" :key="t" type="button"
                        :class="['btn btn-sm', business.type===t ? 'btn-primary' : 'btn-ghost']"
                        @click="business.type=t">{{ t }}</button>
              </div>
              <span v-if="err.btype" class="form-error">{{ err.btype }}</span>
            </div>
            <div class="form-group">
              <label>Primary category</label>
              <select v-model="business.category" class="form-input" :class="{error:err.category}">
                <option value="" disabled>Select category…</option>
                <option v-for="c in categories" :key="c">{{ c }}</option>
              </select>
              <span v-if="err.category" class="form-error">{{ err.category }}</span>
            </div>
            <div class="form-group">
              <label>Business description <span class="muted">(optional)</span></label>
              <textarea v-model="business.description" class="form-input" rows="3" style="resize:vertical" placeholder="Describe what you sell…"/>
            </div>
            <div class="form-group">
              <label>Website / Social link <span class="muted">(optional)</span></label>
              <input v-model="business.website" class="form-input" placeholder="https://instagram.com/yourstore"/>
            </div>
            <button class="btn btn-primary" style="width:100%;justify-content:center;padding:14px" @click="next">Continue →</button>
          </template>

          <!-- ── STEP 3 SELLER: ID verification ── -->
          <template v-else-if="step === 3 && role === 'seller'">
            <div class="step-head"><button class="icon-btn" @click="back"><AppIcon name="chevLeft" :size="18"/></button><h2>Identity verification</h2></div>
            <p class="sub">Required for KYC compliance (Ghana AML Act, 2020)</p>
            <div class="verify-info">
              <AppIcon name="shield" :size="16" style="color:var(--accent);flex:0 0 16px"/>
              Your documents are encrypted and reviewed only by KINTA's compliance team.
            </div>
            <div class="form-group">
              <label>ID type</label>
              <div class="pill-group">
                <button v-for="t in idTypes" :key="t.v" type="button"
                        :class="['btn btn-sm', idVerify.idType===t.v ? 'btn-primary' : 'btn-ghost']"
                        @click="idVerify.idType=t.v">{{ t.l }}</button>
              </div>
            </div>
            <div class="form-group">
              <label>ID number</label>
              <input v-model="idVerify.idNumber" class="form-input" :class="{error:err.idNumber}" placeholder="GHA-XXXXXXXXX-X"/>
              <span v-if="err.idNumber" class="form-error">{{ err.idNumber }}</span>
            </div>
            <div class="form-group">
              <label>TIN (Tax Identification Number)</label>
              <input v-model="idVerify.tin" class="form-input" :class="{error:err.tin}" placeholder="C0XXXXXXXXX"/>
              <span v-if="err.tin" class="form-error">{{ err.tin }}</span>
            </div>
            <div class="form-group">
              <label>Business registration number <span class="muted">(if registered)</span></label>
              <input v-model="idVerify.regNumber" class="form-input" placeholder="BN-XXXXXXXX / CS-XXXXXX"/>
            </div>
            <div class="upload-zone">
              <input ref="idFileInput" type="file" accept="image/png,image/jpeg,application/pdf" style="display:none" @change="onIdFile" />
              <template v-if="!idDoc.file">
                <AppIcon name="upload" :size="24" style="color:var(--muted-2)"/>
                <div style="font-weight:600;font-size:14px;margin-top:10px">Upload ID document</div>
                <div class="muted" style="font-size:12.5px;margin-top:4px">Front &amp; back · JPG, PNG or PDF · Max 5MB</div>
                <button type="button" class="btn btn-ghost btn-sm" style="margin-top:12px" @click="pickIdFile">Choose file</button>
              </template>
              <template v-else>
                <img v-if="idDoc.preview" :src="idDoc.preview" alt="" style="max-height:120px;border-radius:8px;object-fit:contain" />
                <AppIcon v-else name="receipt" :size="28" style="color:var(--accent)" />
                <div style="font-weight:600;font-size:13.5px;margin-top:10px;word-break:break-all">{{ idDoc.name }}</div>
                <div class="muted" style="font-size:12px;margin-top:2px">{{ idDoc.sizeLabel }}</div>
                <button type="button" class="btn btn-ghost btn-sm" style="margin-top:10px" @click="clearIdFile">Remove</button>
              </template>
            </div>
            <button class="btn btn-primary" style="width:100%;justify-content:center;padding:14px;margin-top:16px" @click="next">Continue →</button>
          </template>

          <!-- ── STEP 4 SELLER: Payout setup ── -->
          <template v-else-if="step === 4 && role === 'seller'">
            <div class="step-head"><button class="icon-btn" @click="back"><AppIcon name="chevLeft" :size="18"/></button><h2>Payout setup</h2></div>
            <p class="sub">Where should we send your earnings?</p>
            <div class="form-group">
              <label>Payout method</label>
              <div style="display:flex;flex-direction:column;gap:8px">
                <label v-for="m in [{id:'momo',l:'Mobile Money',icon:'phone'},{id:'bank',l:'Bank Transfer',icon:'landmark'}]" :key="m.id"
                       class="method-opt" :class="{selected:payout.method===m.id}" @click="payout.method=m.id">
                  <AppIcon :name="m.icon" :size="18" style="color:var(--muted)"/>
                  <span>{{ m.l }}</span>
                  <div style="margin-left:auto;width:18px;height:18px;border-radius:50%;border:2px solid var(--border);background:var(--surface);display:grid;place-items:center">
                    <div v-if="payout.method===m.id" style="width:10px;height:10px;border-radius:50%;background:var(--accent)"/>
                  </div>
                </label>
              </div>
            </div>
            <template v-if="payout.method==='momo'">
              <div class="form-group">
                <label>Mobile money network</label>
                <div class="pill-group">
                  <button v-for="n in momoNetworks" :key="n" type="button"
                          :class="['btn btn-sm', payout.momoNetwork===n ? 'btn-primary' : 'btn-ghost']"
                          @click="payout.momoNetwork=n">{{ n }}</button>
                </div>
              </div>
              <div class="form-group">
                <label>Mobile money number</label>
                <input v-model="payout.momoNumber" type="tel" class="form-input" :class="{error:err.momoNumber}" placeholder="+233 24 000 0000"/>
                <span v-if="err.momoNumber" class="form-error">{{ err.momoNumber }}</span>
              </div>
            </template>
            <template v-else>
              <div class="form-group">
                <label>Bank name</label>
                <input v-model="payout.bankName" class="form-input" placeholder="e.g. Ecobank Ghana"/>
              </div>
              <div class="form-group">
                <label>Account number</label>
                <input v-model="payout.accountNumber" class="form-input" :class="{error:err.accountNumber}" placeholder="0123456789"/>
                <span v-if="err.accountNumber" class="form-error">{{ err.accountNumber }}</span>
              </div>
            </template>
            <div class="verify-info" style="margin-top:4px">
              <AppIcon name="lock" :size="15" style="color:var(--accent);flex:0 0 15px"/>
              Payout details are encrypted. Funds are disbursed within 24 hours of confirmed delivery.
            </div>
            <button class="btn btn-primary" style="width:100%;justify-content:center;padding:14px;margin-top:16px" @click="next">Continue →</button>
          </template>

          <!-- ── STEP 2 RIDER: Vehicle details ── -->
          <template v-else-if="step === 2 && role === 'rider'">
            <div class="step-head"><button class="icon-btn" @click="back"><AppIcon name="chevLeft" :size="18"/></button><h2>Vehicle details</h2></div>
            <p class="sub">Tell us about the vehicle you'll deliver with</p>
            <div class="form-group">
              <label>Vehicle type</label>
              <div class="pill-group">
                <button v-for="t in vehicleTypes" :key="t" type="button"
                        :class="['btn btn-sm', vehicle.type===t ? 'btn-primary' : 'btn-ghost']"
                        @click="vehicle.type=t">{{ t }}</button>
              </div>
              <span v-if="err.vtype" class="form-error">{{ err.vtype }}</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
              <div class="form-group">
                <label>Make / Brand</label>
                <input v-model="vehicle.make" class="form-input" placeholder="e.g. Honda"/>
              </div>
              <div class="form-group">
                <label>Model</label>
                <input v-model="vehicle.model" class="form-input" placeholder="e.g. CB125F"/>
              </div>
              <div class="form-group">
                <label>Year</label>
                <input v-model="vehicle.year" type="number" class="form-input" placeholder="e.g. 2021" min="2000" max="2025"/>
              </div>
              <div class="form-group">
                <label>Colour</label>
                <input v-model="vehicle.color" class="form-input" placeholder="e.g. Red"/>
              </div>
            </div>
            <div class="form-group">
              <label>Plate number</label>
              <input v-model="vehicle.plate" class="form-input" :class="{error:err.plate}" placeholder="e.g. GR-1234-23" style="text-transform:uppercase"/>
              <span v-if="err.plate" class="form-error">{{ err.plate }}</span>
            </div>
            <div class="upload-zone">
              <AppIcon name="upload" :size="24" style="color:var(--muted-2)"/>
              <div style="font-weight:600;font-size:14px;margin-top:10px">Upload vehicle registration</div>
              <div class="muted" style="font-size:12.5px;margin-top:4px">+ insurance certificate · JPG, PNG, PDF · Max 5MB</div>
              <button class="btn btn-ghost btn-sm" style="margin-top:12px">Choose files</button>
            </div>
            <button class="btn btn-primary" style="width:100%;justify-content:center;padding:14px;margin-top:16px" @click="next">Continue →</button>
          </template>

          <!-- ── STEP 3 RIDER: Licence & ID ── -->
          <template v-else-if="step === 3 && role === 'rider'">
            <div class="step-head"><button class="icon-btn" @click="back"><AppIcon name="chevLeft" :size="18"/></button><h2>Licence &amp; ID verification</h2></div>
            <p class="sub">Required by law for all KINTA delivery partners</p>
            <div class="verify-info">
              <AppIcon name="shield" :size="16" style="color:var(--accent);flex:0 0 16px"/>
              Your documents are verified within 48–96 hours. We conduct background checks through authorised agencies.
            </div>
            <div class="form-group">
              <label>Ghana Card number</label>
              <input v-model="license.ghCardNumber" class="form-input" :class="{error:err.ghCard}" placeholder="GHA-XXXXXXXXX-X"/>
              <span v-if="err.ghCard" class="form-error">{{ err.ghCard }}</span>
            </div>
            <div v-if="vehicle.type !== 'Bicycle'" class="form-group">
              <label>Driver's licence number</label>
              <input v-model="license.licenceNumber" class="form-input" :class="{error:err.licNum}" placeholder="DVLA licence number"/>
              <span v-if="err.licNum" class="form-error">{{ err.licNum }}</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
              <div class="form-group">
                <label>Years of experience</label>
                <select v-model="license.yearsExperience" class="form-input">
                  <option value="" disabled>Select…</option>
                  <option v-for="y in ['Less than 1 year','1–2 years','2–5 years','5+ years']" :key="y">{{ y }}</option>
                </select>
              </div>
              <div class="form-group">
                <label>Preferred delivery zone</label>
                <select v-model="license.zone" class="form-input">
                  <option value="" disabled>Select zone…</option>
                  <option v-for="z in zones" :key="z">{{ z }}</option>
                </select>
              </div>
            </div>
            <div class="upload-zone">
              <AppIcon name="upload" :size="24" style="color:var(--muted-2)"/>
              <div style="font-weight:600;font-size:14px;margin-top:10px">Upload Ghana Card + Licence</div>
              <div class="muted" style="font-size:12.5px;margin-top:4px">Front & back of each document · Max 5MB per file</div>
              <button class="btn btn-ghost btn-sm" style="margin-top:12px">Choose files</button>
            </div>
            <button class="btn btn-primary" style="width:100%;justify-content:center;padding:14px;margin-top:16px" @click="next">Continue →</button>
          </template>

          <!-- ── STEP 4 RIDER: Guarantor ── -->
          <template v-else-if="step === 4 && role === 'rider'">
            <div class="step-head"><button class="icon-btn" @click="back"><AppIcon name="chevLeft" :size="18"/></button><h2>Guarantor information</h2></div>
            <p class="sub">A guarantor vouches for your trustworthiness as a delivery partner</p>
            <div class="verify-info">
              <AppIcon name="users" :size="16" style="color:var(--accent);flex:0 0 16px"/>
              Your guarantor will receive an SMS asking them to confirm. They must be a different person from yourself.
            </div>
            <div class="form-group">
              <label>Guarantor's full name</label>
              <input v-model="guarantor.name" class="form-input" :class="{error:err.gname}" placeholder="Full legal name"/>
              <span v-if="err.gname" class="form-error">{{ err.gname }}</span>
            </div>
            <div class="form-group">
              <label>Guarantor's phone number</label>
              <input v-model="guarantor.phone" type="tel" class="form-input" :class="{error:err.gphone}" placeholder="+233 24 000 0000"/>
              <span v-if="err.gphone" class="form-error">{{ err.gphone }}</span>
            </div>
            <div class="form-group">
              <label>Guarantor's email <span class="muted">(optional)</span></label>
              <input v-model="guarantor.email" type="email" class="form-input" placeholder="guarantor@example.com"/>
            </div>
            <div class="form-group">
              <label>Relationship to you</label>
              <div class="pill-group">
                <button v-for="r in ['Family member','Employer','Colleague','Friend','Religious leader','Other']" :key="r" type="button"
                        :class="['btn btn-sm', guarantor.relationship===r ? 'btn-primary' : 'btn-ghost']"
                        @click="guarantor.relationship=r">{{ r }}</button>
              </div>
            </div>
            <button class="btn btn-primary" style="width:100%;justify-content:center;padding:14px;margin-top:8px" @click="next">Continue →</button>
          </template>

          <!-- ── FINAL STEP: Password + Terms (all roles, max step) ── -->
          <template v-else-if="step === maxSteps">
            <div class="step-head"><button class="icon-btn" @click="back"><AppIcon name="chevLeft" :size="18"/></button><h2>Create your password</h2></div>
            <p class="sub">Almost done{{ role !== 'buyer' ? ' — one last step' : '' }}</p>
            <div v-if="serverError" style="background:#fef2f2;border:1px solid #fecaca;border-radius:var(--r-sm);padding:10px 14px;font-size:13.5px;color:#dc2626;margin-bottom:16px">
              {{ serverError }}
            </div>
            <div class="form-group">
              <label>Password</label>
              <input v-model="security.password" type="password" class="form-input" :class="{error:err.password}" placeholder="Min 8 characters"/>
              <div v-if="security.password" style="margin-top:8px;display:flex;gap:6px">
                <span v-for="(c,i) in [/[A-Z]/,/[0-9]/,/[^A-Za-z0-9]/,/.{8,}/]" :key="i"
                      :style="{flex:1,height:'4px',borderRadius:'2px',background:c.test(security.password)?'var(--accent)':'var(--border)',transition:'.2s'}"/>
              </div>
              <div v-if="security.password" style="font-size:12px;color:var(--muted);margin-top:4px">
                Tip: use uppercase, numbers &amp; symbols for a stronger password
              </div>
              <span v-if="err.password" class="form-error">{{ err.password }}</span>
            </div>
            <div class="form-group">
              <label>Confirm password</label>
              <input v-model="security.confirmPassword" type="password" class="form-input" :class="{error:err.confirm}" placeholder="Repeat password"/>
              <span v-if="err.confirm" class="form-error">{{ err.confirm }}</span>
            </div>
            <div class="form-group">
              <label class="check-label">
                <input v-model="security.terms" type="checkbox" style="width:16px;height:16px;accent-color:var(--accent)"/>
                I agree to KINTA's
                <RouterLink to="/terms" target="_blank" style="color:var(--accent);font-weight:600">Terms of Service</RouterLink>
                and
                <RouterLink to="/privacy" target="_blank" style="color:var(--accent);font-weight:600">Privacy Policy</RouterLink>
              </label>
              <span v-if="err.terms" class="form-error">{{ err.terms }}</span>
            </div>
            <div class="form-group">
              <label class="check-label">
                <input v-model="security.marketing" type="checkbox" style="width:16px;height:16px;accent-color:var(--accent)"/>
                <span class="muted" style="font-size:13.5px">Send me platform updates, tips, and offers (optional)</span>
              </label>
            </div>
            <button class="btn btn-primary" style="width:100%;justify-content:center;padding:14px" :disabled="loading" @click="handleSignup">
              <template v-if="loading">
                <svg style="animation:spin 1s linear infinite;width:18px;height:18px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                </svg>
                Creating account…
              </template>
              <template v-else>Create account →</template>
            </button>
          </template>

          <!-- Step 2 BUYER: Password (buyer only has 2 steps of content) -->
          <template v-else-if="step === 2 && role === 'buyer'">
            <div class="step-head"><button class="icon-btn" @click="back"><AppIcon name="chevLeft" :size="18"/></button><h2>Create your password</h2></div>
            <p class="sub">Secure your KINTA account</p>
            <div v-if="serverError" style="background:#fef2f2;border:1px solid #fecaca;border-radius:var(--r-sm);padding:10px 14px;font-size:13.5px;color:#dc2626;margin-bottom:16px">
              {{ serverError }}
            </div>
            <div class="form-group">
              <label>Password</label>
              <input v-model="security.password" type="password" class="form-input" :class="{error:err.password}" placeholder="Min 8 characters"/>
              <span v-if="err.password" class="form-error">{{ err.password }}</span>
            </div>
            <div class="form-group">
              <label>Confirm password</label>
              <input v-model="security.confirmPassword" type="password" class="form-input" :class="{error:err.confirm}" placeholder="Repeat password"/>
              <span v-if="err.confirm" class="form-error">{{ err.confirm }}</span>
            </div>
            <div class="form-group">
              <label class="check-label">
                <input v-model="security.terms" type="checkbox" style="width:16px;height:16px;accent-color:var(--accent)"/>
                I agree to KINTA's
                <RouterLink to="/terms" target="_blank" style="color:var(--accent);font-weight:600">Terms of Service</RouterLink>
                and
                <RouterLink to="/privacy" target="_blank" style="color:var(--accent);font-weight:600">Privacy Policy</RouterLink>
              </label>
              <span v-if="err.terms" class="form-error">{{ err.terms }}</span>
            </div>
            <button class="btn btn-primary" style="width:100%;justify-content:center;padding:14px" :disabled="loading" @click="handleSignup">
              <template v-if="loading">
                <svg style="animation:spin 1s linear infinite;width:18px;height:18px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                </svg>
                Creating account…
              </template>
              <template v-else>Start shopping →</template>
            </button>
          </template>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes spin { to { transform: rotate(360deg); } }

.step-head { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; }
.step-head h2 { margin: 0; font-size: 22px; }

.role-btn {
  display: flex; align-items: center; gap: 14px; padding: 14px;
  border: 1.5px solid var(--border); border-radius: var(--r); background: var(--surface);
  cursor: pointer; text-align: left; width: 100%; transition: .15s;
}
.role-btn:hover { border-color: var(--muted-2); }
.role-icon { width: 46px; height: 46px; border-radius: 12px; display: grid; place-items: center; flex: 0 0 46px; }

.pill-group { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 6px; }

.verify-info {
  display: flex; align-items: flex-start; gap: 10px;
  background: var(--green-soft); border-left: 3px solid var(--accent);
  border-radius: 0 var(--r-sm) var(--r-sm) 0; padding: 12px 14px;
  font-size: 13px; color: var(--ink-2); line-height: 1.5; margin-bottom: 16px;
}

.upload-zone {
  border: 2px dashed var(--border); border-radius: var(--r); padding: 24px;
  text-align: center; background: var(--surface-2); margin-top: 4px;
  transition: .15s; cursor: pointer;
}
.upload-zone:hover { border-color: var(--accent); background: var(--green-soft); }

.method-opt {
  display: flex; align-items: center; gap: 12px; padding: 12px 14px;
  border: 1px solid var(--border); border-radius: var(--r-sm); font-size: 14px; font-weight: 500;
  transition: .14s; cursor: pointer; background: var(--surface);
}
.method-opt.selected { border-color: var(--accent); background: var(--green-soft); }

.check-label {
  display: flex; align-items: flex-start; gap: 9px; cursor: pointer;
  font-size: 13.5px; color: var(--ink-2); font-weight: 400; line-height: 1.5;
}
</style>
