import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Sun, Moon, ArrowLeft, ChevronRight } from 'lucide-react';
import { farmerApi, unwrapData } from '../api/client';
import { useFarmerI18n } from '../i18n/translations';
import type { FarmerMilkEntry } from '../types/farmer';

interface MilkCollectionTabProps {
  adminId: string;
}

export function MilkCollectionTab({ adminId }: MilkCollectionTabProps) {
  const { t } = useFarmerI18n();
  const [page, setPage] = useState(1);
  const [shift, setShift] = useState<'' | 'MORNING' | 'EVENING'>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<FarmerMilkEntry | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['farmer', 'milk-entries', adminId, page, shift, from, to],
    queryFn: async () => {
      const res = await farmerApi.get('/milk-entries', {
        params: {
          adminId,
          page,
          limit: 15,
          shift: shift || undefined,
          from: from || undefined,
          to: to || undefined,
        },
      });
      return unwrapData<{
        entries: FarmerMilkEntry[];
        pagination: { total: number; page: number; totalPages: number };
      }>(res);
    },
  });

  if (selectedEntry) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setSelectedEntry(null)}
          className="px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-xs font-bold text-[#091e42] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to {t.tabMilk}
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
                  {new Date(selectedEntry.date).toLocaleDateString('en-IN')}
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
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 grid grid-cols-1 sm:flex sm:flex-wrap sm:items-end gap-3 text-xs">
        <div>
          <label className="block font-bold text-gray-600 mb-1">{t.shift}</label>
          <select
            value={shift}
            onChange={(e) => {
              setShift(e.target.value as '' | 'MORNING' | 'EVENING');
              setPage(1);
            }}
            className="w-full sm:w-auto px-3 py-2 rounded-xl border border-gray-200 bg-white font-semibold"
          >
            <option value="">{t.allShifts}</option>
            <option value="MORNING">MORNING</option>
            <option value="EVENING">EVENING</option>
          </select>
        </div>
        <div>
          <label className="block font-bold text-gray-600 mb-1">{t.fromDate}</label>
          <input
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-auto px-3 py-2 rounded-xl border border-gray-200"
          />
        </div>
        <div>
          <label className="block font-bold text-gray-600 mb-1">{t.toDate}</label>
          <input
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-auto px-3 py-2 rounded-xl border border-gray-200"
          />
        </div>
        {(shift || from || to) && (
          <button
            type="button"
            onClick={() => {
              setShift('');
              setFrom('');
              setTo('');
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 font-bold text-gray-700 cursor-pointer"
          >
            {t.clear}
          </button>
        )}
      </div>

      {/* Mobile Cards + Desktop Table */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="py-12 text-center text-gray-400 text-xs">
            <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#0052cc]" />
            Loading milk collection history...
          </div>
        ) : (data?.entries || []).length === 0 ? (
          <div className="py-12 text-center text-gray-400 text-xs">
            No milk entries match your filter.
          </div>
        ) : (
          <>
            <div className="divide-y divide-gray-100 sm:hidden">
              {(data?.entries || []).map((e) => (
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
              ))}
            </div>

            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-[10px] font-bold uppercase text-gray-500">
                    <th className="py-3 px-4">{t.date}</th>
                    <th className="py-3 px-4">{t.shift}</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4 text-right">{t.qty}</th>
                    <th className="py-3 px-4 text-right">{t.fatSnf}</th>
                    <th className="py-3 px-4 text-right">{t.rateL}</th>
                    <th className="py-3 px-4 text-right">{t.amount}</th>
                    <th className="py-3 px-4">{t.status}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {(data?.entries || []).map((e) => (
                    <tr
                      key={e.id}
                      onClick={() => setSelectedEntry(e)}
                      className="hover:bg-blue-50/40 cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono text-gray-700">
                        {new Date(e.date).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 font-semibold text-gray-700">
                          {e.shift === 'MORNING' ? (
                            <Sun className="w-3.5 h-3.5 text-amber-500" />
                          ) : (
                            <Moon className="w-3.5 h-3.5 text-indigo-500" />
                          )}
                          {e.shift}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-gray-600">{e.milkType}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold">
                        {e.quantity.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-gray-600">
                        {e.fat.toFixed(1)}% / {e.snf.toFixed(1)}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-gray-600">
                        ₹{e.rate.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-[#091e42]">
                        ₹{e.totalAmount.toFixed(2)}
                      </td>
                      <td className="py-3 px-4">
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
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {data && data.pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between text-xs text-gray-600">
            <span>
              Page {data.pagination.page} of {data.pagination.totalPages} ({data.pagination.total} entries)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1.5 rounded-lg border border-gray-200 disabled:opacity-40 cursor-pointer"
              >
                {t.previous}
              </button>
              <button
                type="button"
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-gray-200 disabled:opacity-40 cursor-pointer"
              >
                {t.next}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
