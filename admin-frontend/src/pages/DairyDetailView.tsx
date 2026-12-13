import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Building2,
  Users,
  Milk,
  FileSpreadsheet,
  Receipt,
  CreditCard,
  Clock,
  CheckCircle2,
  Ban,
  RefreshCw,
  CalendarPlus,
  Edit3,
  Loader2,
  Phone,
  MapPin,
} from 'lucide-react';
import { adminApi, unwrapData } from '../api/client';
import { useSuperAdminAuthStore } from '../store/useSuperAdminAuthStore';
import type { DairyAccountStatus, RegisteredDairy, SubscriptionPaymentRecord } from '../types/superAdmin';

interface DairyDetailPayload extends RegisteredDairy {
  collectionShift: string;
  updatedAt: string;
  _count: {
    customers: number;
    rateCharts: number;
    billSettlements: number;
    foodSales: number;
    advances: number;
  };
  milkStats?: {
    totalEntries: number;
    totalLitres: number;
    totalAmount: number;
  };
  subscriptionPayments: SubscriptionPaymentRecord[];
}

interface DairyDetailViewProps {
  dairyId: string;
  onBack: () => void;
  onEdit: (dairy: RegisteredDairy) => void;
  onRenew: (dairy: RegisteredDairy) => void;
  onExtend: (dairy: RegisteredDairy) => void;
  onChangeStatus: (dairy: RegisteredDairy, nextStatus: DairyAccountStatus) => void;
}

