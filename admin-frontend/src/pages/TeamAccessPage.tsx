import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserPlus, Shield, Loader2, X } from 'lucide-react';
import { adminApi, unwrapData } from '../api/client';
import { useSuperAdminAuthStore } from '../store/useSuperAdminAuthStore';
import type { SuperAdminRole, TeamAdminMember } from '../types/superAdmin';

export function TeamAccessPage() {
  const queryClient = useQueryClient();
  const { superAdmin } = useSuperAdminAuthStore();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'BILLING_ADMIN' as SuperAdminRole,
  });
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['super-admin', 'team'],
    queryFn: async () => {
      const res = await adminApi.get('/team');
      return unwrapData<{ members: TeamAdminMember[] }>(res);
    },
  });

  const createMember = useMutation({
    mutationFn: (payload: Record<string, unknown>) => adminApi.post('/team', payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['super-admin', 'team'] }),
  });

  const updateMember = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      adminApi.patch(`/team/${id}`, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['super-admin', 'team'] }),
  });

  const handleGrantAccess = async () => {
    setBanner(null);
    try {
      await createMember.mutateAsync(form);
      setBanner({ type: 'success', text: `Granted ${form.role} access to ${form.email}.` });
      setIsAddOpen(false);
      setForm({ name: '', email: '', password: '', role: 'BILLING_ADMIN' });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Failed to add admin' });
    }
  };

  const handleUpdate = async (id: string, payload: Record<string, unknown>) => {
    setBanner(null);
    try {
      await updateMember.mutateAsync({ id, payload });
      setBanner({ type: 'success', text: 'Admin access updated.' });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Failed to update admin' });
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

      <div className="flex items-center justify-between">
        <p className="text-xs text-gray-500 font-medium">
          Grant and manage access for additional platform administrators.
        </p>
        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="px-4 py-2 rounded-xl bg-[#0052cc] hover:bg-[#0747a6] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" /> Grant Admin Access
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-bold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Admin Name & Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Last Login</th>
                <th className="py-3 px-4">Access</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-gray-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 text-[#0052cc]" />
                    Loading platform admins...
                  </td>
                </tr>
              ) : (
                (data?.members || []).map((m) => {
                  const isSelf = m.id === superAdmin?.id;
                  return (
                    <tr key={m.id} className="hover:bg-blue-50/30">
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#091e42] flex items-center gap-1.5">
                          <Shield className="w-3.5 h-3.5 text-[#0052cc]" />
                          {m.name} {isSelf && <span className="text-[10px] text-blue-600">(You)</span>}
                        </div>
                        <div className="text-[11px] text-gray-500">{m.email}</div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          disabled={isSelf || updateMember.isPending}
                          value={m.role}
                          onChange={(e) => void handleUpdate(m.id, { role: e.target.value })}
                          className="px-2.5 py-1 rounded-lg border border-gray-200 bg-white text-[11px] font-bold disabled:opacity-60"
                        >
                          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                          <option value="BILLING_ADMIN">BILLING_ADMIN</option>
                          <option value="SUPPORT_READONLY">SUPPORT_READONLY</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 font-mono text-gray-500">
                        {m.lastLoginAt ? new Date(m.lastLoginAt).toLocaleString('en-IN') : 'Never'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            m.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {m.isActive ? 'ACTIVE' : 'DISABLED'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {!isSelf && (
                          <button
                            type="button"
                            disabled={updateMember.isPending}
                            onClick={() => void handleUpdate(m.id, { isActive: !m.isActive })}
                            className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                              m.isActive
                                ? 'bg-red-50 hover:bg-red-100 text-red-700'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {m.isActive ? 'Revoke Access' : 'Restore Access'}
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
      </div>

      {isAddOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 bg-[#091e42] text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Grant Platform Admin Access</h3>
              <button type="button" onClick={() => setIsAddOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs">
              <div>
                <label className="font-bold text-gray-600 block mb-1">Full Name</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Priya Sharma"
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="font-bold text-gray-600 block mb-1">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="priya@smartdairy.in"
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="font-bold text-gray-600 block mb-1">Initial Password (8+ chars)</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="font-bold text-gray-600 block mb-1">Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as SuperAdminRole })}
                  className="w-full px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="BILLING_ADMIN">BILLING_ADMIN (Renewals & Payments)</option>
                  <option value="SUPPORT_READONLY">SUPPORT_READONLY (View Only)</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN (Full Access)</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 rounded-xl bg-gray-100 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={createMember.isPending}
                  onClick={() => void handleGrantAccess()}
                  className="px-4 py-2 rounded-xl bg-[#0052cc] text-white font-bold cursor-pointer"
                >
                  Grant Access
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
