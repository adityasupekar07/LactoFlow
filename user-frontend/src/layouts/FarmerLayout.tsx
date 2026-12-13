import { type ReactNode } from 'react';
import {
  LayoutDashboard,
  Milk,
  HandCoins,
  ShoppingBag,
  Receipt,
  Building2,
  LogOut,
  ChevronDown,
} from 'lucide-react';
import { useFarmerAuthStore } from '../store/useFarmerAuthStore';
import { useFarmerI18n } from '../i18n/translations';
import { LanguageSelector } from '../components/LanguageSelector';

export type FarmerTab = 'overview' | 'milk' | 'advances' | 'feed' | 'settlements';

interface FarmerLayoutProps {
  activeTab: FarmerTab;
  onTabChange: (tab: FarmerTab) => void;
  children: ReactNode;
}

export function FarmerLayout({ activeTab, onTabChange, children }: FarmerLayoutProps) {
  const { mobile, dairies, selectedDairyId, selectDairy, logout } = useFarmerAuthStore();
  const { t } = useFarmerI18n();
  const currentDairy = dairies.find((d) => d.adminId === selectedDairyId);

  const navItems: Array<{ id: FarmerTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: t.tabOverview, icon: LayoutDashboard },
    { id: 'milk', label: t.tabMilk, icon: Milk },
    { id: 'advances', label: t.tabAdvances, icon: HandCoins },
    { id: 'feed', label: t.tabFeed, icon: ShoppingBag },
    { id: 'settlements', label: t.tabSettlements, icon: Receipt },
  ];

  return (
    <div className="min-h-screen bg-[#f4f5f7] flex flex-col overflow-x-hidden">
      {/* Top Header with Dairy Switcher */}
      <header className="sticky top-0 z-40 bg-white border-b border-gray-200 px-3 sm:px-6">
        <div className="max-w-6xl mx-auto min-h-16 py-2.5 sm:py-0 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#0052cc] flex items-center justify-center text-white shrink-0">
              <Milk className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-sm text-[#091e42] truncate">
                {currentDairy?.dairyName || 'LactoFlow Farmer'}
              </div>
              <div className="text-[11px] text-gray-500 font-mono truncate">
                Code #{currentDairy?.customerCode ?? '—'} · +91 {mobile}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 max-w-full">
            <LanguageSelector />
            {/* Dairy Switcher */}
            {dairies.length > 0 && (
              <div className="relative max-w-[165px] sm:max-w-[240px]">
                <Building2 className="w-3.5 h-3.5 text-[#0052cc] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={selectedDairyId || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    selectDairy(val === '__ALL__' ? null : val);
                  }}
                  className="w-full appearance-none pl-7 pr-7 py-2 rounded-xl bg-blue-50 border border-blue-200 text-xs font-bold text-[#0052cc] truncate cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0052cc]"
                  title="Switch Registered Dairy"
                >
                  {dairies.map((d) => (
                    <option key={d.adminId} value={d.adminId}>
                      {d.dairyName} (#{d.customerCode})
                    </option>
                  ))}
                  {dairies.length > 1 && <option value="__ALL__">{t.allDairiesOption}</option>}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#0052cc] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            )}

            <button
              type="button"
              onClick={() => void logout()}
              className="px-3 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.signOut}</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-6xl mx-auto flex items-center gap-1.5 overflow-x-auto pb-2.5 pt-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-[#0052cc] text-white shadow-xs'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-[#091e42]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6">{children}</main>
    </div>
  );
}
