import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Sun, Moon } from 'lucide-react';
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

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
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
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#0052cc]" />
                    Loading milk collection history...
                  </td>
                </tr>
              ) : (data?.entries || []).length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-400">
                    No milk entries match your filter.
                  </td>
                </tr>
              ) : (
                (data?.entries || []).map((e) => (
                  <tr key={e.id} className="hover:bg-blue-50/20">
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
                ))
              )}
            </tbody>
          </table>
        </div>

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
