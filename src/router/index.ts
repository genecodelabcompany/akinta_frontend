import { createRouter, createWebHistory } from 'vue-router'
import { getAccessToken } from '@/services/api'

const router = createRouter({

  history: createWebHistory(),
  routes: [
    {
      path: '/',
      component: () => import('@/views/LandingView.vue'),
      meta: { public: true },
    },
    {
      path: '/terms',
      component: () => import('@/views/legal/TermsView.vue'),
      meta: { public: true },
    },
    {
      path: '/privacy',
      component: () => import('@/views/legal/PrivacyView.vue'),
      meta: { public: true },
    },
    {
      path: '/login',
      component: () => import('@/views/auth/LoginView.vue'),
      meta: { public: true },
    },
    {
      path: '/signup',
      component: () => import('@/views/auth/SignupView.vue'),
      meta: { public: true },
    },
    {
      path: '/forgot-password',
      component: () => import('@/views/auth/ForgotPasswordView.vue'),
      meta: { public: true },
    },
    {
      path: '/checkout/verify',
      component: () => import('@/views/CheckoutVerifyView.vue'),
      meta: { public: true },
    },

    /* ── Seller Onboarding (no layout wrapper needed) ─────── */
    {
      path: '/seller/onboarding',
      component: () => import('@/views/seller/OnboardingView.vue'),
      meta: { requiresAuth: true },
    },

    /* ── Seller Dashboard ─────────────────────────────────── */
    {
      path: '/seller',
      component: () => import('@/layouts/SellerLayout.vue'),
      redirect: '/seller/dashboard',
      meta: { requiresAuth: true },
      children: [
        { path: 'dashboard',    component: () => import('@/views/seller/DashboardView.vue') },
        { path: 'products',     component: () => import('@/views/seller/ProductsView.vue') },
        { path: 'orders',       component: () => import('@/views/seller/OrdersView.vue') },
        { path: 'customers',    component: () => import('@/views/seller/CustomersView.vue') },
        { path: 'reviews',      component: () => import('@/views/seller/ReviewsView.vue') },
        { path: 'analytics',    component: () => import('@/views/seller/AnalyticsView.vue') },
        { path: 'whatsapp',     component: () => import('@/views/seller/WhatsAppView.vue') },
        { path: 'ai',           component: () => import('@/views/seller/AIToolsView.vue') },
        { path: 'wallet',       component: () => import('@/views/seller/WalletView.vue') },
        { path: 'escrow',       component: () => import('@/views/seller/EscrowView.vue') },
        { path: 'referrals',    component: () => import('@/views/seller/ReferralsView.vue') },
        { path: 'subscription', component: () => import('@/views/seller/SubscriptionView.vue') },
        { path: 'shipping',     component: () => import('@/views/seller/ShippingView.vue') },
        { path: 'sourcing',     component: () => import('@/views/seller/SourcingView.vue') },
        { path: 'settings',     component: () => import('@/views/shared/SettingsView.vue') },
        { path: 'help',         component: () => import('@/views/shared/HelpView.vue') },
      ],
    },

    /* ── Admin Dashboard ─────────────────────────────────── */
    {
      path: '/admin',
      component: () => import('@/layouts/AdminLayout.vue'),
      redirect: '/admin/dashboard',
      meta: { requiresAuth: true },
      children: [
        { path: 'dashboard',    component: () => import('@/views/admin/DashboardView.vue') },
        { path: 'sellers',      component: () => import('@/views/admin/SellersView.vue') },
        { path: 'customers',    component: () => import('@/views/admin/CustomersView.vue') },
        { path: 'orders',       component: () => import('@/views/admin/OrdersView.vue') },
        { path: 'transactions', component: () => import('@/views/admin/TransactionsView.vue') },
        { path: 'escrow',       component: () => import('@/views/admin/EscrowView.vue') },
        { path: 'disputes',     component: () => import('@/views/admin/DisputesView.vue') },
        { path: 'analytics',    component: () => import('@/views/admin/AnalyticsView.vue') },
        { path: 'riders',       component: () => import('@/views/admin/AdminRidersView.vue') },
        { path: 'products',     component: () => import('@/views/admin/AdminProductsView.vue') },
        { path: 'sourcing',     component: () => import('@/views/admin/SourcingView.vue') },
        { path: 'logistics',    component: () => import('@/views/admin/AdminLogisticsView.vue') },
        { path: 'marketing',    component: () => import('@/views/admin/PromotionsView.vue') },
        { path: 'subscriptions',component: () => import('@/views/admin/SubscriptionsView.vue') },

        { path: 'settings',     component: () => import('@/views/shared/SettingsView.vue') },
        { path: 'support',      component: () => import('@/views/admin/SupportView.vue') },
        { path: 'audit',        component: () => import('@/views/admin/AuditLogView.vue') },

        { path: 'api',          component: () => import('@/views/admin/ApiWebhooksView.vue') },
      ],
    },

    /* ── Logistics Portal ─────────────────────────────────── */
    {
      path: '/logistics',
      component: () => import('@/layouts/LogisticsLayout.vue'),
      redirect: '/logistics/dashboard',
      meta: { requiresAuth: true },
      children: [
        { path: 'dashboard', component: () => import('@/views/logistics/DashboardView.vue') },
        { path: 'jobs',      component: () => import('@/views/logistics/JobsView.vue') },
        { path: 'routes',    component: () => import('@/views/logistics/RoutesView.vue') },
        { path: 'earnings',  component: () => import('@/views/logistics/EarningsView.vue') },
        { path: 'team',      component: () => import('@/views/logistics/TeamView.vue') },
        { path: 'support',   component: () => import('@/views/shared/HelpView.vue') },
        { path: 'settings',  component: () => import('@/views/shared/SettingsView.vue') },
      ],
    },

    /* ── Customer App ─────────────────────────────────────── */
    {
      path: '/buyer',
      component: () => import('@/layouts/BuyerLayout.vue'),
      redirect: '/buyer/home',
      meta: { requiresAuth: true },
      children: [
        { path: 'home',       component: () => import('@/views/buyer/HomeView.vue') },
        { path: 'categories', component: () => import('@/views/buyer/CategoriesView.vue') },
        { path: 'stores',     component: () => import('@/views/buyer/StoresView.vue') },
        { path: 'store/:id', component: () => import('@/views/buyer/StoreDetailView.vue') },
        { path: 'checkout',   component: () => import('@/views/buyer/CheckoutView.vue') },
        { path: 'orders',     component: () => import('@/views/buyer/OrdersView.vue') },
        { path: 'wallet',     component: () => import('@/views/buyer/WalletView.vue') },
        { path: 'referrals',  component: () => import('@/views/buyer/ReferralsView.vue') },
        { path: 'wishlist',   component: () => import('@/views/buyer/WishlistView.vue') },
        { path: 'messages',   component: () => import('@/views/buyer/MessagesView.vue') },
        { path: 'addresses',  component: () => import('@/views/buyer/AddressesView.vue') },
        { path: 'help',       component: () => import('@/views/shared/HelpView.vue') },
        { path: 'settings',   component: () => import('@/views/shared/SettingsView.vue') },
      ],
    },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

function getSession() {
  try {
    const raw = localStorage.getItem('kinta_session')
    if (!raw) return null
    const s = JSON.parse(raw)
    // Session is only valid if both the client-side expiry AND access token exist
    if (s.expires < Date.now() || !getAccessToken()) return null
    return s
  } catch { return null }
}


const dashboards: Record<string,string> = {
  buyer:  '/buyer/home',
  seller: '/seller/dashboard',
  rider:  '/logistics/dashboard',
  admin:  '/admin/dashboard',
}

// Which roles may enter each URL segment
const SEGMENT_ROLES: Record<string, string[]> = {
  buyer:     ['buyer'],
  seller:    ['seller'],
  admin:     ['admin'],
  logistics: ['rider'],
}

router.beforeEach((to, _from, next) => {
  const session = getSession()
  const auth    = !!session

  if (to.meta.requiresAuth && !auth) {
    next('/login')
    return
  }

  if (to.path === '/login' && auth) {
    next(dashboards[session.role] ?? '/buyer/home')
    return
  }

  // Role guard — kick users who navigate to the wrong dashboard section
  if (auth) {
    const segment = to.path.split('/')[1]
    const allowed = SEGMENT_ROLES[segment]
    if (allowed && !allowed.includes(session.role)) {
      next(dashboards[session.role] ?? '/buyer/home')
      return
    }
  }

  next()
})

export default router
