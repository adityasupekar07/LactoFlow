import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Building2,
  Layers,
  CreditCard,
  UsersRound,
  ScrollText,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  Bell,
  Clock,
} from 'lucide-react';
import { adminApi, unwrapData } from '../api/client';
import { useSuperAdminAuthStore } from '../store/useSuperAdminAuthStore';

export type AdminTab = 'overview' | 'dairies' | 'plans' | 'payments' | 'team' | 'audit';

interface AdminLayoutProps {
  activeTab: AdminTab;
  onTabChange: (tab: AdminTab) => void;
  children: ReactNode;
}

export function AdminLayout({ activeTab, onTabChange, children }: AdminLayoutProps) {
  const { superAdmin, logout } = useSuperAdminAuthStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [lastSeenAt, setLastSeenAt] = useState<string>(() => {
    try {
      return localStorage.getItem('super_admin_access_req_seen_at') || '';
    } catch {
      return '';
    }
  });

  const { data: accessRequestsData } = useQuery({
    queryKey: ['super-admin', 'access-request-notifications'],
    queryFn: async () => {
      const res = await adminApi.get('/audit-logs', {
        params: { action: 'DAIRY_ACCESS_REQUESTED', limit: 10 },
      });
      return unwrapData<{
        logs: Array<{
          id: string;
          targetId?: string | null;
          createdAt: string;
          details?: {
            dairyName?: string;
            ownerName?: string;
            mobile?: string;
            message?: string;
          } | null;
        }>;
      }>(res);
    },
    refetchInterval: 15000,
  });

  const accessRequests = accessRequestsData?.logs || [];
  const unreadCount = accessRequests.filter((item) => {
    if (!lastSeenAt) return true;
    return new Date(item.createdAt).getTime() > new Date(lastSeenAt).getTime();
  }).length;

  const handleToggleNotifications = () => {
    const nextOpen = !notifOpen;
    setNotifOpen(nextOpen);
    if (nextOpen) {
      const nowIso = new Date().toISOString();
      setLastSeenAt(nowIso);
      try {
        localStorage.setItem('super_admin_access_req_seen_at', nowIso);
      } catch {
        // ignore storage failure
      }
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard; superAdminOnly?: boolean }> = [
    { id: 'overview', label: 'Platform Overview', icon: LayoutDashboard },
    { id: 'dairies', label: 'Registered Dairies', icon: Building2 },
    { id: 'plans', label: 'Subscription Plans', icon: Layers },
    { id: 'payments', label: 'Payments & Renewals', icon: CreditCard },
    { id: 'team', label: 'Admin Team Access', icon: UsersRound, superAdminOnly: true },
    { id: 'audit', label: 'Audit Logs', icon: ScrollText },
  ];

  const visibleNav = navItems.filter(
    (item) => !item.superAdminOnly || superAdmin?.role === 'SUPER_ADMIN'
  );

  const sidebarContent = (
    <div className="w-64 h-full bg-[#091e42] text-white flex flex-col">
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/20 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-emerald-300" />
          </div>
          <div>
            <div className="font-extrabold text-sm tracking-tight">Smart Dairy</div>
            <div className="text-[10px] uppercase tracking-wider text-blue-200 font-semibold">
              Super Admin
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 rounded text-gray-300 hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onTabChange(item.id);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                active
                  ? 'bg-[#0052cc] text-white shadow-sm'
                  : 'text-blue-100/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="px-2">
          <div className="text-xs font-bold truncate">{superAdmin?.name}</div>
          <div className="text-[11px] text-blue-200 truncate">{superAdmin?.email}</div>
          <span className="mt-1.5 inline-block px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase">
            {superAdmin?.role}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-red-500/20 text-xs font-bold text-red-200 hover:text-white transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#f4f5f7]">
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          {sidebarContent}
          <div className="flex-1 bg-black/40" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white border-b border-gray-200 px-4 lg:px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-gray-600 hover:bg-gray-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="text-sm font-extrabold text-[#091e42] uppercase tracking-wider">
              {visibleNav.find((n) => n.id === activeTab)?.label || 'Admin Panel'}
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <button
                type="button"
                onClick={handleToggleNotifications}
                className="relative p-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-600 cursor-pointer"
                title="Access Request Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-black flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-96 max-w-sm bg-white border border-gray-200 rounded-2xl shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50/70">
                    <span className="text-xs font-extrabold text-[#091e42] uppercase tracking-wider">
                      Access Requests
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-gray-400 hover:text-gray-600 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                    {accessRequests.length === 0 ? (
                      <div className="p-6 text-center text-xs text-gray-400">
                        No access requests yet.
                      </div>
                    ) : (
                      accessRequests.map((req) => (
                        <button
                          key={req.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            onTabChange('dairies');
                          }}
                          className="w-full text-left p-3.5 hover:bg-blue-50/40 transition cursor-pointer space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#091e42] truncate">
                              {req.details?.dairyName || 'Dairy Account'}
                            </span>
                            <span className="text-[10px] text-gray-400 inline-flex items-center gap-1 shrink-0">
                              <Clock className="w-3 h-3" />
                              {new Date(req.createdAt).toLocaleString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <div className="text-[11px] text-gray-600">
                            {req.details?.ownerName} · <span className="font-mono">{req.details?.mobile}</span>
                          </div>
                          {req.details?.message && (
                            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-2 py-1 mt-1">
                              {req.details.message}
                            </p>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                  <div className="px-4 py-2.5 border-t border-gray-100 bg-gray-50/50 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        onTabChange('audit');
                      }}
                      className="text-[11px] font-bold text-[#0052cc] hover:underline cursor-pointer"
                    >
                      View all in Audit Logs
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="text-xs text-gray-500 font-medium hidden sm:block">
              Platform Control Center
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
