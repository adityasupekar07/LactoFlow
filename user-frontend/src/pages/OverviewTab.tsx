import { useQuery } from '@tanstack/react-query';
import {
  Milk,
  Wallet,
  HandCoins,
  ShoppingBag,
  TrendingUp,
  Loader2,
  Sun,
  Moon,
} from 'lucide-react';
import { farmerApi, unwrapData } from '../api/client';
import { useFarmerI18n } from '../i18n/translations';
import type { FarmerOverviewData } from '../types/farmer';

interface OverviewTabProps {
  adminId: string;
  onNavigateTab: (tab: 'milk' | 'advances' | 'feed' | 'settlements') => void;
}

export function OverviewTab({ adminId, onNavigateTab }: OverviewTabProps) {
  const { t } = useFarmerI18n();
  const { data, isLoading, error } = useQuery({
    queryKey: ['farmer', 'overview', adminId],
    queryFn: async () => {
      const res = await farmerApi.get('/overview', { params: { adminId } });
      return unwrapData<FarmerOverviewData>(res);
    },
  });

  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center gap-2 text-gray-500 text-sm">
        <Loader2 className="w-6 h-6 animate-spin text-[#0052cc]" />
        <span>Loading your dairy analytics...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold">
        {(error as Error)?.message || 'Unable to load dairy overview.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Farmer Profile Banner */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#0052cc]">
            Farmer #{data.farmer.code} · {data.farmer.milkType}
          </div>
          <h2 className="text-xl font-extrabold text-[#091e42] mt-0.5">{data.farmer.name}</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            {data.dairy.dairyName} ({data.dairy.village}, {data.dairy.district}) · Cycle:{' '}
            <strong>{data.dairy.paymentPeriod}</strong>
          </p>
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-right">
          <div className="text-[10px] font-bold uppercase text-emerald-700">
            {t.estNetPayable}
          </div>
          <div className="text-2xl font-black text-emerald-800">
            ₹{data.dues.estimatedNetPayable.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab('milk')}
          className="bg-white rounded-xl border border-gray-200 p-4 text-left hover:border-[#0052cc] transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase text-gray-500">{t.todaysMilk}</span>
            <Milk className="w-4 h-4 text-[#0052cc]" />
          </div>
          <div className="text-xl font-black text-[#091e42] mt-1">
            {data.today.litres.toFixed(2)} L
          </div>
          <div className="text-[11px] text-gray-500 mt-0.5">
            ₹{data.today.amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })} ({data.today.entries} entries)
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('milk')}
          className="bg-white rounded-xl border border-gray-200 p-4 text-left hover:border-[#0052cc] transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase text-gray-500">{t.unsettledMilk}</span>
            <Wallet className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-black text-[#091e42] mt-1">
            ₹{data.unsettled.amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-gray-500 mt-0.5">
            {data.unsettled.litres.toFixed(2)} L ({data.unsettled.entries} entries)
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('feed')}
          className="bg-white rounded-xl border border-gray-200 p-4 text-left hover:border-[#0052cc] transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase text-gray-500">{t.pendingFeedDues}</span>
            <ShoppingBag className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-black text-[#091e42] mt-1">
            ₹{data.dues.pendingFeedDues.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-gray-500 mt-0.5">Click to view feed purchases</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('advances')}
          className="bg-white rounded-xl border border-gray-200 p-4 text-left hover:border-[#0052cc] transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase text-gray-500">{t.advanceBalance}</span>
            <HandCoins className="w-4 h-4 text-red-600" />
          </div>
          <div className="text-xl font-black text-[#091e42] mt-1">
            ₹{data.dues.pendingAdvanceBalance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-gray-500 mt-0.5">Click to view advance ledger</div>
        </button>
      </div>

      {/* All-Time Summary Strip */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2 font-bold text-[#091e42]">
          <TrendingUp className="w-4 h-4 text-[#0052cc]" />
          <span>{t.lifetimeSummary}</span>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-gray-600">
          <span>
            {t.totalLitres}:{' '}
            <strong className="text-[#091e42]">{data.allTime.litres.toLocaleString('en-IN')} L</strong>
          </span>
          <span>
            {t.totalMilkValue}:{' '}
            <strong className="text-[#091e42]">
              ₹{data.allTime.amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </strong>
          </span>
          <span>
            {t.entries}: <strong className="text-[#091e42]">{data.allTime.entries}</strong>
          </span>
        </div>
      </div>

      {/* Recent Milk Entries */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between bg-gray-50/70">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#091e42]">
            {t.recentCollections}
          </h3>
          <button
            type="button"
            onClick={() => onNavigateTab('milk')}
            className="text-xs font-bold text-[#0052cc] hover:underline cursor-pointer"
          >
            {t.viewAll}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-gray-200 text-[10px] font-bold uppercase text-gray-500">
                <th className="py-2.5 px-4">{t.date}</th>
                <th className="py-2.5 px-4">{t.shift}</th>
                <th className="py-2.5 px-4 text-right">{t.qty}</th>
                <th className="py-2.5 px-4 text-right">{t.fatSnf}</th>
                <th className="py-2.5 px-4 text-right">{t.rateL}</th>
                <th className="py-2.5 px-4 text-right">{t.amount}</th>
                <th className="py-2.5 px-4">{t.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.recentEntries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-400">
                    No milk entries recorded yet.
                  </td>
                </tr>
              ) : (
                data.recentEntries.map((e) => (
                  <tr key={e.id} className="hover:bg-blue-50/20">
                    <td className="py-2.5 px-4 font-mono text-gray-700">
                      {new Date(e.date).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="inline-flex items-center gap-1 font-semibold text-gray-700">
                        {e.shift === 'MORNING' ? (
                          <Sun className="w-3.5 h-3.5 text-amber-500" />
                        ) : (
                          <Moon className="w-3.5 h-3.5 text-indigo-500" />
                        )}
                        {e.shift}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold">
                      {e.quantity.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-gray-600">
                      {e.fat.toFixed(1)}% / {e.snf.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-gray-600">
                      ₹{e.rate.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-bold text-[#091e42]">
                      ₹{e.totalAmount.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          e.isSettled
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {e.isSettled ? t.settled : t.pending}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
