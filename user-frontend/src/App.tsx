import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useFarmerAuthStore } from './store/useFarmerAuthStore';
import { FarmerLoginPage } from './pages/FarmerLoginPage';
import { DairySelectPage } from './pages/DairySelectPage';
import { FarmerLayout, type FarmerTab } from './layouts/FarmerLayout';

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
      <div className="bg-white rounded-2xl border border-gray-200 p-6 text-sm text-gray-600">
        Selected Dairy ID: <span className="font-mono font-bold text-[#091e42]">{selectedDairyId}</span> — Active Tab:{' '}
        <span className="font-bold text-[#0052cc]">{activeTab}</span>
      </div>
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
