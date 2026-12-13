import { useState, type FormEvent } from 'react';
import { ShieldCheck, Lock, Mail, Loader2, AlertCircle } from 'lucide-react';
import { useSuperAdminAuthStore } from '../store/useSuperAdminAuthStore';

export function AdminLoginPage() {
  const { login, authError, clearError } = useSuperAdminAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setIsSubmitting(true);
    await login(email.trim(), password);
    setIsSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-[#091e42] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
        <div className="px-7 py-6 bg-gradient-to-r from-[#091e42] to-[#0747a6] text-white">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">Smart Dairy Admin</h1>
              <p className="text-xs text-blue-200">Super Admin & Platform Control Panel</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-7 space-y-5">
          {authError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{authError}</span>
            </div>
          )}

          <div>
            <label htmlFor="admin-email" className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1.5">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="admin-email"
                type="email"
                required
                autoFocus
                value={email}
                onChange={(e) => {
                  if (authError) clearError();
                  setEmail(e.target.value);
                }}
                placeholder="superadmin@smartdairy.in"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-gray-300 text-sm text-[#091e42] focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => {
                  if (authError) clearError();
                  setPassword(e.target.value);
                }}
                placeholder="Enter your password"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-gray-300 text-sm text-[#091e42] focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-[#0052cc] hover:bg-[#0747a6] disabled:bg-blue-300 text-white font-bold text-sm transition shadow-md cursor-pointer flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <span>Sign In to Admin Panel</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
