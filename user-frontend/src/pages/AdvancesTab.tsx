import { useQuery } from '@tanstack/react-query';
import { Loader2, HandCoins } from 'lucide-react';
import { farmerApi, unwrapData } from '../api/client';
import { useFarmerI18n } from '../i18n/translations';
import type { FarmerAdvanceItem } from '../types/farmer';

interface AdvancesTabProps {
  adminId: string;
}

export function AdvancesTab({ adminId }: AdvancesTabProps) {
  const { t } = useFarmerI18n();
  const { data, isLoading } = useQuery({
    queryKey: ['farmer', 'advances', adminId],
    queryFn: async () => {
      const res = await farmerApi.get('/advances', { params: { adminId } });
      return unwrapData<{
        summary: { totalOriginal: number; totalRecovered: number; totalPending: number };
        advances: FarmerAdvanceItem[];
      }>(res);
    },
  });

  if (isLoading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center gap-2 text-gray-500 text-sm">
        <Loader2 className="w-6 h-6 animate-spin text-[#0052cc]" />
        <span>Loading advance ledger...</span>
      </div>
    );
  }

  const summary = data?.summary || { totalOriginal: 0, totalRecovered: 0, totalPending: 0 };
  const advances = data?.advances || [];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="text-[10px] font-bold uppercase text-gray-500">{t.advTaken}</div>
          <div className="text-xl font-black text-[#091e42] mt-1">
            ₹{summary.totalOriginal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="text-[10px] font-bold uppercase text-gray-500">{t.advRecovered}</div>
          <div className="text-xl font-black text-emerald-700 mt-1">
            ₹{summary.totalRecovered.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="text-[10px] font-bold uppercase text-gray-500">{t.advPending}</div>
          <div className="text-xl font-black text-red-700 mt-1">
            ₹{summary.totalPending.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {advances.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-xs text-gray-400">
          <HandCoins className="w-8 h-8 mx-auto mb-2 text-gray-300" />
          No advances recorded for this dairy.
        </div>
      ) : (
        <div className="space-y-4">
          {advances.map((adv) => (
            <div key={adv.id} className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                <div>
                  <span className="font-mono font-bold text-xs text-[#0052cc]">
                    #{adv.advanceNumber}
                  </span>
                  <div className="text-xs text-gray-500 mt-0.5">
                    Given on {new Date(adv.givenDate).toLocaleDateString('en-IN')}
                    {adv.notes ? ` · ${adv.notes}` : ''}
                  </div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    adv.status === 'ACTIVE'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {adv.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <span className="text-gray-500 block">Original</span>
                  <strong className="font-mono text-[#091e42]">₹{adv.originalAmount.toFixed(2)}</strong>
                </div>
                <div>
                  <span className="text-gray-500 block">Recovered</span>
                  <strong className="font-mono text-emerald-700">₹{adv.recoveredAmount.toFixed(2)}</strong>
                </div>
                <div>
                  <span className="text-gray-500 block">Pending</span>
                  <strong className="font-mono text-red-700">₹{adv.pendingAmount.toFixed(2)}</strong>
                </div>
              </div>

              {adv.transactions.length > 0 && (
                <div className="pt-2 border-t border-gray-100 space-y-1.5 text-[11px]">
                  <div className="font-bold text-gray-500 uppercase text-[10px]">
                    Repayment / Deduction History
                  </div>
                  {adv.transactions.map((t) => (
                    <div key={t.id} className="flex items-center justify-between text-gray-700">
                      <span>
                        {new Date(t.createdAt).toLocaleDateString('en-IN')} · {t.type}
                        {t.notes ? ` (${t.notes})` : ''}
                      </span>
                      <span className="font-mono font-bold">₹{t.amount.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
