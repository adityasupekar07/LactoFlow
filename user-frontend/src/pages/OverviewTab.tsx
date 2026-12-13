import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Milk,
  HandCoins,
  ShoppingBag,
  Receipt,
  TrendingUp,
  Loader2,
  Sun,
  Moon,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
} from 'lucide-react';
import { farmerApi, unwrapData } from '../api/client';
import { useFarmerI18n } from '../i18n/translations';
import type { FarmerMilkEntry, FarmerOverviewData } from '../types/farmer';

interface OverviewTabProps {
  adminId: string;
  onNavigateTab: (tab: 'milk' | 'advances' | 'feed' | 'settlements') => void;
}

export function OverviewTab({ adminId, onNavigateTab }: OverviewTabProps) {
  const { t } = useFarmerI18n();
  const [selectedEntry, setSelectedEntry] = useState<FarmerMilkEntry | null>(null);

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

  if (selectedEntry) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setSelectedEntry(null)}
          className="px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-xs font-bold text-[#091e42] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to {t.tabOverview}
        </button>

        <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0052cc] flex items-center justify-center">
                {selectedEntry.shift === 'MORNING' ? (
                  <Sun className="w-5 h-5 text-amber-500" />
                ) : (
                  <Moon className="w-5 h-5 text-indigo-500" />
                )}
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#091e42]">
                  {t.tabMilk} — {new Date(selectedEntry.date).toLocaleDateString('en-IN')}
                </h2>
                <p className="text-xs text-gray-500">
                  {selectedEntry.shift} · {selectedEntry.milkType}
                </p>
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                selectedEntry.isSettled
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {selectedEntry.isSettled ? t.settled : t.pending}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100">
              <span className="text-gray-500 block">{t.qty}</span>
              <strong className="text-lg font-black text-[#091e42] font-mono">
                {selectedEntry.quantity.toFixed(2)} L
              </strong>
            </div>
            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100">
              <span className="text-gray-500 block">{t.rateL}</span>
              <strong className="text-lg font-black text-[#091e42] font-mono">
                ₹{selectedEntry.rate.toFixed(2)}
              </strong>
            </div>
            <div className="bg-emerald-50 rounded-xl p-3.5 border border-emerald-100 col-span-2 sm:col-span-1">
              <span className="text-emerald-700 block font-semibold">{t.amount}</span>
              <strong className="text-lg font-black text-emerald-800 font-mono">
                ₹{selectedEntry.totalAmount.toFixed(2)}
              </strong>
            </div>
            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100">
              <span className="text-gray-500 block">FAT %</span>
              <strong className="text-base font-bold text-[#091e42] font-mono">
                {selectedEntry.fat.toFixed(1)}%
              </strong>
            </div>
            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100">
              <span className="text-gray-500 block">SNF %</span>
              <strong className="text-base font-bold text-[#091e42] font-mono">
                {selectedEntry.snf.toFixed(1)}%
              </strong>
            </div>
            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100">
              <span className="text-gray-500 block">Dairy</span>
              <strong className="text-sm font-bold text-[#091e42]">{data.dairy.dairyName}</strong>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Farmer Landing Welcome + Today's Collection Highlight */}
      <div className="bg-gradient-to-br from-[#091e42] via-[#0d2d62] to-[#0052cc] text-white rounded-2xl p-5 sm:p-6 shadow-md space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-200">
              Farmer #{data.farmer.code} · {data.farmer.milkType} · {data.dairy.dairyName}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold mt-0.5">{data.farmer.name}</h2>
            <p className="text-xs text-blue-100/85 mt-0.5">
              {data.dairy.village}, {data.dairy.district} · Cycle: <strong>{data.dairy.paymentPeriod}</strong>
            </p>
          </div>

          <div className="bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-left sm:text-right backdrop-blur-xs">
            <div className="text-[10px] font-bold uppercase text-blue-100">{t.estNetPayable}</div>
            <div className="text-2xl font-black text-white">
              ₹{data.dues.estimatedNetPayable.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </div>
          </div>
        </div>

        {/* Today's Collection Strip */}
        <div className="bg-white/10 border border-white/15 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Milk className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-blue-100">
                {t.todaysMilk} ({new Date().toLocaleDateString('en-IN')})
              </div>
              <div className="text-base sm:text-lg font-black">
                {data.today.litres.toFixed(2)} L · ₹
                {data.today.amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-blue-100">
            <span>
              FAT: <strong className="text-white">{data.today.avgFat.toFixed(1)}%</strong>
            </span>
            <span>
              SNF: <strong className="text-white">{data.today.avgSnf.toFixed(1)}%</strong>
            </span>
            <span>
              {t.entries}: <strong className="text-white">{data.today.entries}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* 4 Quick-Action Option Cards (Milk Collection, Advances, Feed & Sales, Bill Settlements) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab('milk')}
          className="bg-white rounded-xl border border-gray-200 p-4 text-left hover:border-[#0052cc] hover:shadow-md transition cursor-pointer flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase text-gray-500">{t.tabMilk}</span>
            <Milk className="w-4 h-4 text-[#0052cc]" />
          </div>
          <div>
            <div className="text-xl font-black text-[#091e42]">{data.unsettled.litres.toFixed(2)} L</div>
            <div className="text-[11px] text-gray-500 mt-0.5">
              {t.unsettledMilk}: ₹{data.unsettled.amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </div>
          </div>
          <div className="text-[11px] font-bold text-[#0052cc] inline-flex items-center gap-1">
            <span>{t.viewAll}</span>
            <ArrowRight className="w-3 h-3" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('advances')}
          className="bg-white rounded-xl border border-gray-200 p-4 text-left hover:border-[#0052cc] hover:shadow-md transition cursor-pointer flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase text-gray-500">{t.tabAdvances}</span>
            <HandCoins className="w-4 h-4 text-red-600" />
          </div>
          <div>
            <div className="text-xl font-black text-[#091e42]">
              ₹{data.dues.pendingAdvanceBalance.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-gray-500 mt-0.5">{t.advanceBalance}</div>
          </div>
          <div className="text-[11px] font-bold text-[#0052cc] inline-flex items-center gap-1">
            <span>{t.viewAll}</span>
            <ArrowRight className="w-3 h-3" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('feed')}
          className="bg-white rounded-xl border border-gray-200 p-4 text-left hover:border-[#0052cc] hover:shadow-md transition cursor-pointer flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase text-gray-500">{t.tabFeed}</span>
            <ShoppingBag className="w-4 h-4 text-amber-600" />
          </div>
          <div>
            <div className="text-xl font-black text-[#091e42]">
              ₹{data.dues.pendingFeedDues.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-gray-500 mt-0.5">{t.pendingFeedDues}</div>
          </div>
          <div className="text-[11px] font-bold text-[#0052cc] inline-flex items-center gap-1">
            <span>{t.viewAll}</span>
            <ArrowRight className="w-3 h-3" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('settlements')}
          className="bg-white rounded-xl border border-gray-200 p-4 text-left hover:border-[#0052cc] hover:shadow-md transition cursor-pointer flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase text-gray-500">{t.tabSettlements}</span>
            <Receipt className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <div className="text-xl font-black text-emerald-700">
              ₹{data.dues.estimatedNetPayable.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-gray-500 mt-0.5">{t.estNetPayable}</div>
          </div>
          <div className="text-[11px] font-bold text-[#0052cc] inline-flex items-center gap-1">
            <span>{t.viewAll}</span>
            <ArrowRight className="w-3 h-3" />
          </div>
        </button>
      </div>

      {/* Lifetime Summary Strip */}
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

      {/* Recent Milk Entries (Clickable -> Dedicated Entry Detail Page) */}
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

        {/* Mobile Card List */}
        <div className="divide-y divide-gray-100 sm:hidden">
          {data.recentEntries.length === 0 ? (
            <div className="py-8 text-center text-xs text-gray-400">No milk entries recorded yet.</div>
          ) : (
            data.recentEntries.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => setSelectedEntry(e)}
                className="w-full p-4 text-left flex items-center justify-between gap-3 hover:bg-blue-50/30 cursor-pointer"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#091e42]">
                    {e.shift === 'MORNING' ? (
                      <Sun className="w-3.5 h-3.5 text-amber-500" />
                    ) : (
                      <Moon className="w-3.5 h-3.5 text-indigo-500" />
                    )}
                    <span>{new Date(e.date).toLocaleDateString('en-IN')}</span>
                    <span className="text-[10px] text-gray-500 font-semibold">{e.shift}</span>
                  </div>
                  <div className="text-[11px] text-gray-600 font-mono">
                    {e.quantity.toFixed(2)} L · FAT {e.fat.toFixed(1)}% · SNF {e.snf.toFixed(1)}%
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <div className="text-xs font-black text-[#091e42] font-mono">
                      ₹{e.totalAmount.toFixed(2)}
                    </div>
                    <span
                      className={`text-[10px] font-bold ${
                        e.isSettled ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {e.isSettled ? t.settled : t.pending}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </div>
              </button>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden sm:block overflow-x-auto">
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
                  <tr
                    key={e.id}
                    onClick={() => setSelectedEntry(e)}
                    className="hover:bg-blue-50/40 cursor-pointer"
                  >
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
