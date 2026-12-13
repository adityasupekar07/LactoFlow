import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useFarmerAuthStore } from './store/useFarmerAuthStore';
import { FarmerLoginPage } from './pages/FarmerLoginPage';
import { DairySelectPage } from './pages/DairySelectPage';
import { FarmerLayout, type FarmerTab } from './layouts/FarmerLayout';
import { OverviewTab } from './pages/OverviewTab';
import { MilkCollectionTab } from './pages/MilkCollectionTab';
import { AdvancesTab } from './pages/AdvancesTab';
import { FeedSalesTab } from './pages/FeedSalesTab';
import { SettlementsTab } from './pages/SettlementsTab';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function FarmerPortalContent() {
  const { mobile, selectedDairyId, isChecking, checkSession } = useFarmerAuthStore();
  const [activeTab, setActiveTab] = useState<FarmerTab>('overview');

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  if (isChecking) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-2 text-gray-500 text-sm bg-[#f4f5f7]">
        <Loader2 className="w-6 h-6 animate-spin text-[#0052cc]" />
        <span>Loading Farmer Portal...</span>
      </div>
    );
  }

  if (!mobile) {
    return <FarmerLoginPage />;
  }

  if (!selectedDairyId) {
    return <DairySelectPage />;
  }

  return (
    <FarmerLayout activeTab={activeTab} onTabChange={setActiveTab}>
      {activeTab === 'overview' && (
        <OverviewTab adminId={selectedDairyId} onNavigateTab={setActiveTab} />
      )}
      {activeTab === 'milk' && <MilkCollectionTab adminId={selectedDairyId} />}
      {activeTab === 'advances' && <AdvancesTab adminId={selectedDairyId} />}
      {activeTab === 'feed' && <FeedSalesTab adminId={selectedDairyId} />}
      {activeTab === 'settlements' && <SettlementsTab adminId={selectedDairyId} />}
    </FarmerLayout>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <FarmerPortalContent />
    </QueryClientProvider>
  );
}
