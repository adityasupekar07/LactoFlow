import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, ShoppingBag, ArrowLeft, ChevronRight } from 'lucide-react';
import { farmerApi, unwrapData } from '../api/client';
import { useFarmerI18n } from '../i18n/translations';
import type { FarmerFeedSaleItem } from '../types/farmer';

interface FeedSalesTabProps {
  adminId: string;
}

export function FeedSalesTab({ adminId }: FeedSalesTabProps) {
  const { t } = useFarmerI18n();
  const [selectedSale, setSelectedSale] = useState<FarmerFeedSaleItem | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['farmer', 'feed-sales', adminId],
    queryFn: async () => {
      const res = await farmerApi.get('/feed-sales', { params: { adminId } });
      return unwrapData<{
        summary: { totalAmount: number; totalPaid: number; totalPending: number };
        sales: FarmerFeedSaleItem[];
      }>(res);
    },
  });

  if (isLoading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center gap-2 text-gray-500 text-sm">
        <Loader2 className="w-6 h-6 animate-spin text-[#0052cc]" />
        <span>Loading cattle feed purchases...</span>
      </div>
    );
  }

  if (selectedSale) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setSelectedSale(null)}
          className="px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-xs font-bold text-[#091e42] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to {t.tabFeed}
        </button>

        <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-4">
            <div>
              <h2 className="text-lg font-extrabold text-[#091e42]">{selectedSale.foodName}</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                {new Date(selectedSale.saleDate).toLocaleDateString('en-IN')}
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                selectedSale.pendingAmount <= 0
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {selectedSale.isCashPayment ? 'Cash' : selectedSale.pendingAmount <= 0 ? t.settled : 'Credit'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100">
              <span className="text-gray-500 block">Quantity</span>
              <strong className="text-lg font-black text-[#091e42] font-mono">
                {selectedSale.quantity}
              </strong>
            </div>
            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100">
              <span className="text-gray-500 block">Rate</span>
              <strong className="text-lg font-black text-[#091e42] font-mono">
                ₹{selectedSale.sellRate.toFixed(2)}
              </strong>
            </div>
            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100">
              <span className="text-gray-500 block">{t.amount}</span>
              <strong className="text-lg font-black text-[#091e42] font-mono">
                ₹{selectedSale.totalAmount.toFixed(2)}
              </strong>
            </div>
            <div className="bg-emerald-50 rounded-xl p-3.5 border border-emerald-100">
              <span className="text-emerald-700 block font-semibold">{t.feedPaid}</span>
              <strong className="text-lg font-black text-emerald-800 font-mono">
                ₹{selectedSale.amountPaid.toFixed(2)}
              </strong>
            </div>
            <div className="bg-amber-50 rounded-xl p-3.5 border border-amber-100">
              <span className="text-amber-700 block font-semibold">{t.feedDue}</span>
              <strong className="text-lg font-black text-amber-800 font-mono">
                ₹{selectedSale.pendingAmount.toFixed(2)}
              </strong>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const summary = data?.summary || { totalAmount: 0, totalPaid: 0, totalPending: 0 };
  const sales = data?.sales || [];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="text-[10px] font-bold uppercase text-gray-500">{t.feedPurchased}</div>
          <div className="text-xl font-black text-[#091e42] mt-1">
            ₹{summary.totalAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="text-[10px] font-bold uppercase text-gray-500">{t.feedPaid}</div>
          <div className="text-xl font-black text-emerald-700 mt-1">
            ₹{summary.totalPaid.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="text-[10px] font-bold uppercase text-gray-500">{t.feedDue}</div>
          <div className="text-xl font-black text-amber-700 mt-1">
            ₹{summary.totalPending.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        {sales.length === 0 ? (
          <div className="py-12 text-center text-gray-400 text-xs">
            <ShoppingBag className="w-7 h-7 mx-auto mb-2 text-gray-300" />
            No cattle feed sales recorded.
          </div>
        ) : (
          <>
            <div className="divide-y divide-gray-100 sm:hidden">
              {sales.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSale(s)}
                  className="w-full p-4 text-left flex items-center justify-between gap-3 hover:bg-blue-50/30 cursor-pointer"
                >
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-[#091e42]">{s.foodName}</div>
                    <div className="text-[11px] text-gray-500 font-mono">
                      {new Date(s.saleDate).toLocaleDateString('en-IN')} · Qty {s.quantity} @ ₹{s.sellRate}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <div className="text-xs font-black text-[#091e42] font-mono">
                        ₹{s.totalAmount.toFixed(2)}
                      </div>
                      <span className="text-[10px] font-bold text-amber-700">
                        Due ₹{s.pendingAmount.toFixed(2)}
                      </span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </div>
                </button>
              ))}
            </div>

            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-[10px] font-bold uppercase text-gray-500">
                    <th className="py-3 px-4">{t.date}</th>
                    <th className="py-3 px-4">Feed Item</th>
                    <th className="py-3 px-4 text-right">Qty</th>
                    <th className="py-3 px-4 text-right">Rate</th>
                    <th className="py-3 px-4 text-right">{t.amount}</th>
                    <th className="py-3 px-4 text-right">{t.pending}</th>
                    <th className="py-3 px-4">{t.status}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {sales.map((s) => (
                    <tr
                      key={s.id}
                      onClick={() => setSelectedSale(s)}
                      className="hover:bg-blue-50/40 cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono text-gray-700">
                        {new Date(s.saleDate).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-3 px-4 font-bold text-[#091e42]">{s.foodName}</td>
                      <td className="py-3 px-4 text-right font-mono">{s.quantity}</td>
                      <td className="py-3 px-4 text-right font-mono">₹{s.sellRate.toFixed(2)}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold">
                        ₹{s.totalAmount.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-amber-700">
                        ₹{s.pendingAmount.toFixed(2)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            s.pendingAmount <= 0
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {s.isCashPayment ? 'Cash' : s.pendingAmount <= 0 ? t.settled : 'Credit'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
