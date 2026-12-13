import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Receipt, Printer, X } from 'lucide-react';
import { farmerApi, unwrapData } from '../api/client';
import { useFarmerI18n } from '../i18n/translations';
import type { FarmerSettlementItem } from '../types/farmer';

interface SettlementsTabProps {
  adminId: string;
}

export function SettlementsTab({ adminId }: SettlementsTabProps) {
  const { t } = useFarmerI18n();
  const [selectedBill, setSelectedBill] = useState<FarmerSettlementItem | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['farmer', 'settlements', adminId],
    queryFn: async () => {
      const res = await farmerApi.get('/settlements', { params: { adminId } });
      return unwrapData<{ settlements: FarmerSettlementItem[] }>(res);
    },
  });

  if (isLoading) {
    return (
      <div className="py-16 flex flex-col items-center justify-center gap-2 text-gray-500 text-sm">
        <Loader2 className="w-6 h-6 animate-spin text-[#0052cc]" />
        <span>Loading bill settlements...</span>
      </div>
    );
  }

  const settlements = data?.settlements || [];

  return (
    <div className="space-y-4">
      {settlements.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-xs text-gray-400">
          <Receipt className="w-8 h-8 mx-auto mb-2 text-gray-300" />
          No bill settlements generated yet.
        </div>
      ) : (
        <div className="space-y-3">
          {settlements.map((b) => (
            <div
              key={b.id}
              className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-xs text-[#0052cc]">
                    #{b.settlementNumber}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                    {b.status} · {b.paymentMode}
                  </span>
                </div>
                <div className="text-xs font-semibold text-[#091e42]">
                  Cycle: {new Date(b.cycleStartDate).toLocaleDateString('en-IN')} –{' '}
                  {new Date(b.cycleEndDate).toLocaleDateString('en-IN')}
                </div>
                <div className="text-[11px] text-gray-500">
                  {b.totalLitres.toFixed(2)} L · Avg FAT {b.avgFat.toFixed(1)}% · Gross ₹
                  {b.grossMilkAmount.toFixed(2)} · Deductions ₹
                  {(b.feedDeductionAmount + b.advanceDeductionAmount).toFixed(2)}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-[10px] font-bold uppercase text-gray-500">{t.netPaid}</div>
                  <div className="text-lg font-black text-emerald-700">
                    ₹{b.netPayableAmount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBill(b)}
                  className="px-3 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-[#091e42] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> {t.receipt}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Print-Friendly Bill Modal */}
      {selectedBill && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#091e42]">
                  Bill Settlement #{selectedBill.settlementNumber}
                </h3>
                <p className="text-[11px] text-gray-500">
                  {new Date(selectedBill.cycleStartDate).toLocaleDateString('en-IN')} –{' '}
                  {new Date(selectedBill.cycleEndDate).toLocaleDateString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBill(null)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer print:hidden"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-600">Total Milk Supplied</span>
                <strong className="font-mono">{selectedBill.totalLitres.toFixed(2)} L</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Average FAT / SNF</span>
                <strong className="font-mono">
                  {selectedBill.avgFat.toFixed(1)}% / {selectedBill.avgSnf.toFixed(1)}%
                </strong>
              </div>
              <div className="flex justify-between border-t pt-2">
                <span className="text-gray-600">Gross Milk Amount</span>
                <strong className="font-mono">₹{selectedBill.grossMilkAmount.toFixed(2)}</strong>
              </div>
              <div className="flex justify-between text-amber-700">
                <span>Feed Deduction</span>
                <span className="font-mono">- ₹{selectedBill.feedDeductionAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-red-700">
                <span>Advance Deduction</span>
                <span className="font-mono">- ₹{selectedBill.advanceDeductionAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t pt-2 text-sm font-black text-emerald-700">
                <span>Net Payable ({selectedBill.paymentMode})</span>
                <span className="font-mono">₹{selectedBill.netPayableAmount.toFixed(2)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-[#0052cc] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> {t.print}
              </button>
              <button
                type="button"
                onClick={() => setSelectedBill(null)}
                className="px-4 py-2 rounded-xl bg-gray-100 text-xs font-bold cursor-pointer"
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