export function DairyDetailView({
  dairyId,
  onBack,
  onEdit,
  onRenew,
  onExtend,
  onChangeStatus,
}: DairyDetailViewProps) {
  const { superAdmin } = useSuperAdminAuthStore();
  const isSuperAdmin = superAdmin?.role === 'SUPER_ADMIN';
  const canBill = isSuperAdmin || superAdmin?.role === 'BILLING_ADMIN';

  const { data: dairy, isLoading } = useQuery({
    queryKey: ['super-admin', 'dairy-detail', dairyId],
    queryFn: async () => {
      const res = await adminApi.get(`/dairies/${dairyId}`);
      return unwrapData<{ dairy: DairyDetailPayload }>(res).dairy;
    },
  });

  if (isLoading || !dairy) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-2 text-gray-500 text-sm">
        <Loader2 className="w-6 h-6 animate-spin text-[#0052cc]" />
        <span>Loading dairy access &amp; details...</span>
      </div>
    );
  }

  const activeSub = dairy.subscriptions?.[0];

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-xs font-bold text-[#091e42] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to All Dairies
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => onEdit(dairy)}
              className="px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" /> Edit Details
            </button>
          )}
          {canBill && (
            <>
              <button
                type="button"
                onClick={() => onExtend(dairy)}
                className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CalendarPlus className="w-3.5 h-3.5" /> Extend Till Date
              </button>
              <button
                type="button"
                onClick={() => onRenew(dairy)}
                className="px-3.5 py-2 rounded-xl bg-[#0052cc] hover:bg-[#0747a6] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Renew / Assign Plan
              </button>
            </>
          )}
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() =>
                onChangeStatus(dairy, dairy.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE')
              }
              className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                dairy.accountStatus === 'ACTIVE' || dairy.accountStatus === 'TRIAL'
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              {dairy.accountStatus === 'ACTIVE' || dairy.accountStatus === 'TRIAL' ? (
                <>
                  <Ban className="w-3.5 h-3.5" /> Suspend Access
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Activate Access
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Header Profile Card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Building2 className="w-5 h-5 text-[#0052cc]" />
            <h2 className="text-xl font-extrabold text-[#091e42]">{dairy.dairyName}</h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                dairy.accountStatus === 'ACTIVE'
                  ? 'bg-emerald-100 text-emerald-800'
                  : dairy.accountStatus === 'TRIAL'
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-red-100 text-red-800'
              }`}
            >
              {dairy.accountStatus}
            </span>
          </div>
          <div className="text-xs text-gray-600 flex flex-wrap items-center gap-4">
            <span className="font-semibold text-[#091e42]">Owner: {dairy.ownerName}</span>
            <span className="inline-flex items-center gap-1 font-mono">
              <Phone className="w-3.5 h-3.5 text-gray-400" /> {dairy.mobile}
            </span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-gray-400" />
              {dairy.village}, {dairy.taluka}, {dairy.district}, {dairy.state}
            </span>
          </div>
          {dairy.statusReason && (
            <p className="text-xs text-red-700 font-medium pt-1">Status Note: {dairy.statusReason}</p>
          )}
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex items-center gap-3 shrink-0">
          <Clock className="w-5 h-5 text-[#0052cc]" />
          <div>
            <div className="text-[10px] font-bold uppercase text-gray-500">
              {activeSub ? `${activeSub.plan.name} (${activeSub.status})` : 'No Active Plan'}
            </div>
            <div className="text-base font-black text-[#091e42]">
              {dairy.daysRemaining ?? 0} days remaining
            </div>
          </div>
        </div>
      </div>

      {/* Operational Counts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase text-gray-500">Customers (Farmers)</p>
            <p className="text-2xl font-black text-[#091e42] mt-1">{dairy._count?.customers ?? 0}</p>
          </div>
          <Users className="w-6 h-6 text-[#0052cc]" />
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase text-gray-500">Total Milk Collected</p>
            <p className="text-2xl font-black text-[#091e42] mt-1">
              {(dairy.milkStats?.totalLitres ?? 0).toLocaleString('en-IN', { maximumFractionDigits: 1 })} L
            </p>
            <p className="text-[11px] text-gray-500">{dairy.milkStats?.totalEntries ?? 0} entries</p>
          </div>
          <Milk className="w-6 h-6 text-blue-600" />
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase text-gray-500">Rate Charts</p>
            <p className="text-2xl font-black text-[#091e42] mt-1">{dairy._count?.rateCharts ?? 0}</p>
            <p className="text-[11px] text-gray-500">{dairy.milkType} · {dairy.collectionShift}</p>
          </div>
          <FileSpreadsheet className="w-6 h-6 text-amber-600" />
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase text-gray-500">Settlements &amp; Sales</p>
            <p className="text-2xl font-black text-[#091e42] mt-1">{dairy._count?.billSettlements ?? 0}</p>
            <p className="text-[11px] text-gray-500">
              {dairy._count?.foodSales ?? 0} feed sales · {dairy._count?.advances ?? 0} advances
            </p>
          </div>
          <Receipt className="w-6 h-6 text-emerald-600" />
        </div>
      </div>

      {/* Subscription & Payment History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-200 bg-gray-50/70 text-xs font-extrabold uppercase tracking-wider text-[#091e42]">
            Subscription History
          </div>
          <div className="divide-y divide-gray-100 p-4 text-xs">
            {(dairy.subscriptions || []).length === 0 ? (
              <p className="text-gray-400 text-center py-6">No subscriptions recorded.</p>
            ) : (
              dairy.subscriptions!.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-[#091e42]">
                      {s.plan.name} ({s.billingCycle})
                    </div>
                    <div className="text-gray-500">
                      {new Date(s.startDate).toLocaleDateString('en-IN')} –{' '}
                      {new Date(s.endDate).toLocaleDateString('en-IN')}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-[#0052cc]">
                    {s.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-200 bg-gray-50/70 text-xs font-extrabold uppercase tracking-wider text-[#091e42] flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-[#0052cc]" /> Payment History
          </div>
          <div className="divide-y divide-gray-100 p-4 text-xs">
            {dairy.subscriptionPayments.length === 0 ? (
              <p className="text-gray-400 text-center py-6">No payments recorded.</p>
            ) : (
              dairy.subscriptionPayments.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-[#091e42]">
                      ₹{Number(p.amount).toLocaleString('en-IN')} · {p.paymentMethod}
                    </div>
                    <div className="text-gray-500 font-mono text-[11px]">
                      {p.razorpayPaymentId || p.referenceNo || '—'} ·{' '}
                      {new Date(p.paidAt).toLocaleDateString('en-IN')}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      p.status === 'PAID'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {p.status}
                    {p.verifiedAt ? ' · Verified' : ''}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
