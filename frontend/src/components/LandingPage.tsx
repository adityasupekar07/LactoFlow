import { useState, useEffect } from 'react';
import { useUIStore, useAuthStore, useTranslation } from '../store';
import { request } from '../utils/api';
import LanguageSelector from './LanguageSelector';
import { 
  Milk, 
  Users, 
  ShoppingBag, 
  Search, 
  ArrowRight, 
  CheckCircle2, 
  Calculator, 
  ChevronDown,
  Menu,
  X,
  CreditCard,
  Coins,
  Sparkles,
  Loader2,
  Mic,
  BarChart3,
  ShieldCheck,
  FileSpreadsheet,
  Receipt,
  Globe,
  Volume2
} from 'lucide-react';

interface LandingPlanItem {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  priceMonthly: number | string;
  priceYearly: number | string;
  maxFarmers: number;
  aiEnabled: boolean;
  features?: string[] | null;
}

interface LandingTrialSettings {
  defaultTrialDays: number;
  defaultTrialPlanCode: string;
}

export default function LandingPage() {
  const setView = useUIStore((state) => state.setView);
  const setAuthModal = useUIStore((state) => state.setAuthModal);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const initialize = useAuthStore((state) => state.initialize);
  const { t } = useTranslation();

  const [activeTab, setActiveTab] = useState<'collection' | 'farmers' | 'feed'>('collection');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [plans, setPlans] = useState<LandingPlanItem[]>([]);
  const [trialSettings, setTrialSettings] = useState<LandingTrialSettings | null>(null);
  const [plansLoading, setPlansLoading] = useState(true);
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'YEARLY'>('MONTHLY');

  // Initialize auth state from local storage on mount and load configured plans
  useEffect(() => {
    initialize();
    request<{ plans: LandingPlanItem[]; trialSettings?: LandingTrialSettings }>('/subscription/plans')
      .then((res) => {
        setPlans(res.plans || []);
        if (res.trialSettings) {
          setTrialSettings(res.trialSettings);
        }
      })
      .catch(() => {
        // Silently ignore on landing page if backend is unreachable
      })
      .finally(() => setPlansLoading(false));
  }, []);

  // Mock states for interactive sections on the landing page
  const [demoFat, setDemoFat] = useState(4.2);
  const [demoSnf, setDemoSnf] = useState(8.7);
  const [demoQty, setDemoQty] = useState(12.5);
  const [demoMilkType, setDemoMilkType] = useState<'COW' | 'BUFFALO'>('COW');

  const rate = demoMilkType === 'BUFFALO' ? 58.5 : 38.5;
  const demoTotal = Number((demoQty * rate).toFixed(2));

  // Feature tab configurations
  const tabs = [
    { id: 'collection', label: t('landing', 'demoTabCollection'), icon: Milk },
    { id: 'farmers', label: t('landing', 'demoTabFarmers'), icon: Users },
    { id: 'feed', label: t('landing', 'demoTabFeed'), icon: ShoppingBag },
  ];

  return (
    <div className="min-h-screen bg-white font-sans text-[#091e42] overflow-x-hidden">
      
      {/* ─────────────────────────────────────────────────────────────
          GLOBAL HEADER (Atlassian Light Navigation)
          ───────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 bg-white border-b border-[#dfe1e6]/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            
            {/* Left Side: Logo & Main Navigation */}
            <div className="flex items-center gap-8">
              <a href="#" className="flex items-center gap-2 text-[#091e42] font-display text-xl font-bold tracking-tight">
                <div className="w-9 h-9 rounded-xl bg-[#0052cc] flex items-center justify-center shadow-md">
                  <Milk className="w-5 h-5 text-white" />
                </div>
                <span>Lacto<span className="text-[#0065ff]">Flow</span></span>
              </a>

              {/* Desktop Nav Links */}
              <nav className="hidden lg:flex items-center gap-6">
                <div className="relative group">
                  <button className="flex items-center gap-1 text-sm font-semibold text-[#505f79] hover:text-[#091e42] transition cursor-pointer">
                    {t('nav', 'features')} <ChevronDown className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition" />
                  </button>
                  {/* Dropdown menu */}
                  <div className="absolute left-0 mt-2 w-64 bg-white border border-[#dfe1e6] rounded-xl shadow-xl p-4 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition duration-200 translate-y-2 group-hover:translate-y-0 z-10">
                    <div className="space-y-3">
                      <div>
                        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">{t('landing', 'recordMilkIntakeTitle')}</h4>
                        <p className="text-xs text-gray-500 mt-0.5">{t('landing', 'recordMilkIntakeDesc')}</p>
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">{t('landing', 'farmerDirectoryTitle')}</h4>
                        <p className="text-xs text-gray-500 mt-0.5">{t('landing', 'farmerDirectoryDesc')}</p>
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">{t('landing', 'feedInventoryTitle')}</h4>
                        <p className="text-xs text-gray-500 mt-0.5">{t('landing', 'feedInventoryDesc')}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="relative group">
                  <button className="flex items-center gap-1 text-sm font-semibold text-[#505f79] hover:text-[#091e42] transition cursor-pointer">
                    {t('nav', 'rateSheets')} <ChevronDown className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition" />
                  </button>
                  <div className="absolute left-0 mt-2 w-56 bg-white border border-[#dfe1e6] rounded-xl shadow-xl p-3 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition duration-200 translate-y-2 group-hover:translate-y-0 z-10">
                    <div className="space-y-2 text-xs">
                      <a href="#" className="block p-2 hover:bg-gray-50 rounded-lg text-gray-600 hover:text-[#091e42] font-medium">{t('auth', 'fixedRate')}</a>
                      <a href="#" className="block p-2 hover:bg-gray-50 rounded-lg text-gray-600 hover:text-[#091e42] font-medium">{t('auth', 'fatBasedOnly')}</a>
                      <a href="#" className="block p-2 hover:bg-gray-50 rounded-lg text-gray-600 hover:text-[#091e42] font-medium">{t('auth', 'fatSnfBased')}</a>
                    </div>
                  </div>
                </div>

                <a href="#ai-assistant" className="text-sm font-semibold text-[#505f79] hover:text-[#091e42] transition">{t('landing', 'aiBadge')}</a>
                <a href="#pricing" className="text-sm font-semibold text-[#505f79] hover:text-[#091e42] transition">{t('nav', 'pricing')}</a>
                <a href="#features" className="text-sm font-semibold text-[#505f79] hover:text-[#091e42] transition">{t('nav', 'features')}</a>
              </nav>
            </div>

            {/* Right Side: Search, Language, Profile/CTA */}
            <div className="hidden sm:flex items-center gap-4">
              
              {/* Search Bar Mock */}
              <div className="relative w-40 md:w-56">
                <input 
                  type="text" 
                  placeholder={t('nav', 'searchFarmers')} 
                  className="w-full bg-[#fafbfc] border border-[#dfe1e6] hover:border-gray-400 text-xs px-3 py-1.5 pl-8 rounded-lg focus:outline-none focus:border-brand-500 transition text-[#091e42] font-medium"
                />
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
              </div>

              {/* Language Switcher */}
              <LanguageSelector variant="light" />

              {user ? (
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setView('dashboard')}
                    className="bg-[#0052cc] hover:bg-[#0747a6] text-white font-semibold text-xs px-4 py-2 rounded-lg transition shadow-md shadow-brand-500/10 cursor-pointer"
                  >
                    {t('nav', 'dashboard')}
                  </button>
                  <button 
                    onClick={logout}
                    className="border border-[#dfe1e6] hover:bg-gray-50 text-gray-500 hover:text-[#091e42] text-xs px-3 py-2 rounded-lg transition cursor-pointer"
                  >
                    {t('nav', 'logout')}
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setAuthModal(true, 'login')}
                    className="text-xs font-bold text-[#505f79] hover:text-[#091e42] px-3 py-2 transition cursor-pointer"
                  >
                    {t('nav', 'signIn')}
                  </button>
                  <button 
                    onClick={() => setAuthModal(true, 'register')}
                    className="bg-[#0052cc] hover:bg-[#0747a6] text-white font-bold text-xs px-4 py-2 rounded-lg transition shadow-md cursor-pointer"
                  >
                    {t('nav', 'getStarted')}
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Burger Menu Button & Lang Selector */}
            <div className="flex items-center lg:hidden gap-2">
              <LanguageSelector variant="light" />
              <button 
                onClick={() => setAuthModal(true, 'register')}
                className="bg-[#0052cc] text-white text-xs px-3 py-1.5 rounded-lg font-bold transition"
              >
                {t('auth', 'signUp')}
              </button>
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-1.5 rounded-lg border border-[#dfe1e6] text-gray-500 hover:bg-gray-50 transition"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>

          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-b border-[#dfe1e6] bg-[#fafbfc] px-4 pt-2 pb-6 space-y-3 shadow-md">
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm text-[#505f79] hover:text-[#091e42] font-semibold">{t('nav', 'features')}</a>
            <a href="#ai-assistant" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm text-[#505f79] hover:text-[#091e42] font-semibold">{t('landing', 'aiBadge')}</a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm text-[#505f79] hover:text-[#091e42] font-semibold">{t('nav', 'pricing')}</a>
            {user ? (
              <div className="pt-2 flex flex-col gap-2">
                <button 
                  onClick={() => { setView('dashboard'); setMobileMenuOpen(false); }}
                  className="bg-[#0052cc] text-center text-white py-2 rounded-lg text-sm font-semibold"
                >
                  {t('nav', 'dashboard')}
                </button>
                <button 
                  onClick={() => { logout(); setMobileMenuOpen(false); }}
                  className="border border-[#dfe1e6] text-center text-gray-500 py-2 rounded-lg text-sm"
                >
                  {t('nav', 'logout')}
                </button>
              </div>
            ) : (
              <div className="pt-2 flex flex-col gap-2">
                <button 
                  onClick={() => { setAuthModal(true, 'login'); setMobileMenuOpen(false); }}
                  className="border border-[#dfe1e6] text-center text-[#505f79] py-2 rounded-lg text-sm font-semibold"
                >
                  {t('nav', 'signIn')}
                </button>
                <button 
                  onClick={() => { setAuthModal(true, 'register'); setMobileMenuOpen(false); }}
                  className="bg-[#0052cc] text-center text-white py-2 rounded-lg text-sm font-semibold"
                >
                  {t('nav', 'getStarted')}
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* ─────────────────────────────────────────────────────────────
          HERO SECTION
          ───────────────────────────────────────────────────────────── */}
      <section className="relative pt-16 pb-20 md:pt-24 md:pb-28 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center bg-white">
        
        {/* Soft background glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-blue-500/5 rounded-full blur-[120px] pointer-events-none" />

        {/* Small floating badge */}
        <div className="inline-flex items-center gap-1.5 bg-[#deebff] border border-blue-100 px-3.5 py-1 rounded-full text-[#0747a6] text-xs font-bold tracking-wide mb-6">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#0052cc]" /> {t('landing', 'heroBadge')}
        </div>

        {/* Big Headline */}
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-display font-extrabold tracking-tight text-[#091e42] max-w-4xl mx-auto leading-[1.1]">
          {t('landing', 'heroTitle1')} <br />
          <span className="text-[#0052cc]">
            {t('landing', 'heroTitleHighlight')}
          </span>
        </h1>

        {/* Subtitle */}
        <p className="mt-6 text-base sm:text-lg md:text-xl text-[#505f79] max-w-2xl mx-auto font-normal leading-relaxed">
          {t('landing', 'heroSubtitle')}
        </p>

        {/* CTA Buttons */}
        <div className="mt-10 flex flex-col sm:flex-row justify-center items-center gap-4">
          <button 
            onClick={() => setAuthModal(true, 'register')}
            className="w-full sm:w-auto bg-[#0052cc] hover:bg-[#0747a6] text-white font-bold text-sm px-8 py-3.5 rounded-xl transition shadow-lg shadow-brand-500/10 flex items-center justify-center gap-2 group cursor-pointer"
          >
            {t('landing', 'getStartedFree')}
            <ArrowRight className="w-4 h-4 text-white group-hover:translate-x-1 transition" />
          </button>
          
          <button 
            onClick={() => {
              const el = document.getElementById('demo-section');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="w-full sm:w-auto border border-[#dfe1e6] hover:bg-gray-50 text-[#091e42] font-semibold text-sm px-8 py-3.5 rounded-xl transition cursor-pointer"
          >
            {t('landing', 'seeDemo')}
          </button>
        </div>

        <p className="mt-4 text-xs text-gray-400">
          {t('landing', 'noCcRequired')}
        </p>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          INTERACTIVE TABS WORKSPACE (Light Theme matching image)
          ───────────────────────────────────────────────────────────── */}
      <section id="demo-section" className="py-12 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 bg-white">
        
        {/* The Capsule Tab bar (exactly matches screenshot capsule) */}
        <div className="flex justify-center mb-10">
          <div className="inline-flex tab-capsule-bar p-1.5 rounded-full shadow-md">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold tracking-wide transition-all duration-200 cursor-pointer ${
                    isActive 
                      ? 'tab-btn-active' 
                      : 'tab-btn-inactive'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Tab Panel Screen Mockup */}
        <div className="light-panel rounded-2xl overflow-hidden shadow-2xl relative">
          
          {/* Header Bar decoration of the mockup window */}
          <div className="bg-[#f4f5f7] px-4 py-3 border-b border-[#dfe1e6] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-400" />
              <div className="w-3 h-3 rounded-full bg-yellow-400" />
              <div className="w-3 h-3 rounded-full bg-green-400" />
              <span className="text-[10px] text-gray-400 font-mono ml-4">workspace://lactoflow-dashboard/client</span>
            </div>
            <div className="text-[10px] bg-[#deebff] text-[#0747a6] font-bold px-2 py-0.5 rounded border border-blue-100">
              {t('landing', 'liveMockup')}
            </div>
          </div>

          <div className="p-6 md:p-8 bg-[#fafbfc]">
            
            {/* 1. MILK COLLECTION TAB PREVIEW */}
            {activeTab === 'collection' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                
                {/* Left explanation */}
                <div className="lg:col-span-5 space-y-4">
                  <h3 className="text-2xl font-display font-bold text-[#091e42] leading-snug">
                    {t('landing', 'recordMilkIntakeTitle')}
                  </h3>
                  <p className="text-sm text-gray-500 leading-relaxed font-medium">
                    {t('landing', 'recordMilkIntakeDesc')}
                  </p>
                  <ul className="space-y-2 text-xs text-gray-500">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                      <span>{t('landing', 'shiftSupport')}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                      <span>{t('landing', 'fatValidationWarning')}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                      <span>{t('landing', 'printReceipts')}</span>
                    </li>
                  </ul>
                </div>

                {/* Right Interactive Component */}
                <div className="lg:col-span-7 bg-white border border-[#dfe1e6] rounded-xl p-5 shadow-lg">
                  <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">
                    <div className="text-xs font-bold text-[#091e42] uppercase tracking-wider flex items-center gap-1.5">
                      <Calculator className="w-3.5 h-3.5 text-[#0052cc]" /> {t('landing', 'collectionCalculator')}
                    </div>
                    <div className="text-[10px] text-gray-500 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-green-500" /> ₹{rate.toFixed(2)}/L
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">{t('landing', 'milkType')}</label>
                      <select 
                        value={demoMilkType} 
                        onChange={(e) => setDemoMilkType(e.target.value as any)}
                        className="mt-1 w-full bg-[#fafbfc] border border-[#dfe1e6] rounded-lg text-xs py-2 px-2.5 text-[#091e42] font-semibold outline-none focus:border-brand-500 transition"
                      >
                        <option value="COW">{t('landing', 'cow')}</option>
                        <option value="BUFFALO">{t('landing', 'buffalo')}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">{t('landing', 'quantityLitres')}</label>
                      <input 
                        type="number" 
                        value={demoQty} 
                        onChange={(e) => setDemoQty(Number(e.target.value))}
                        className="mt-1 w-full light-input rounded-lg text-xs py-1.5 px-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">{t('landing', 'fatPercent')}</label>
                      <input 
                        type="number" 
                        step="0.1" 
                        value={demoFat} 
                        onChange={(e) => setDemoFat(Number(e.target.value))}
                        className="mt-1 w-full light-input rounded-lg text-xs py-1.5 px-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">{t('landing', 'snfPercent')}</label>
                      <input 
                        type="number" 
                        step="0.1" 
                        value={demoSnf} 
                        onChange={(e) => setDemoSnf(Number(e.target.value))}
                        className="mt-1 w-full light-input rounded-lg text-xs py-1.5 px-2.5"
                      />
                    </div>
                  </div>

                  {/* Pricing Result */}
                  <div className="mt-5 bg-[#deebff] border border-blue-200 rounded-lg p-3.5 flex items-center justify-between text-[#0747a6]">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider block">{t('landing', 'computedPrice')}</span>
                      <span className="text-lg font-bold text-[#091e42]">₹{rate.toFixed(2)} <span className="text-xs text-gray-500 font-normal">{t('landing', 'perLitre')}</span></span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold uppercase tracking-wider block">{t('landing', 'totalPayout')}</span>
                      <span className="text-xl font-black text-[#0052cc]">₹{demoTotal.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. FARMERS TAB PREVIEW */}
            {activeTab === 'farmers' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                
                {/* Left explanation */}
                <div className="lg:col-span-5 space-y-4">
                  <h3 className="text-2xl font-display font-bold text-[#091e42] leading-snug">
                    {t('landing', 'farmerDirectoryTitle')}
                  </h3>
                  <p className="text-sm text-gray-500 leading-relaxed font-medium">
                    {t('landing', 'farmerDirectoryDesc')}
                  </p>
                  <ul className="space-y-2 text-xs text-gray-500">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                      <span>{t('landing', 'checkOutstandingAdvance')}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                      <span>{t('landing', 'toggleActiveStatus')}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                      <span>{t('landing', 'integratedLedger')}</span>
                    </li>
                  </ul>
                </div>

                {/* Right Mock List */}
                <div className="lg:col-span-7 bg-white border border-[#dfe1e6] rounded-xl p-4 shadow-lg">
                  <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-3">
                    <div className="text-xs font-bold text-[#091e42] uppercase tracking-wider flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#0052cc]" /> {t('landing', 'farmersLedgerView')}
                    </div>
                  </div>

                  <div className="space-y-2.5 max-h-[260px] overflow-y-auto">
                    {[
                      { code: 101, name: 'Ramesh Patil', milk: 'COW', advance: 1200, status: 'Active' },
                      { code: 102, name: 'Suresh Deshmukh', milk: 'BUFFALO', advance: 0, status: 'Active' },
                      { code: 103, name: 'Vitthal Jadhav', milk: 'COW', advance: 4500, status: 'Active' },
                    ].map((f) => (
                      <div key={f.code} className="bg-white border border-gray-200 rounded-lg p-3 flex items-center justify-between text-xs hover:border-gray-400 transition">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[#deebff] flex items-center justify-center font-bold text-[#0052cc]">
                            {f.code}
                          </div>
                          <div>
                            <span className="font-bold text-[#091e42] block">{f.name}</span>
                            <span className="text-[10px] text-gray-500 font-semibold uppercase">{t('landing', 'prefers')}: {f.milk}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-gray-400 block font-bold">{t('landing', 'advanceBalance')}</span>
                          <span className={`font-bold ${f.advance > 1000 ? 'text-red-600' : 'text-gray-700'}`}>
                            ₹{f.advance.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            )}

            {/* 3. FEED TAB PREVIEW */}
            {activeTab === 'feed' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                
                {/* Left explanation */}
                <div className="lg:col-span-5 space-y-4">
                  <h3 className="text-2xl font-display font-bold text-[#091e42] leading-snug">
                    {t('landing', 'feedInventoryTitle')}
                  </h3>
                  <p className="text-sm text-gray-500 leading-relaxed font-medium">
                    {t('landing', 'feedInventoryDesc')}
                  </p>
                  <ul className="space-y-2 text-xs text-gray-500">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                      <span>{t('landing', 'trackBulkInventory')}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                      <span>{t('landing', 'recordCustomerFeed')}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                      <span>{t('landing', 'linkedWithAccounts')}</span>
                    </li>
                  </ul>
                </div>

                {/* Right Mock Sales Input */}
                <div className="lg:col-span-7 bg-white border border-[#dfe1e6] rounded-xl p-4 shadow-lg">
                  <div className="flex items-center justify-between pb-3 border-b border-gray-150 mb-3">
                    <div className="text-xs font-bold text-[#091e42] uppercase tracking-wider flex items-center gap-1.5">
                      <ShoppingBag className="w-3.5 h-3.5 text-[#0052cc]" /> {t('landing', 'bookFeedSale')}
                    </div>
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{t('landing', 'stockLeft')}: 82 Bags left</span>
                  </div>

                  <div className="space-y-3.5 text-xs">
                    <div>
                      <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">{t('landing', 'itemName')}</span>
                      <span className="block mt-1 font-semibold text-[#091e42] bg-[#fafbfc] border border-[#dfe1e6] rounded-lg p-2">
                        Kapila Super Feed (50kg Bag)
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">{t('landing', 'quantity')}</span>
                        <span className="block mt-1 font-bold text-[#091e42] bg-[#fafbfc] border border-[#dfe1e6] rounded-lg p-1.5 text-center">
                          2 Bags
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">{t('landing', 'pricePerBag')}</span>
                        <span className="block mt-1 font-bold text-[#091e42] bg-[#fafbfc] border border-[#dfe1e6] rounded-lg p-1.5 text-center">
                          ₹1,600.00
                        </span>
                      </div>
                    </div>

                    <div className="border-t border-gray-200 pt-3 flex items-center justify-between text-xs font-semibold">
                      <div>
                        <span className="text-[10px] text-gray-400 block font-bold uppercase">{t('landing', 'chargedToLedger')}</span>
                        <span className="text-xs text-red-500 font-bold">{t('landing', 'yesAutoDeduct')}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-gray-400 block font-bold uppercase">{t('landing', 'totalSale')}</span>
                        <span className="text-base font-extrabold text-[#091e42]">₹3,200.00</span>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            )}

          </div>
        </div>

      </section>

      {/* ─────────────────────────────────────────────────────────────
          WHY CHOOSE US (Features & Value Propositions)
          ───────────────────────────────────────────────────────────── */}
      <section className="py-20 bg-[#fafbfc] relative border-t border-[#dfe1e6]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-display font-bold text-[#091e42]">
              {t('landing', 'whyChooseUsTitle')}
            </h2>
            <p className="mt-4 text-sm text-[#505f79] font-medium">
              {t('landing', 'whyChooseUsDesc')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* Feature 1 */}
            <div className="bg-white border border-[#dfe1e6] p-6 rounded-2xl hover:shadow-lg transition duration-300 space-y-4">
              <div className="w-10 h-10 rounded-xl bg-[#deebff] flex items-center justify-center text-[#0052cc] shadow-sm">
                <Calculator className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#091e42] font-display">{t('landing', 'instantFatSnfTitle')}</h3>
              <p className="text-xs text-gray-500 leading-relaxed font-semibold">
                {t('landing', 'instantFatSnfDesc')}
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-white border border-[#dfe1e6] p-6 rounded-2xl hover:shadow-lg transition duration-300 space-y-4">
              <div className="w-10 h-10 rounded-xl bg-[#deebff] flex items-center justify-center text-[#0052cc] shadow-sm">
                <Coins className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#091e42] font-display">{t('landing', 'advanceDeductionsTitle')}</h3>
              <p className="text-xs text-gray-500 leading-relaxed font-semibold">
                {t('landing', 'advanceDeductionsDesc')}
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-white border border-[#dfe1e6] p-6 rounded-2xl hover:shadow-lg transition duration-300 space-y-4">
              <div className="w-10 h-10 rounded-xl bg-[#deebff] flex items-center justify-center text-[#0052cc] shadow-sm">
                <CreditCard className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-[#091e42] font-display">{t('landing', 'paymentSettleWizardTitle')}</h3>
              <p className="text-xs text-gray-500 leading-relaxed font-semibold">
                {t('landing', 'paymentSettleWizardDesc')}
              </p>
            </div>

          </div>

        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          AI VOICE & ANALYTICS ASSISTANT SHOWCASE
          ───────────────────────────────────────────────────────────── */}
      <section id="ai-assistant" className="py-20 bg-gradient-to-br from-[#091e42] via-[#0d2d62] to-[#0052cc] text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left: AI Capabilities */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-blue-100 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>{t('landing', 'aiBadge')}</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-display font-bold leading-tight">
                {t('landing', 'aiTitle')}
              </h2>
              <p className="text-sm text-blue-100/90 leading-relaxed">
                {t('landing', 'aiSubtitle')}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="bg-white/10 border border-white/15 rounded-xl p-4 space-y-1.5 backdrop-blur-xs">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Mic className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>{t('landing', 'aiPoint1Title')}</span>
                  </div>
                  <p className="text-xs text-blue-100/80 leading-relaxed">{t('landing', 'aiPoint1Desc')}</p>
                </div>

                <div className="bg-white/10 border border-white/15 rounded-xl p-4 space-y-1.5 backdrop-blur-xs">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <BarChart3 className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>{t('landing', 'aiPoint2Title')}</span>
                  </div>
                  <p className="text-xs text-blue-100/80 leading-relaxed">{t('landing', 'aiPoint2Desc')}</p>
                </div>

                <div className="bg-white/10 border border-white/15 rounded-xl p-4 space-y-1.5 backdrop-blur-xs">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Users className="w-4 h-4 text-sky-300 shrink-0" />
                    <span>{t('landing', 'aiPoint3Title')}</span>
                  </div>
                  <p className="text-xs text-blue-100/80 leading-relaxed">{t('landing', 'aiPoint3Desc')}</p>
                </div>

                <div className="bg-white/10 border border-white/15 rounded-xl p-4 space-y-1.5 backdrop-blur-xs">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>{t('landing', 'aiPoint4Title')}</span>
                  </div>
                  <p className="text-xs text-blue-100/80 leading-relaxed">{t('landing', 'aiPoint4Desc')}</p>
                </div>
              </div>
            </div>

            {/* Right: Live AI Conversation Preview Card */}
            <div className="lg:col-span-6">
              <div className="bg-white text-[#091e42] rounded-2xl shadow-2xl border border-white/20 p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0052cc] to-[#2684ff] flex items-center justify-center text-white">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-extrabold text-[#091e42]">{t('landing', 'aiBadge')}</div>
                      <div className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                        <Volume2 className="w-3 h-3" /> {t('landing', 'aiDemoVoiceBadge')}
                      </div>
                    </div>
                  </div>
                </div>

                {/* User Query Bubble */}
                <div className="flex justify-end">
                  <div className="bg-[#0052cc] text-white text-xs font-semibold px-4 py-2.5 rounded-2xl rounded-tr-sm max-w-[85%] shadow-sm">
                    {t('landing', 'aiDemoUserQuery')}
                  </div>
                </div>

                {/* AI Response Card */}
                <div className="bg-[#f4f5f7] border border-[#dfe1e6] rounded-2xl rounded-tl-sm p-4 space-y-3">
                  <p className="text-xs font-semibold text-[#172b4d] leading-relaxed">
                    {t('landing', 'aiDemoReplySummary')}
                  </p>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="bg-white border border-gray-200 rounded-xl p-2.5 text-center">
                      <div className="text-[10px] font-bold uppercase text-gray-500">{t('landing', 'aiDemoMetricLitres')}</div>
                      <div className="text-sm font-black text-[#0052cc] mt-0.5">486.5 L</div>
                    </div>
                    <div className="bg-white border border-gray-200 rounded-xl p-2.5 text-center">
                      <div className="text-[10px] font-bold uppercase text-gray-500">{t('landing', 'aiDemoMetricFat')}</div>
                      <div className="text-sm font-black text-emerald-600 mt-0.5">4.3 %</div>
                    </div>
                    <div className="bg-white border border-gray-200 rounded-xl p-2.5 text-center">
                      <div className="text-[10px] font-bold uppercase text-gray-500">{t('landing', 'aiDemoMetricAmount')}</div>
                      <div className="text-sm font-black text-[#091e42] mt-0.5">₹21,406</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          COMPLETE PLATFORM FEATURES GRID
          ───────────────────────────────────────────────────────────── */}
      <section id="features" className="py-20 bg-[#fafbfc] border-t border-[#dfe1e6]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14 space-y-3">
            <h2 className="text-3xl font-display font-bold text-[#091e42]">
              {t('landing', 'allFeaturesTitle')}
            </h2>
            <p className="text-sm text-[#505f79] font-medium">
              {t('landing', 'allFeaturesSubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Milk, title: t('landing', 'feat1Title'), desc: t('landing', 'feat1Desc'), color: 'bg-blue-50 text-[#0052cc]' },
              { icon: FileSpreadsheet, title: t('landing', 'feat2Title'), desc: t('landing', 'feat2Desc'), color: 'bg-amber-50 text-amber-700' },
              { icon: ShoppingBag, title: t('landing', 'feat3Title'), desc: t('landing', 'feat3Desc'), color: 'bg-emerald-50 text-emerald-700' },
              { icon: Receipt, title: t('landing', 'feat4Title'), desc: t('landing', 'feat4Desc'), color: 'bg-purple-50 text-purple-700' },
              { icon: Sparkles, title: t('landing', 'feat5Title'), desc: t('landing', 'feat5Desc'), color: 'bg-indigo-50 text-indigo-700' },
              { icon: Globe, title: t('landing', 'feat6Title'), desc: t('landing', 'feat6Desc'), color: 'bg-sky-50 text-sky-700' },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  className="bg-white border border-[#dfe1e6] rounded-2xl p-6 hover:shadow-lg hover:-translate-y-0.5 transition duration-200 space-y-3"
                >
                  <div className={`w-11 h-11 rounded-xl ${item.color} flex items-center justify-center`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-extrabold text-[#091e42] font-display">{item.title}</h3>
                  <p className="text-xs text-[#505f79] leading-relaxed font-medium">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          SUBSCRIPTION PLANS & TRIAL (Live from Admin Panel)
          ───────────────────────────────────────────────────────────── */}
      <section id="pricing" className="py-20 bg-white relative border-t border-[#dfe1e6]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
            {trialSettings && (
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#0052cc] text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {t('landing', 'pricingTrialBadge').replace('{days}', String(trialSettings.defaultTrialDays))}
                </span>
              </div>
            )}
            <h2 className="text-3xl font-display font-bold text-[#091e42]">
              {t('landing', 'pricingTitle')}
            </h2>
            <p className="text-sm text-[#505f79] font-medium">
              {t('landing', 'pricingSubtitle')}
            </p>

            <div className="pt-2 flex justify-center">
              <div className="inline-flex items-center bg-[#f4f5f7] border border-[#dfe1e6] rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => setBillingCycle('MONTHLY')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    billingCycle === 'MONTHLY'
                      ? 'bg-[#0052cc] text-white shadow-sm'
                      : 'text-[#505f79] hover:text-[#091e42]'
                  }`}
                >
                  {t('landing', 'pricingMonthly')}
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('YEARLY')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    billingCycle === 'YEARLY'
                      ? 'bg-[#0052cc] text-white shadow-sm'
                      : 'text-[#505f79] hover:text-[#091e42]'
                  }`}
                >
                  {t('landing', 'pricingYearly')}
                </button>
              </div>
            </div>
          </div>

          {plansLoading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#505f79]">
              <Loader2 className="w-5 h-5 animate-spin text-[#0052cc]" />
              <span>{t('landing', 'pricingLoading')}</span>
            </div>
          ) : plans.length === 0 ? (
            <div className="text-center py-10 text-sm text-[#505f79] bg-[#fafbfc] border border-[#dfe1e6] rounded-2xl">
              {t('landing', 'pricingEmpty')}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {plans.map((plan) => {
                const price =
                  billingCycle === 'YEARLY'
                    ? Number(plan.priceYearly || 0)
                    : Number(plan.priceMonthly || 0);
                const isDefaultTrial = trialSettings?.defaultTrialPlanCode === plan.code;

                return (
                  <div
                    key={plan.id}
                    className={`rounded-2xl p-6 flex flex-col justify-between transition duration-200 ${
                      isDefaultTrial
                        ? 'bg-[#f8fbff] border-2 border-[#0052cc] shadow-lg'
                        : 'bg-white border border-[#dfe1e6] hover:shadow-md'
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-lg font-extrabold text-[#091e42] font-display">{plan.name}</h3>
                          <span className="text-[11px] font-mono text-[#505f79]">{plan.code}</span>
                        </div>
                        {isDefaultTrial && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#0052cc] text-white text-[10px] font-bold uppercase tracking-wider">
                            {t('landing', 'pricingTrialTag').replace(
                              '{days}',
                              String(trialSettings?.defaultTrialDays ?? 15)
                            )}
                          </span>
                        )}
                      </div>

                      {plan.description && (
                        <p className="text-xs text-[#505f79] leading-relaxed">{plan.description}</p>
                      )}

                      <div className="pt-1">
                        <span className="text-3xl font-black text-[#091e42]">
                          ₹{price.toLocaleString('en-IN')}
                        </span>
                        <span className="text-xs text-[#505f79] font-semibold">
                          {billingCycle === 'YEARLY' ? t('landing', 'pricingPerYear') : t('landing', 'pricingPerMonth')}
                        </span>
                      </div>

                      <div className="border-t border-[#dfe1e6]/70 pt-4 space-y-2 text-xs text-[#172b4d]">
                        <div className="flex items-center gap-2 font-semibold">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>
                            {t('landing', 'pricingUpToFarmers').replace(
                              '{count}',
                              plan.maxFarmers.toLocaleString('en-IN')
                            )}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 font-semibold">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>
                            {plan.aiEnabled ? t('landing', 'pricingAiIncluded') : t('landing', 'pricingCoreTools')}
                          </span>
                        </div>
                        {Array.isArray(plan.features) &&
                          plan.features.map((feat, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              <span>{feat}</span>
                            </div>
                          ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => (user ? setView('dashboard') : setAuthModal(true, 'register'))}
                      className={`mt-6 w-full py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                        isDefaultTrial
                          ? 'bg-[#0052cc] hover:bg-[#0747a6] text-white shadow-sm'
                          : 'bg-[#f4f5f7] hover:bg-[#ebecf0] text-[#091e42]'
                      }`}
                    >
                      {user
                        ? t('landing', 'pricingGoToDashboard')
                        : t('landing', 'pricingStartTrial').replace(
                            '{days}',
                            String(trialSettings?.defaultTrialDays ?? 15)
                          )}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          FOOTER
          ───────────────────────────────────────────────────────────── */}
      <footer className="bg-white border-t border-[#dfe1e6] py-12 text-center text-xs text-[#505f79] font-medium">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-[#0052cc] flex items-center justify-center">
              <Milk className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="font-bold text-[#091e42]">{t('landing', 'footerBrand')}</span>
          </div>
          <p>© {new Date().getFullYear()} {t('landing', 'allRightsReserved')}</p>
          <div className="flex gap-4">
            <a href="#" className="hover:text-[#091e42] transition">{t('landing', 'terms')}</a>
            <a href="#" className="hover:text-[#091e42] transition">{t('landing', 'privacy')}</a>
            <a href="#" className="hover:text-[#091e42] transition">{t('landing', 'support')}</a>
          </div>
        </div>
      </footer>

    </div>
  );
}
