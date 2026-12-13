import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, CreditCard, Loader2, X } from 'lucide-react';
import { adminApi, unwrapData } from '../api/client';
import { useSuperAdminAuthStore } from '../store/useSuperAdminAuthStore';
import type { RegisteredDairy, SubscriptionPaymentRecord } from '../types/superAdmin';

export function PaymentsPage() {
  const queryClient = useQueryClient();
  const { superAdmin } = useSuperAdminAuthStore();
  const canBill = superAdmin?.role === 'SUPER_ADMIN' || superAdmin?.role === 'BILLING_ADMIN';

  const [page, setPage] = useState(1);
  const [isRecordOpen, setIsRecordOpen] = useState(false);
  const [form, setForm] = useState({
    adminId: '',
    amount: '',
    paymentMethod: 'UPI',
    referenceNo: '',
    notes: '',
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['super-admin', 'payments', page],
    queryFn: async () => {
      const res = await adminApi.get('/payments', { params: { page, limit: 20 } });
      return unwrapData<{
        payments: SubscriptionPaymentRecord[];
        pagination: { total: number; page: number; totalPages: number };
      }>(res);
    },
  });

  const { data: dairiesData } = useQuery({
    queryKey: ['super-admin', 'dairies', 'dropdown'],
    queryFn: async () => {
      const res = await adminApi.get('/dairies', { params: { page: 1, limit: 100 } });
      return unwrapData<{ dairies: RegisteredDairy[] }>(res);
    },
    enabled: canBill,
  });

  const recordPayment = useMutation({
    mutationFn: (payload: Record<string, unknown>) => adminApi.post('/payments', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'payments'] });
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'analytics'] });
    },
  });

  const handleRecord = async () => {
    setErrorMsg(null);
    if (!form.adminId || !form.amount) {
      setErrorMsg('Please select a dairy and enter payment amount.');
      return;
    }
    try {
      await recordPayment.mutateAsync({
        adminId: form.adminId,
        amount: Number(form.amount),
        paymentMethod: form.paymentMethod,
        referenceNo: form.referenceNo || undefined,
        notes: form.notes || undefined,
      });
      setIsRecordOpen(false);
      setForm({ adminId: '', amount: '', paymentMethod: 'UPI', referenceNo: '', notes: '' });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to record payment');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-xs text-gray-500 font-medium">
          Platform subscription payment ledger and manual payment recording.
        </p>
        {canBill && (
          <button
            type="button"
            onClick={() => {
              setForm((f) => ({
                ...f,
                adminId: f.adminId || dairiesData?.dairies?.[0]?.id || '',
              }));
              setIsRecordOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-[#0052cc] hover:bg-[#0747a6] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Record Payment
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Dairy</th>
                <th className="py-3 px-4">Plan / Method</th>
                <th className="py-3 px-4">Reference</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#0052cc]" />
                    Loading payments...
                  </td>
                </tr>
              ) : (data?.payments || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
                    No subscription payments recorded yet.
                  </td>
                </tr>
              ) : (
                (data?.payments || []).map((p) => (
                  <tr key={p.id} className="hover:bg-blue-50/30">
                    <td className="py-3 px-4 font-mono text-gray-600">
                      {new Date(p.paidAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-[#091e42]">{p.admin?.dairyName || p.adminId}</div>
                      <div className="text-[11px] text-gray-500">{p.admin?.ownerName}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#091e42] flex items-center gap-1">
                        <CreditCard className="w-3.5 h-3.5 text-[#0052cc]" /> {p.paymentMethod}
                      </div>
                      <div className="text-[11px] text-gray-500">
                        {p.subscription?.plan?.name || 'Manual Entry'}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-gray-600">
                      {p.razorpayPaymentId || p.referenceNo || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-[#091e42]">
                      ₹{Number(p.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          p.status === 'PAID'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {p.status}
                        {p.verifiedAt ? ' · Verified' : ''}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {data?.pagination && data.pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between text-xs text-gray-600 bg-gray-50">
            <span>
              Page {data.pagination.page} of {data.pagination.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-lg border bg-white disabled:opacity-50 font-semibold cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded-lg border bg-white disabled:opacity-50 font-semibold cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {isRecordOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 bg-[#091e42] text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Record Subscription Payment</h3>
              <button type="button" onClick={() => setIsRecordOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs">
              {errorMsg && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700">{errorMsg}</div>
              )}
              <div>
                <label className="font-bold text-gray-600 block mb-1">Registered Dairy</label>
                <select
                  value={form.adminId}
                  onChange={(e) => setForm({ ...form, adminId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="">Select a dairy...</option>
                  {(dairiesData?.dairies || []).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.dairyName} ({d.ownerName})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-600 block mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold text-gray-600 block mb-1">Method</label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl bg-white"
                  >
                    <option value="UPI">UPI</option>
                    <option value="BANK_TRANSFER">BANK_TRANSFER</option>
                    <option value="CASH">CASH</option>
                    <option value="RAZORPAY">RAZORPAY</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="font-bold text-gray-600 block mb-1">Reference / UTR</label>
                <input
                  value={form.referenceNo}
                  onChange={(e) => setForm({ ...form, referenceNo: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="font-bold text-gray-600 block mb-1">Notes</label>
                <input
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsRecordOpen(false)}
                  className="px-4 py-2 rounded-xl bg-gray-100 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={recordPayment.isPending}
                  onClick={() => void handleRecord()}
                  className="px-4 py-2 rounded-xl bg-[#0052cc] text-white font-bold cursor-pointer"
                >
                  Save Payment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
