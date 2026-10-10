import api from './api'

export interface AdminDashboard {
  totalUsers: number
  totalSellers: number
  totalStores: number
  totalProducts: number
  totalOrders: number
  gmv: number
  escrowHeld: number
  openDisputes: number
  pendingWithdrawals: number
  pendingSellers: number
}

export interface AdminSeller {
  id: string
  user: { firstName: string; lastName: string; email: string; isActive: boolean; createdAt: string }
  store: { id: string; name: string; slug: string; status: string; isVerified: boolean } | null
  businessName: string
  isApproved: boolean
  kycStatus: string
  kycDocuments: {
    idType: string | null
    idNumber: string | null
    tin: string | null
    regNumber: string | null
    documentUrl: string | null
    submittedAt: string | null
  } | null
  createdAt: string
}


export interface AdminOrder {
  id: string
  orderNumber: string
  totalAmount: number
  currency: string
  status: string
  createdAt: string
  items: { name: string; qty: number }[]
  payment: { status: string; gateway: string } | null
  buyer: { firstName: string; lastName: string } | null
}

export interface AdminTransaction {
  id: string
  amount: number
  type: string
  createdAt: string
  wallet: { type: string; currency: string; userId: string } | null
  /** Ledger context (Decimal columns are serialised as numbers by the API). */
  balanceBefore?: number
  balanceAfter?: number
  reference?: string | null
  description?: string | null
}

export interface AdminDispute {
  id: string
  status: string
  createdAt: string
  order: { orderNumber: string; totalAmount: number; currency: string } | null
}

export interface AdminCustomer {
  id: string
  user: { firstName: string; lastName: string; email: string; createdAt: string }
}

export interface AdminRider {
  id: string
  vehicleType: string
  isActive: boolean
  isAvailable: boolean
  createdAt: string
  user: { firstName: string; lastName: string; email: string; phone: string; isActive: boolean; createdAt: string }
}


export interface AdminProduct {
  id: string
  name: string
  price: number
  stock: number
  status: string
  createdAt: string
  store: { name: string } | null
  category: { name: string } | null
}

export interface RevenueAnalytics {
  gmv: number
  commission: number
  payouts: number
  refunds: number
  escrowHeld: number
  orderCount: number
  avgOrder: number
  byMonth: { label: string; gmv: number }[]
}

export interface AdminStaff {
  id: string
  userId: string
  permissions: string[]
  adminLevel: number
  createdAt: string
  user: { id: string; firstName: string; lastName: string; email: string; isActive: boolean; activeRole: string; createdAt: string }
}

export interface SystemSetting {
  key: string
  value: string
  description: string
}

export interface SubscriptionData {
  subscriptions: any[]
  plans: any[]
}

export interface LogisticsData {
  id: string
  rider: any
  shipment: any
  status: string
  createdAt: string
}

export interface SourcingRequest {
  id: string
  status: string
  createdAt: string
  user: { firstName: string; lastName: string; email: string }
  matches: any[]
}

export interface Promotion {
  id: string
  code: string
  name: string
  type: string
  value: number
  minOrderAmt: number | null
  maxUses: number | null
  usedCount: number
  validFrom: string
  validUntil: string | null
  isActive: boolean
  createdAt: string
}

export interface SupportTicket {
  id: string
  subject: string
  status: string
  createdAt: string
  user: { firstName: string; lastName: string; email: string }
  _count: { messages: number }
}

export interface AuditLog {
  id: string
  action: string
  resource: string
  resourceId: string
  createdAt: string
  user: { firstName: string; lastName: string; email: string } | null
}

// ─── Admin API Service ─────────────────────────────────────────────────────

