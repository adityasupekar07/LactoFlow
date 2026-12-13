import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, HandCoins, ArrowLeft, ChevronRight } from 'lucide-react';
import { farmerApi, unwrapData } from '../api/client';
import { useFarmerI18n } from '../i18n/translations';
import type { FarmerAdvanceItem } from '../types/farmer';

interface AdvancesTabProps {
  adminId: string;
}

export function AdvancesTab({ adminId }: AdvancesTabProps) {
  const { t } = useFarmerI18n();
  const [selectedAdvance, setSelectedAdvance] = useState<FarmerAdvanceItem | null>(null);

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

  if (selectedAdvance) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setSelectedAdvance(null)}
          className="px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-xs font-bold text-[#091e42] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to {t.tabAdvances}
        </button>

        <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-2xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-4">
            <div>
              <span className="font-mono font-bold text-xs text-[#0052cc]">
                #{selectedAdvance.advanceNumber}
              </span>
              <h2 className="text-lg font-extrabold text-[#091e42] mt-0.5">
                {new Date(selectedAdvance.givenDate).toLocaleDateString('en-IN')}
              </h2>
              {selectedAdvance.notes && (
                <p className="text-xs text-gray-500 mt-0.5">{selectedAdvance.notes}</p>
              )}
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                selectedAdvance.status === 'ACTIVE'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {selectedAdvance.status}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-100">
              <span className="text-gray-500 block">{t.advTaken}</span>
              <strong className="text-lg font-black text-[#091e42] font-mono">
                ₹{selectedAdvance.originalAmount.toFixed(2)}
              </strong>
            </div>
            <div className="bg-emerald-50 rounded-xl p-3.5 border border-emerald-100">
              <span className="text-emerald-700 block font-semibold">{t.advRecovered}</span>
              <strong className="text-lg font-black text-emerald-800 font-mono">
                ₹{selectedAdvance.recoveredAmount.toFixed(2)}
              </strong>
            </div>
            <div className="bg-red-50 rounded-xl p-3.5 border border-red-100">
              <span className="text-red-700 block font-semibold">{t.advPending}</span>
              <strong className="text-lg font-black text-red-800 font-mono">
                ₹{selectedAdvance.pendingAmount.toFixed(2)}
              </strong>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-gray-100">
            <div className="text-[11px] font-bold uppercase text-gray-500">
              Repayment / Deduction Ledger
            </div>
            {selectedAdvance.transactions.length === 0 ? (
              <p className="text-xs text-gray-400 py-3">No repayments recorded yet.</p>
            ) : (
              <div className="divide-y divide-gray-100 text-xs">
                {selectedAdvance.transactions.map((tx) => (
                  <div key={tx.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-[#091e42]">{tx.type}</span>
                      <span className="text-gray-500 ml-2">
                        {new Date(tx.createdAt).toLocaleDateString('en-IN')}
                      </span>
                      {tx.notes && <div className="text-[11px] text-gray-500">{tx.notes}</div>}
                    </div>
                    <strong className="font-mono text-[#091e42]">₹{tx.amount.toFixed(2)}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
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
        <div className="space-y-3">
          {advances.map((adv) => (
            <button
              key={adv.id}
              type="button"
              onClick={() => setSelectedAdvance(adv)}
              className="w-full text-left bg-white rounded-2xl border border-gray-200 hover:border-[#0052cc] p-5 space-y-3 cursor-pointer transition"
            >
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
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      adv.status === 'ACTIVE'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {adv.status}
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </div>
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
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
