import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Layers, CheckCircle2, X, Loader2, Clock } from 'lucide-react';
import { adminApi, unwrapData } from '../api/client';
import { useSuperAdminAuthStore } from '../store/useSuperAdminAuthStore';
import type { SubscriptionPlan } from '../types/superAdmin';

export function PlansPage() {
  const queryClient = useQueryClient();
  const { superAdmin } = useSuperAdminAuthStore();
  const isSuperAdmin = superAdmin?.role === 'SUPER_ADMIN';

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    code: '',
    description: '',
    priceMonthly: '999',
    priceYearly: '9990',
    maxFarmers: '500',
    aiEnabled: true,
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [trialDaysInput, setTrialDaysInput] = useState('15');
  const [trialPlanCodeInput, setTrialPlanCodeInput] = useState('PRO');
  const [trialSavedMsg, setTrialSavedMsg] = useState<string | null>(null);

  const { data: settingsData } = useQuery({
    queryKey: ['super-admin', 'settings'],
    queryFn: async () => {
      const res = await adminApi.get('/settings');
      return unwrapData<{ settings: { defaultTrialDays: number; defaultTrialPlanCode: string } }>(res);
    },
  });

  useEffect(() => {
    if (settingsData?.settings) {
      setTrialDaysInput(String(settingsData.settings.defaultTrialDays));
      setTrialPlanCodeInput(settingsData.settings.defaultTrialPlanCode);
    }
  }, [settingsData]);

  const updateTrialSettings = useMutation({
    mutationFn: (payload: { defaultTrialDays: number; defaultTrialPlanCode: string }) =>
      adminApi.patch('/settings', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['super-admin', 'settings'] });
      setTrialSavedMsg('Free trial configuration saved.');
      setTimeout(() => setTrialSavedMsg(null), 3000);
    },
  });

  const { data, isLoading } = useQuery({
    queryKey: ['super-admin', 'plans'],
    queryFn: async () => {
      const res = await adminApi.get('/plans');
      return unwrapData<{ plans: SubscriptionPlan[] }>(res);
    },
  });

  const createPlan = useMutation({
    mutationFn: (payload: Record<string, unknown>) => adminApi.post('/plans', payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['super-admin', 'plans'] }),
  });

  const togglePlan = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminApi.patch(`/plans/${id}`, { isActive }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['super-admin', 'plans'] }),
  });

  const handleCreate = async () => {
    setErrorMsg(null);
    try {
      await createPlan.mutateAsync({
        name: form.name,
        code: form.code,
        description: form.description || undefined,
        priceMonthly: Number(form.priceMonthly),
        priceYearly: Number(form.priceYearly),
        maxFarmers: Number(form.maxFarmers),
        aiEnabled: form.aiEnabled,
      });
      setIsCreateOpen(false);
      setForm({
        name: '',
        code: '',
        description: '',
        priceMonthly: '999',
        priceYearly: '9990',
        maxFarmers: '500',
        aiEnabled: true,
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to create plan');
    }
  };

  if (isLoading) {
    return (
      <div className="py-16 flex justify-center text-gray-500 text-sm gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#0052cc]" /> Loading subscription plans...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Free Trial Configuration Card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0052cc] flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[#091e42]">New Dairy Free Trial Policy</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Newly registered dairies automatically receive this free trial before Razorpay payment is required.
            </p>
            {trialSavedMsg && (
              <p className="text-xs font-bold text-emerald-700 mt-1">{trialSavedMsg}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <label className="font-bold text-gray-600">Trial Days:</label>
          <input
            type="number"
            min={1}
            max={365}
            disabled={!isSuperAdmin}
            value={trialDaysInput}
            onChange={(e) => setTrialDaysInput(e.target.value)}
            className="w-20 px-2.5 py-1.5 border rounded-xl font-bold text-[#091e42] disabled:bg-gray-100"
          />
          <label className="font-bold text-gray-600 ml-1">Trial Plan:</label>
          <select
            disabled={!isSuperAdmin}
            value={trialPlanCodeInput}
            onChange={(e) => setTrialPlanCodeInput(e.target.value)}
            className="px-2.5 py-1.5 border rounded-xl bg-white font-bold text-[#091e42] disabled:bg-gray-100"
          >
            {(data?.plans || []).map((p) => (
              <option key={p.id} value={p.code}>
                {p.name} ({p.code})
              </option>
            ))}
          </select>
          {isSuperAdmin && (
            <button
              type="button"
              disabled={updateTrialSettings.isPending}
              onClick={() =>
                void updateTrialSettings.mutateAsync({
                  defaultTrialDays: Number(trialDaysInput) || 15,
                  defaultTrialPlanCode: trialPlanCodeInput,
                })
              }
              className="px-3.5 py-1.5 rounded-xl bg-[#0052cc] hover:bg-[#0747a6] text-white font-bold cursor-pointer"
            >
              Save Trial Policy
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-xs text-gray-500 font-medium">
          Manage SaaS subscription tiers for registered dairy centers.
        </p>
        {isSuperAdmin && (
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="px-4 py-2 rounded-xl bg-[#0052cc] hover:bg-[#0747a6] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Plan
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {(data?.plans || []).map((plan) => (
          <div
            key={plan.id}
            className={`bg-white rounded-2xl border p-5 shadow-2xs flex flex-col justify-between ${
              plan.isActive ? 'border-gray-200' : 'border-gray-200 opacity-60'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="px-2.5 py-0.5 rounded-md bg-blue-50 text-[#0052cc] font-mono font-bold text-[11px]">
                  {plan.code}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    plan.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {plan.isActive ? 'ACTIVE' : 'DISABLED'}
                </span>
              </div>
              <h3 className="text-base font-extrabold text-[#091e42] flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-[#0052cc]" /> {plan.name}
              </h3>
              {plan.description && <p className="text-xs text-gray-500 mt-1">{plan.description}</p>}

              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-2xl font-black text-[#091e42]">₹{Number(plan.priceMonthly)}</span>
                <span className="text-xs text-gray-500">/ month · ₹{Number(plan.priceYearly)} / year</span>
              </div>

              <div className="mt-3 pt-3 border-t border-gray-100 text-xs space-y-1 text-gray-600">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Up to <strong>{plan.maxFarmers}</strong> farmers
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  AI Assistant: <strong>{plan.aiEnabled ? 'Included' : 'Disabled'}</strong>
                </div>
                <div className="text-[11px] text-gray-400 pt-1">
                  {plan._count?.subscriptions ?? 0} subscriptions
                </div>
              </div>
            </div>

            {isSuperAdmin && (
              <div className="mt-4 pt-3 border-t border-gray-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => void togglePlan.mutateAsync({ id: plan.id, isActive: !plan.isActive })}
                  className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 text-xs font-bold cursor-pointer"
                >
                  {plan.isActive ? 'Disable Plan' : 'Enable Plan'}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 bg-[#091e42] text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Create Subscription Plan</h3>
              <button type="button" onClick={() => setIsCreateOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs">
              {errorMsg && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700">{errorMsg}</div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-600 block mb-1">Plan Name</label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Gold Plan"
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold text-gray-600 block mb-1">Code</label>
                  <input
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    placeholder="GOLD"
                    className="w-full px-3 py-2 border rounded-xl uppercase"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-gray-600 block mb-1">Monthly (₹)</label>
                  <input
                    type="number"
                    value={form.priceMonthly}
                    onChange={(e) => setForm({ ...form, priceMonthly: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold text-gray-600 block mb-1">Yearly (₹)</label>
                  <input
                    type="number"
                    value={form.priceYearly}
                    onChange={(e) => setForm({ ...form, priceYearly: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold text-gray-600 block mb-1">Max Farmers</label>
                  <input
                    type="number"
                    value={form.maxFarmers}
                    onChange={(e) => setForm({ ...form, maxFarmers: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 font-semibold text-gray-700 pt-1">
                <input
                  type="checkbox"
                  checked={form.aiEnabled}
                  onChange={(e) => setForm({ ...form, aiEnabled: e.target.checked })}
                />
                Enable AI Voice Assistant
              </label>
              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl bg-gray-100 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={createPlan.isPending}
                  onClick={() => void handleCreate()}
                  className="px-4 py-2 rounded-xl bg-[#0052cc] text-white font-bold cursor-pointer"
                >
                  Create Plan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
