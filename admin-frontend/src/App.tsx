import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { AdminLayout, type AdminTab } from './layouts/AdminLayout';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AnalyticsOverviewPage } from './pages/AnalyticsOverviewPage';
import { useSuperAdminAuthStore } from './store/useSuperAdminAuthStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function AdminAppContent() {
  const { superAdmin, isCheckingSession, checkSession } = useSuperAdminAuthStore();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  if (isCheckingSession) {
    return (
      <div className="min-h-screen bg-[#091e42] flex items-center justify-center text-white gap-3 text-sm font-semibold">
        <Loader2 className="w-5 h-5 animate-spin text-emerald-300" />
        <span>Verifying Super Admin session...</span>
      </div>
    );
  }

  // Direct Admin Login page when unauthenticated; opens Admin Panel immediately after login
  if (!superAdmin) {
    return <AdminLoginPage />;
  }

  return (
    <AdminLayout activeTab={activeTab} onTabChange={setActiveTab}>
      {activeTab === 'overview' && <AnalyticsOverviewPage />}
      {activeTab !== 'overview' && (
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-sm text-gray-500">
          Section <strong>{activeTab}</strong> will be enabled in Day 5.
        </div>
      )}
    </AdminLayout>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AdminAppContent />
    </QueryClientProvider>
  );
}
