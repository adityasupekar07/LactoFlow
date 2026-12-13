import { useQuery } from '@tanstack/react-query';
import { Loader2, ShoppingBag } from 'lucide-react';
import { farmerApi, unwrapData } from '../api/client';
import { useFarmerI18n } from '../i18n/translations';
import type { FarmerFeedSaleItem } from '../types/farmer';

interface FeedSalesTabProps {
  adminId: string;
}

export function FeedSalesTab({ adminId }: FeedSalesTabProps) {
  const { t } = useFarmerI18n();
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
        <div className="overflow-x-auto">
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
              {sales.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    <ShoppingBag className="w-7 h-7 mx-auto mb-2 text-gray-300" />
                    No cattle feed sales recorded.
                  </td>
                </tr>
              ) : (
                sales.map((s) => (
                  <tr key={s.id} className="hover:bg-blue-50/20">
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
                        {s.isCashPayment ? 'Cash' : s.pendingAmount <= 0 ? 'Settled' : 'Credit'}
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
