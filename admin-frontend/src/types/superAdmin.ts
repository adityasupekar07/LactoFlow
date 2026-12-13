export type SuperAdminRole = 'SUPER_ADMIN' | 'BILLING_ADMIN' | 'SUPPORT_READONLY';
export type DairyAccountStatus = 'ACTIVE' | 'SUSPENDED' | 'TRIAL' | 'EXPIRED';
export type SubscriptionBillingCycle = 'MONTHLY' | 'YEARLY';
export type SubscriptionStatus = 'ACTIVE' | 'TRIAL' | 'EXPIRED' | 'CANCELLED';
export type SubscriptionPaymentStatus = 'PAID' | 'PENDING' | 'FAILED' | 'REFUNDED';

export interface SuperAdminUser {
  id: string;
  name: string;
  email: string;
  role: SuperAdminRole;
}

export interface PlatformOverview {
  dairies: {
    total: number;
    active: number;
    suspended: number;
    trial: number;
    expired: number;
  };
  revenue: {
    totalCollected: number;
    totalPaidCount: number;
    last30DaysCollected: number;
    estimatedMrr: number;
    activeSubscriptions: number;
  };
  platformUsage: {
    totalFarmers: number;
    totalMilkEntries: number;
    totalMilkLitres: number;
    totalMilkValuation: number;
  };
  expiringSoon: Array<{
    id: string;
    endDate: string;
    billingCycle: SubscriptionBillingCycle;
    admin: { id: string; dairyName: string; ownerName: string; mobile: string };
    plan: { id: string; name: string; code: string };
  }>;
  recentDairies: Array<{
    id: string;
    dairyName: string;
    ownerName: string;
    district: string;
    accountStatus: DairyAccountStatus;
    createdAt: string;
  }>;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  priceMonthly: number | string;
  priceYearly: number | string;
  maxFarmers: number;
  aiEnabled: boolean;
  features?: string[] | null;
  isActive: boolean;
  _count?: { subscriptions: number };
}

export interface RegisteredDairy {
  id: string;
  ownerName: string;
  mobile: string;
  dairyName: string;
  village: string;
  taluka: string;
  district: string;
  state: string;
  collectionType: string;
  milkType: string;
  paymentPeriod: string;
  accountStatus: DairyAccountStatus;
  statusReason?: string | null;
  daysRemaining?: number;
  createdAt: string;
  _count?: {
    customers: number;
    rateCharts: number;
    billSettlements: number;
  };
  subscriptions?: Array<{
    id: string;
    status: SubscriptionStatus;
    billingCycle: SubscriptionBillingCycle;
    startDate: string;
    endDate: string;
    plan: { id: string; name: string; code: string; priceMonthly: number | string; priceYearly: number | string };
  }>;
}

export interface SubscriptionPaymentRecord {
  id: string;
  adminId: string;
  amount: number | string;
  currency: string;
  paymentMethod: string;
  referenceNo?: string | null;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  verifiedAt?: string | null;
  status: SubscriptionPaymentStatus;
  paidAt: string;
  notes?: string | null;
  admin?: { id: string; dairyName: string; ownerName: string; mobile: string };
  subscription?: { id: string; billingCycle: SubscriptionBillingCycle; plan?: { name: string; code: string } };
  recordedBy?: { id: string; name: string; email: string } | null;
}

export interface TeamAdminMember {
  id: string;
  name: string;
  email: string;
  role: SuperAdminRole;
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  details?: Record<string, unknown> | null;
  ipAddress?: string | null;
  createdAt: string;
  superAdmin?: { id: string; name: string; email: string; role: SuperAdminRole };
}