export const adminService = {
  // Dashboard
  async getDashboard(): Promise<AdminDashboard> {
    const { data } = await api.get('/admin/dashboard')
    return data.data
  },

  // Sellers
  async getSellers(): Promise<AdminSeller[]> {
    const { data } = await api.get('/admin/sellers')
    return data.data
  },

  // Orders
  async getOrders(): Promise<AdminOrder[]> {
    const { data } = await api.get('/admin/orders')
    return data.data
  },

  // Transactions
  async getTransactions(): Promise<AdminTransaction[]> {
    const { data } = await api.get('/admin/transactions')
    return data.data
  },

  // Disputes
  async getDisputes(): Promise<AdminDispute[]> {
    const { data } = await api.get('/admin/disputes')
    return data.data
  },

  // Customers
  async getCustomers(): Promise<AdminCustomer[]> {
    const { data } = await api.get('/admin/customers')
    return data.data
  },

  // Logistics
  async getLogistics(): Promise<LogisticsData[]> {
    const { data } = await api.get('/admin/logistics')
    return data.data
  },

  // Sourcing
  async getSourcing(): Promise<SourcingRequest[]> {
    const { data } = await api.get('/admin/sourcing')
    return data.data
  },

  // Promotions
  async getPromotions(): Promise<Promotion[]> {
    const { data } = await api.get('/admin/promotions')
    return data.data
  },

  async createPromotion(payload: any): Promise<Promotion> {
    const { data } = await api.post('/admin/promotions', payload)
    return data.data
  },

  async togglePromotion(id: string, isActive: boolean): Promise<Promotion> {
    const { data } = await api.patch(`/admin/promotions/${id}`, { isActive })
    return data.data
  },

  async updatePromotion(id: string, payload: any): Promise<Promotion> {
    const { data } = await api.patch(`/admin/promotions/${id}`, payload)
    return data.data
  },

  async deletePromotion(id: string): Promise<void> {
    await api.delete(`/admin/promotions/${id}`)
  },

  // Subscriptions
  async getSubscriptions(): Promise<SubscriptionData> {
    const { data } = await api.get('/admin/subscriptions')
    return data.data
  },

  // Settings
  async getSettings(): Promise<SystemSetting[]> {
    const { data } = await api.get('/admin/settings')
    return data.data
  },

  async updateSetting(key: string, value: unknown): Promise<SystemSetting> {
    const { data } = await api.patch(`/admin/settings/${key}`, { value })
    return data.data
  },

  // Support Tickets
  async getTickets(): Promise<SupportTicket[]> {
    const { data } = await api.get('/admin/tickets')
    return data.data
  },

  // Audit Logs
  async getAuditLogs(): Promise<AuditLog[]> {
    const { data } = await api.get('/admin/audit')
    return data.data
  },

  // Revenue Analytics
  async getRevenueAnalytics(): Promise<RevenueAnalytics> {
    const { data } = await api.get('/admin/analytics')
    return data.data
  },

  // Riders
  async getRiders(): Promise<AdminRider[]> {
    const { data } = await api.get('/admin/riders')
    return data.data
  },

  // Products
  async getProducts(): Promise<AdminProduct[]> {
    const { data } = await api.get('/admin/products')
    return data.data
  },

  // Staff
  async getStaff(): Promise<AdminStaff[]> {
    const { data } = await api.get('/admin/staff')
    return data.data
  },

  async createStaff(payload: any): Promise<any> {
    const { data } = await api.post('/admin/staff', payload)
    return data.data
  },

  async updateStaffPermissions(userId: string, permissions: string[]): Promise<any> {
    const { data } = await api.patch(`/admin/staff/${userId}/permissions`, { permissions })
    return data.data
  },

  // My permissions
  async getMyPermissions(): Promise<string[]> {
    const { data } = await api.get('/admin/me/permissions')
    return data.data.permissions ?? data.data
  },

  async dashboard() { return adminService.getDashboard() },
  async sellers() { return adminService.getSellers() },
  async orders() { return adminService.getOrders() },
  async transactions() { return adminService.getTransactions() },
  async disputes() { return adminService.getDisputes() },
  async customers() { return adminService.getCustomers() },
  async riders() { return adminService.getRiders() },
  async products() { return adminService.getProducts() },
  async logistics() { return adminService.getLogistics() },
  async sourcing() { return adminService.getSourcing() },
  async promotions() { return adminService.getPromotions() },
  async subscriptions() { return adminService.getSubscriptions() },
  async settings() { return adminService.getSettings() },
  async tickets() { return adminService.getTickets() },
  async audit() { return adminService.getAuditLogs() },
  async analytics() { return adminService.getRevenueAnalytics() },
  async staff() { return adminService.getStaff() },

  /** Create / invite a seller account. Returns a temp password if none was given. */
  async inviteSeller(payload: { email: string; firstName: string; lastName: string; phone?: string; password?: string }) {
    const { data } = await api.post('/admin/sellers', payload)
    return data.data
  },

  /** Approve / verify a store. */
  async verifyStore(storeId: string) {
    const { data } = await api.post(`/stores/${storeId}/verify`, {})
    return data.data
  },

  /** Resolve a dispute (RESOLVED_BUYER → refund, RESOLVED_SELLER → release). */
  async resolveDispute(disputeId: string, resolutionStatus: string, resolutionNotes: string) {
    const { data } = await api.post(`/escrow/disputes/${disputeId}/resolve`, { resolutionStatus, resolutionNotes })
    return data.data
  },

  async integrations() {
    const { data } = await api.get('/admin/integrations')
    return data.data
  },
}
