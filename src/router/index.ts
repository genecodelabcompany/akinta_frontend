import { createRouter, createWebHistory } from 'vue-router'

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
        { path: 'analytics',    component: () => import('@/views/seller/AnalyticsView.vue') },
        { path: 'whatsapp',     component: () => import('@/views/seller/WhatsAppView.vue') },
        { path: 'ai',           component: () => import('@/views/seller/AIToolsView.vue') },
        { path: 'wallet',       component: () => import('@/views/seller/WalletView.vue') },
        { path: 'escrow',       component: () => import('@/views/seller/EscrowView.vue') },
        { path: 'referrals',    component: () => import('@/views/seller/ReferralsView.vue') },
        { path: 'subscription', component: () => import('@/views/seller/SubscriptionView.vue') },
        { path: 'shipping',     component: () => import('@/views/seller/ShippingView.vue') },
        { path: 'sourcing',     component: () => import('@/views/seller/ComingSoonView.vue'), props: { title: 'Sourcing from China', icon: 'globe' } },
        { path: 'settings',     component: () => import('@/views/seller/ComingSoonView.vue'), props: { title: 'Store Settings', icon: 'settings' } },
        { path: 'help',         component: () => import('@/views/seller/ComingSoonView.vue'), props: { title: 'Help & Support', icon: 'help' } },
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
        { path: 'riders',       component: () => import('@/views/admin/AdminComingSoonView.vue'), props: { title: 'Riders / Partners',   icon: 'truck'     } },
        { path: 'products',     component: () => import('@/views/admin/AdminComingSoonView.vue'), props: { title: 'Products',            icon: 'layers'    } },
        { path: 'sourcing',     component: () => import('@/views/admin/AdminComingSoonView.vue'), props: { title: 'China Sourcing',       icon: 'globe'     } },
        { path: 'logistics',    component: () => import('@/views/admin/AdminLogisticsView.vue') },
        { path: 'marketing',    component: () => import('@/views/admin/AdminComingSoonView.vue'), props: { title: 'Marketing',           icon: 'megaphone' } },
        { path: 'subscriptions',component: () => import('@/views/admin/AdminComingSoonView.vue'), props: { title: 'Subscriptions',       icon: 'crown'     } },
        { path: 'settings',     component: () => import('@/views/admin/AdminComingSoonView.vue'), props: { title: 'System Settings',     icon: 'settings'  } },
        { path: 'support',      component: () => import('@/views/admin/AdminComingSoonView.vue'), props: { title: 'Support Tickets',     icon: 'receipt'   } },
        { path: 'audit',        component: () => import('@/views/admin/AdminComingSoonView.vue'), props: { title: 'Audit Log',           icon: 'eye'       } },
        { path: 'api',          component: () => import('@/views/admin/AdminComingSoonView.vue'), props: { title: 'API & Webhooks',      icon: 'server'    } },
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
        { path: 'support',   component: () => import('@/views/logistics/LogisticsComingSoonView.vue'), props: { title: 'Support & Help', icon: 'help' } },
        { path: 'settings',  component: () => import('@/views/logistics/LogisticsComingSoonView.vue'), props: { title: 'Settings', icon: 'settings' } },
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
        { path: 'orders',     component: () => import('@/views/buyer/OrdersView.vue') },
        { path: 'wallet',     component: () => import('@/views/buyer/WalletView.vue') },
        { path: 'wishlist',   component: () => import('@/views/buyer/WishlistView.vue') },
        { path: 'messages',   component: () => import('@/views/buyer/BuyerComingSoonView.vue'), props: { title: 'Messages', icon: 'whatsapp' } },
        { path: 'addresses',  component: () => import('@/views/buyer/BuyerComingSoonView.vue'), props: { title: 'Saved Addresses', icon: 'map' } },
        { path: 'help',       component: () => import('@/views/buyer/BuyerComingSoonView.vue'), props: { title: 'Help & Support', icon: 'help' } },
        { path: 'settings',   component: () => import('@/views/buyer/BuyerComingSoonView.vue'), props: { title: 'Settings', icon: 'settings' } },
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
    return s.expires > Date.now() ? s : null
  } catch { return null }
}

const dashboards: Record<string,string> = {
  buyer:  '/buyer/home',
  seller: '/seller/dashboard',
  rider:  '/logistics/dashboard',
  admin:  '/admin/dashboard',
}

router.beforeEach((to, _from, next) => {
  const session = getSession()
  const auth    = !!session

  if (to.meta.requiresAuth && !auth) {
    next('/login')
  } else if (to.path === '/login' && auth) {
    next(dashboards[session.role] ?? '/buyer/home')
  } else {
    next()
  }
})

export default router
