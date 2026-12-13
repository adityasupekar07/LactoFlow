import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  Edit3,
  RefreshCw,
  CalendarPlus,
  Ban,
  CheckCircle2,
  Loader2,
  X,
  Building2,
  Eye,
} from 'lucide-react';
import { adminApi, unwrapData } from '../api/client';
import { useSuperAdminAuthStore } from '../store/useSuperAdminAuthStore';
import { DairyDetailView } from './DairyDetailView';
import type {
  DairyAccountStatus,
  RegisteredDairy,
  SubscriptionBillingCycle,
  SubscriptionPlan,
} from '../types/superAdmin';

export function DairiesPage() {
  const queryClient = useQueryClient();
  const { superAdmin } = useSuperAdminAuthStore();
  const isSuperAdmin = superAdmin?.role === 'SUPER_ADMIN';
  const canBill = isSuperAdmin || superAdmin?.role === 'BILLING_ADMIN';

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<DairyAccountStatus | ''>('');
  const [selectedDairyId, setSelectedDairyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [editDairy, setEditDairy] = useState<RegisteredDairy | null>(null);
  const [editForm, setEditForm] = useState({
    ownerName: '',
    dairyName: '',
    mobile: '',
    village: '',
    district: '',
    state: '',
  });

  const [statusModal, setStatusModal] = useState<{
    dairy: RegisteredDairy;
    nextStatus: DairyAccountStatus;
  } | null>(null);
  const [statusReason, setStatusReason] = useState('');

  const [renewDairy, setRenewDairy] = useState<RegisteredDairy | null>(null);
  const [extendDairy, setExtendDairy] = useState<RegisteredDairy | null>(null);
  const [extendDate, setExtendDate] = useState('');
  const [extendNotes, setExtendNotes] = useState('');
  const [renewForm, setRenewForm] = useState<{
    planId: string;
    billingCycle: SubscriptionBillingCycle;
    durationMonths: number;
    amount: string;
    paymentMethod: string;
    referenceNo: string;
    notes: string;
  }>({
    planId: '',
    billingCycle: 'MONTHLY',
    durationMonths: 1,
    amount: '',
    paymentMethod: 'UPI',
    referenceNo: '',
    notes: '',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['super-admin', 'dairies', page, search, statusFilter],
    queryFn: async () => {
      const res = await adminApi.get('/dairies', {
        params: {
          page,
          limit: 15,
          search: search.trim() || undefined,
          accountStatus: statusFilter || undefined,
        },
      });
      return unwrapData<{
        dairies: RegisteredDairy[];
        pagination: { total: number; page: number; totalPages: number };
      }>(res);
    },
  });

  const { data: plansData } = useQuery({
    queryKey: ['super-admin', 'plans'],
    queryFn: async () => {
      const res = await adminApi.get('/plans');
      return unwrapData<{ plans: SubscriptionPlan[] }>(res);
    },
  });

  const updateDairyMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      adminApi.patch(`/dairies/${id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'dairies'] });
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'dairy-detail'] });
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'analytics'] });
    },
  });

  const renewMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      adminApi.post(`/dairies/${id}/subscriptions/renew`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'dairies'] });
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'dairy-detail'] });
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'payments'] });
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'analytics'] });
    },
  });

  const extendMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { extendUntilDate: string; notes?: string } }) =>
      adminApi.post(`/dairies/${id}/subscriptions/extend`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'dairies'] });
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'dairy-detail'] });
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'analytics'] });
    },
  });

  const openEditModal = (d: RegisteredDairy) => {
    setEditDairy(d);
    setEditForm({
      ownerName: d.ownerName,
      dairyName: d.dairyName,
      mobile: d.mobile,
      village: d.village,
      district: d.district,
      state: d.state,
    });
  };

  const openRenewModal = (d: RegisteredDairy) => {
    const activePlans = (plansData?.plans || []).filter((p) => p.isActive);
    const currentPlanId = d.subscriptions?.[0]?.plan?.id || activePlans[0]?.id || '';
    const matchedPlan = activePlans.find((p) => p.id === currentPlanId);
    setRenewDairy(d);
    setRenewForm({
      planId: currentPlanId,
      billingCycle: 'MONTHLY',
      durationMonths: 1,
      amount: matchedPlan ? String(matchedPlan.priceMonthly) : '',
      paymentMethod: 'UPI',
      referenceNo: '',
      notes: '',
    });
  };

  const openExtendModal = (d: RegisteredDairy) => {
    const currentEnd = d.subscriptions?.[0]?.endDate
      ? new Date(d.subscriptions[0].endDate)
      : new Date();
    const base = currentEnd.getTime() > Date.now() ? currentEnd : new Date();
    base.setDate(base.getDate() + 7);
    setExtendDairy(d);
    setExtendDate(base.toISOString().slice(0, 10));
    setExtendNotes('');
  };

  const applyExtendPresetDays = (days: number) => {
    const currentEnd = extendDairy?.subscriptions?.[0]?.endDate
      ? new Date(extendDairy.subscriptions[0].endDate)
      : new Date();
    const base = currentEnd.getTime() > Date.now() ? currentEnd : new Date();
    base.setDate(base.getDate() + days);
    setExtendDate(base.toISOString().slice(0, 10));
  };

  const handleConfirmExtend = async () => {
    if (!extendDairy || !extendDate) return;
    setBanner(null);
    try {
      await extendMutation.mutateAsync({
        id: extendDairy.id,
        payload: {
          extendUntilDate: extendDate,
          notes: extendNotes.trim() || undefined,
        },
      });
      setBanner({
        type: 'success',
        text: `Extended access for ${extendDairy.dairyName} until ${new Date(extendDate).toLocaleDateString('en-IN')}.`,
      });
      setExtendDairy(null);
      setExtendNotes('');
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Failed to extend access' });
    }
  };

  const handleSaveEdit = async () => {
    if (!editDairy) return;
    setBanner(null);
    try {
      await updateDairyMutation.mutateAsync({ id: editDairy.id, payload: editForm });
      setBanner({ type: 'success', text: `Updated ${editForm.dairyName} successfully.` });
      setEditDairy(null);
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Failed to update dairy' });
    }
  };

  const handleConfirmStatus = async () => {
    if (!statusModal) return;
    setBanner(null);
    try {
      await updateDairyMutation.mutateAsync({
        id: statusModal.dairy.id,
        payload: {
          accountStatus: statusModal.nextStatus,
          statusReason: statusReason.trim() || null,
        },
      });
      setBanner({
        type: 'success',
        text: `${statusModal.dairy.dairyName} status updated to ${statusModal.nextStatus}.`,
      });
      setStatusModal(null);
      setStatusReason('');
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Failed to update account status' });
    }
  };

  const handleConfirmRenew = async () => {
    if (!renewDairy || !renewForm.planId) return;
    setBanner(null);
    try {
      await renewMutation.mutateAsync({
        id: renewDairy.id,
        payload: {
          planId: renewForm.planId,
          billingCycle: renewForm.billingCycle,
          durationMonths: Number(renewForm.durationMonths),
          amount: renewForm.amount ? Number(renewForm.amount) : undefined,
          paymentMethod: renewForm.paymentMethod,
          referenceNo: renewForm.referenceNo || undefined,
          notes: renewForm.notes || undefined,
        },
      });
      setBanner({ type: 'success', text: `Subscription renewed for ${renewDairy.dairyName}.` });
      setRenewDairy(null);
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Renewal failed' });
    }
  };

  return (
    <div className="space-y-5">
      {banner && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Filter Bar */}
      {selectedDairyId ? (
        <DairyDetailView
          dairyId={selectedDairyId}
          onBack={() => setSelectedDairyId(null)}
          onEdit={(d) => openEditModal(d)}
          onRenew={(d) => openRenewModal(d)}
          onExtend={(d) => openExtendModal(d)}
          onChangeStatus={(d, nextStatus) => {
            setStatusModal({ dairy: d, nextStatus });
            setStatusReason(d.statusReason || '');
          }}
        />
      ) : (
        <>
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search dairy name, owner, mobile, district..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as DairyAccountStatus | '');
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-semibold bg-white"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="TRIAL">TRIAL</option>
          <option value="SUSPENDED">SUSPENDED</option>
          <option value="EXPIRED">EXPIRED</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Dairy</th>
                <th className="py-3 px-4">Owner & Mobile</th>
                <th className="py-3 px-4">Farmers</th>
                <th className="py-3 px-4">Subscription</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#0052cc]" />
                    Loading registered dairies...
                  </td>
                </tr>
              ) : (data?.dairies || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
                    No dairies match your search.
                  </td>
                </tr>
              ) : (
                (data?.dairies || []).map((d) => {
                  const latestSub = d.subscriptions?.[0];
                  return (
                    <tr key={d.id} className="hover:bg-blue-50/30">
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#091e42] flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-[#0052cc]" />
                          {d.dairyName}
                        </div>
                        <div className="text-[11px] text-gray-500">
                          {d.village}, {d.district}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#091e42]">{d.ownerName}</div>
                        <div className="text-[11px] font-mono text-gray-500">{d.mobile}</div>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-[#091e42]">
                        {d._count?.customers ?? 0}
                      </td>
                      <td className="py-3 px-4">
                        {latestSub ? (
                          <div>
                            <div className="font-semibold text-[#091e42] flex items-center gap-1.5">
                              <span>{latestSub.plan.name}</span>
                              {typeof d.daysRemaining === 'number' && (
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                    d.daysRemaining > 3
                                      ? 'bg-blue-50 text-[#0052cc]'
                                      : 'bg-red-50 text-red-700'
                                  }`}
                                >
                                  {d.daysRemaining}d left
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-gray-500">
                              Ends {new Date(latestSub.endDate).toLocaleDateString('en-IN')}
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-400">No subscription</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            d.accountStatus === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-800'
                              : d.accountStatus === 'SUSPENDED'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {d.accountStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedDairyId(d.id)}
                          className="px-2.5 py-1 rounded-lg bg-[#091e42] hover:bg-[#172b4d] text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" /> Details
                        </button>
                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => openEditModal(d)}
                            className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" /> Edit
                          </button>
                        )}
                        {canBill && (
                          <>
                            <button
                              type="button"
                              onClick={() => openExtendModal(d)}
                              className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CalendarPlus className="w-3 h-3" /> Extend
                            </button>
                            <button
                              type="button"
                              onClick={() => openRenewModal(d)}
                              className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#0052cc] font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" /> Renew
                            </button>
                          </>
                        )}
                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setStatusModal({
                                dairy: d,
                                nextStatus: d.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                              });
                              setStatusReason(d.statusReason || '');
                            }}
                            className={`px-2.5 py-1 rounded-lg font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer ${
                              d.accountStatus === 'ACTIVE'
                                ? 'bg-red-50 hover:bg-red-100 text-red-700'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {d.accountStatus === 'ACTIVE' ? (
                              <>
                                <Ban className="w-3 h-3" /> Suspend
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-3 h-3" /> Activate
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {data?.pagination && data.pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between text-xs text-gray-600 bg-gray-50">
            <span>
              Page {data.pagination.page} of {data.pagination.totalPages} ({data.pagination.total} dairies)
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
        </>
      )}

      {/* Edit Dairy / Owner Modal */}
      {editDairy && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 bg-[#091e42] text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Edit Dairy & Owner Details</h3>
              <button type="button" onClick={() => setEditDairy(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-600 block mb-1">Dairy Name</label>
                  <input
                    value={editForm.dairyName}
                    onChange={(e) => setEditForm({ ...editForm, dairyName: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold text-gray-600 block mb-1">Owner Name</label>
                  <input
                    value={editForm.ownerName}
                    onChange={(e) => setEditForm({ ...editForm, ownerName: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-600 block mb-1">Mobile</label>
                  <input
                    value={editForm.mobile}
                    onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold text-gray-600 block mb-1">Village</label>
                  <input
                    value={editForm.village}
                    onChange={(e) => setEditForm({ ...editForm, village: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-600 block mb-1">District</label>
                  <input
                    value={editForm.district}
                    onChange={(e) => setEditForm({ ...editForm, district: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold text-gray-600 block mb-1">State</label>
                  <input
                    value={editForm.state}
                    onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setEditDairy(null)}
                  className="px-4 py-2 rounded-xl bg-gray-100 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={updateDairyMutation.isPending}
                  onClick={() => void handleSaveEdit()}
                  className="px-4 py-2 rounded-xl bg-[#0052cc] text-white font-bold cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom Suspend / Activate Modal */}
      {statusModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
            <div
              className={`px-6 py-4 border-b ${
                statusModal.nextStatus === 'SUSPENDED' ? 'bg-red-50' : 'bg-emerald-50'
              }`}
            >
              <h3 className="font-extrabold text-sm text-[#091e42]">
                {statusModal.nextStatus === 'SUSPENDED' ? 'Suspend Dairy Account' : 'Activate Dairy Account'}
              </h3>
              <p className="text-xs text-gray-600 mt-0.5">
                {statusModal.dairy.dairyName} ({statusModal.dairy.ownerName})
              </p>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <div>
                <label className="font-bold text-gray-600 block mb-1">Reason (Optional)</label>
                <input
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                  placeholder="e.g. Subscription overdue / Verified payment"
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStatusModal(null)}
                  className="px-4 py-2 rounded-xl bg-gray-100 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={updateDairyMutation.isPending}
                  onClick={() => void handleConfirmStatus()}
                  className={`px-4 py-2 rounded-xl text-white font-bold cursor-pointer ${
                    statusModal.nextStatus === 'SUSPENDED' ? 'bg-red-600' : 'bg-emerald-600'
                  }`}
                >
                  Confirm {statusModal.nextStatus}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Renew Subscription Modal */}
      {renewDairy && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 bg-[#091e42] text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Renew Subscription — {renewDairy.dairyName}</h3>
              <button type="button" onClick={() => setRenewDairy(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs">
              <div>
                <label className="font-bold text-gray-600 block mb-1">Plan</label>
                <select
                  value={renewForm.planId}
                  onChange={(e) => {
                    const p = (plansData?.plans || []).find((pl) => pl.id === e.target.value);
                    setRenewForm({
                      ...renewForm,
                      planId: e.target.value,
                      amount: p
                        ? String(renewForm.billingCycle === 'YEARLY' ? p.priceYearly : p.priceMonthly)
                        : renewForm.amount,
                    });
                  }}
                  className="w-full px-3 py-2 border rounded-xl bg-white"
                >
                  {(plansData?.plans || []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (₹{p.priceMonthly}/mo · ₹{p.priceYearly}/yr)
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-600 block mb-1">Billing Cycle</label>
                  <select
                    value={renewForm.billingCycle}
                    onChange={(e) => {
                      const cycle = e.target.value as SubscriptionBillingCycle;
                      const p = (plansData?.plans || []).find((pl) => pl.id === renewForm.planId);
                      setRenewForm({
                        ...renewForm,
                        billingCycle: cycle,
                        durationMonths: cycle === 'YEARLY' ? 12 : 1,
                        amount: p ? String(cycle === 'YEARLY' ? p.priceYearly : p.priceMonthly) : renewForm.amount,
                      });
                    }}
                    className="w-full px-3 py-2 border rounded-xl bg-white"
                  >
                    <option value="MONTHLY">MONTHLY</option>
                    <option value="YEARLY">YEARLY</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-gray-600 block mb-1">Duration (Months)</label>
                  <input
                    type="number"
                    min={1}
                    max={36}
                    value={renewForm.durationMonths}
                    onChange={(e) => setRenewForm({ ...renewForm, durationMonths: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-600 block mb-1">Payment Amount (₹)</label>
                  <input
                    type="number"
                    value={renewForm.amount}
                    onChange={(e) => setRenewForm({ ...renewForm, amount: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold text-gray-600 block mb-1">Method</label>
                  <select
                    value={renewForm.paymentMethod}
                    onChange={(e) => setRenewForm({ ...renewForm, paymentMethod: e.target.value })}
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
                <label className="font-bold text-gray-600 block mb-1">Reference / UTR No.</label>
                <input
                  value={renewForm.referenceNo}
                  onChange={(e) => setRenewForm({ ...renewForm, referenceNo: e.target.value })}
                  placeholder="Optional transaction reference"
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setRenewDairy(null)}
                  className="px-4 py-2 rounded-xl bg-gray-100 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={renewMutation.isPending}
                  onClick={() => void handleConfirmRenew()}
                  className="px-4 py-2 rounded-xl bg-[#0052cc] text-white font-bold cursor-pointer"
                >
                  Confirm Renewal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Extend Access Till Date Modal */}
      {extendDairy && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-extrabold text-[#091e42]">
                Extend Access — {extendDairy.dairyName}
              </h3>
              <button type="button" onClick={() => setExtendDairy(null)} className="cursor-pointer">
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-gray-600">
                Current expiry:{' '}
                <strong className="text-[#091e42]">
                  {extendDairy.subscriptions?.[0]?.endDate
                    ? new Date(extendDairy.subscriptions[0].endDate).toLocaleDateString('en-IN')
                    : 'No active subscription'}
                </strong>
              </div>
              <div>
                <label className="font-bold text-gray-600 block mb-1">Extend Access Until Date</label>
                <input
                  type="date"
                  min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)}
                  value={extendDate}
                  onChange={(e) => setExtendDate(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl"
                />
                <div className="flex items-center gap-2 mt-2">
                  {[7, 15, 30].map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => applyExtendPresetDays(days)}
                      className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-[11px] cursor-pointer"
                    >
                      +{days} days
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="font-bold text-gray-600 block mb-1">Reason / Note (Optional)</label>
                <input
                  value={extendNotes}
                  onChange={(e) => setExtendNotes(e.target.value)}
                  placeholder="e.g., Grace period extended for bank settlement"
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setExtendDairy(null)}
                  className="px-4 py-2 rounded-xl bg-gray-100 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={extendMutation.isPending || !extendDate}
                  onClick={() => void handleConfirmExtend()}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer disabled:opacity-60"
                >
                  {extendMutation.isPending ? 'Extending...' : 'Confirm Extension'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
