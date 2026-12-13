import { useQuery } from '@tanstack/react-query';
import {
  Building2,
  CheckCircle2,
  Ban,
  IndianRupee,
  Users,
  Milk,
  CalendarClock,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { adminApi, unwrapData } from '../api/client';
import type { PlatformOverview } from '../types/superAdmin';

export function AnalyticsOverviewPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['super-admin', 'analytics', 'overview'],
    queryFn: async () => {
      const res = await adminApi.get('/analytics/overview');
      return unwrapData<PlatformOverview>(res);
    },
  });

  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-3 text-gray-500 text-sm">
        <Loader2 className="w-7 h-7 animate-spin text-[#0052cc]" />
        <span>Loading platform analytics...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-red-600" />
          <span>{(error as Error)?.message || 'Failed to load platform analytics.'}</span>
        </div>
        <button
          type="button"
          onClick={() => void refetch()}
          className="px-3 py-1.5 bg-white border border-red-200 rounded-lg text-xs font-bold hover:bg-red-100 cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Registered Dairies</p>
            <p className="text-2xl font-black text-[#091e42] mt-1">{data.dairies.total}</p>
            <p className="text-[11px] text-emerald-700 font-semibold mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> {data.dairies.active} Active · {data.dairies.trial} Trial
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#0052cc] flex items-center justify-center">
            <Building2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Suspended / Expired</p>
            <p className="text-2xl font-black text-red-700 mt-1">
              {data.dairies.suspended + data.dairies.expired}
            </p>
            <p className="text-[11px] text-gray-500 mt-1">
              {data.dairies.suspended} Suspended · {data.dairies.expired} Expired
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
            <Ban className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Subscription Revenue</p>
            <p className="text-2xl font-black text-emerald-700 mt-1">
              ₹{data.revenue.totalCollected.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-gray-500 mt-1">
              Est. MRR: ₹{data.revenue.estimatedMrr.toLocaleString('en-IN')} · {data.revenue.activeSubscriptions} active
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Platform Milk Volume</p>
            <p className="text-2xl font-black text-[#091e42] mt-1">
              {data.platformUsage.totalMilkLitres.toLocaleString('en-IN', { maximumFractionDigits: 1 })} L
            </p>
            <p className="text-[11px] text-gray-500 mt-1 flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> {data.platformUsage.totalFarmers} Farmers · {data.platformUsage.totalMilkEntries} entries
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Milk className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Upcoming Renewals + Recent Dairies */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-200 flex items-center gap-2 bg-gray-50/70">
            <CalendarClock className="w-4 h-4 text-amber-600" />
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#091e42]">
              Upcoming Renewals (Next 30 Days)
            </h3>
          </div>
          <div className="p-4">
            {data.expiringSoon.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-6">No subscriptions expiring in the next 30 days.</p>
            ) : (
              <div className="divide-y divide-gray-100 text-xs">
                {data.expiringSoon.map((sub) => (
                  <div key={sub.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#091e42]">{sub.admin.dairyName}</div>
                      <div className="text-gray-500">{sub.admin.ownerName} · {sub.plan.name}</div>
                    </div>
                    <div className="text-right font-mono font-semibold text-amber-700">
                      {new Date(sub.endDate).toLocaleDateString('en-IN')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-200 flex items-center gap-2 bg-gray-50/70">
            <Building2 className="w-4 h-4 text-[#0052cc]" />
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#091e42]">
              Recently Registered Dairies
            </h3>
          </div>
          <div className="p-4">
            <div className="divide-y divide-gray-100 text-xs">
              {data.recentDairies.map((d) => (
                <div key={d.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-[#091e42]">{d.dairyName}</div>
                    <div className="text-gray-500">{d.ownerName} · {d.district}</div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      d.accountStatus === 'ACTIVE'
                        ? 'bg-emerald-100 text-emerald-800'
                        : d.accountStatus === 'SUSPENDED'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {d.accountStatus}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
