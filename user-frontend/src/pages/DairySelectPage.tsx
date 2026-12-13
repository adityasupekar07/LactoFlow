import { Building2, MapPin, ArrowRight, LogOut, Milk, AlertCircle } from 'lucide-react';
import { useFarmerAuthStore } from '../store/useFarmerAuthStore';
import { useFarmerI18n } from '../i18n/translations';
import { LanguageSelector } from '../components/LanguageSelector';

export function DairySelectPage() {
  const { mobile, dairies, selectDairy, logout } = useFarmerAuthStore();
  const { t } = useFarmerI18n();

  return (
    <div className="min-h-screen bg-[#f4f5f7] flex flex-col overflow-x-hidden">
      <header className="bg-white border-b border-gray-200 px-4 sm:px-6 min-h-16 py-2.5 sm:py-0 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#0052cc] flex items-center justify-center text-white">
            <Milk className="w-5 h-5" />
          </div>
          <div>
            <div className="font-extrabold text-sm text-[#091e42]">{t.portalTitle}</div>
            <div className="text-[11px] text-gray-500 font-mono">+91 {mobile}</div>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <LanguageSelector />
          <button
            type="button"
            onClick={() => void logout()}
            className="px-3 py-1.5 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> {t.signOut}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-8 space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-[#091e42]">{t.selectDairyTitle}</h1>
          <p className="text-xs text-gray-600">{t.selectDairyDesc}</p>
        </div>

        {dairies.length === 0 ? (
          <div className="bg-white rounded-2xl border border-amber-200 p-8 text-center space-y-3 shadow-2xs">
            <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
            <h2 className="text-base font-extrabold text-[#091e42]">{t.noDairiesTitle}</h2>
            <p className="text-xs text-gray-600 max-w-md mx-auto leading-relaxed">
              {t.noDairiesDesc} (+91 {mobile})
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {dairies.map((d) => (
              <button
                key={d.adminId}
                type="button"
                onClick={() => selectDairy(d.adminId)}
                className="bg-white rounded-2xl border border-gray-200 hover:border-[#0052cc] hover:shadow-lg p-5 text-left transition flex flex-col justify-between gap-4 cursor-pointer group"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0052cc] flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-extrabold text-[#091e42] group-hover:text-[#0052cc] transition">
                          {d.dairyName}
                        </h3>
                        <p className="text-xs text-gray-500">Owner: {d.ownerName}</p>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0052cc] text-[10px] font-bold">
                      Code #{d.customerCode}
                    </span>
                  </div>

                  <div className="text-xs text-gray-600 flex items-center gap-1.5 pt-1">
                    <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span>
                      {d.village}, {d.district}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs font-bold text-[#0052cc]">
                  <span>
                    Farmer: {d.customerName} ({d.milkType})
                  </span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
                </div>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
