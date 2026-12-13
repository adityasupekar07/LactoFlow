export interface RegisteredDairySummary {
  adminId: string;
  dairyName: string;
  ownerName: string;
  village: string;
  taluka: string;
  district: string;
  state: string;
  dairyMobile: string;
  dairyStatus: string;
  customerId: string;
  customerCode: number;
  customerName: string;
  milkType: 'COW' | 'BUFFALO' | 'MIX';
}

export interface FarmerOverviewData {
  farmer: {
    id: string;
    code: number;
    name: string;
    mobile: string;
    milkType: 'COW' | 'BUFFALO' | 'MIX';
    address?: string | null;
  };
  dairy: {
    id: string;
    dairyName: string;
    ownerName: string;
    village: string;
    taluka: string;
    district: string;
    state: string;
    mobile: string;
    paymentPeriod: string;
    accountStatus: string;
  };
  today: {
    entries: number;
    litres: number;
    amount: number;
    avgFat: number;
    avgSnf: number;
  };
  unsettled: {
    entries: number;
    litres: number;
    amount: number;
  };
  allTime: {
    entries: number;
    litres: number;
    amount: number;
  };
  dues: {
    pendingFeedDues: number;
    pendingAdvanceBalance: number;
    estimatedNetPayable: number;
  };
  recentEntries: FarmerMilkEntry[];
}

export interface FarmerMilkEntry {
  id: string;
  date: string;
  shift: 'MORNING' | 'EVENING';
  milkType: 'COW' | 'BUFFALO' | 'MIX';
  quantity: number;
  fat: number;
  snf: number;
  rate: number;
  totalAmount: number;
  isSettled: boolean;
}

export interface FarmerAdvanceItem {
  id: string;
  advanceNumber: string;
  originalAmount: number;
  recoveredAmount: number;
  pendingAmount: number;
  status: string;
  notes?: string | null;
  givenDate: string;
  transactions: Array<{
    id: string;
    type: string;
    amount: number;
    notes?: string | null;
    createdAt: string;
  }>;
}

export interface FarmerFeedSaleItem {
  id: string;
  foodName: string;
  quantity: number;
  sellRate: number;
  totalAmount: number;
  amountPaid: number;
  pendingAmount: number;
  isCashPayment: boolean;
  saleDate: string;
}

export interface FarmerSettlementItem {
  id: string;
  settlementNumber: string;
  paymentPeriod?: string | null;
  cycleStartDate: string;
  cycleEndDate: string;
  totalLitres: number;
  avgFat: number;
  avgSnf: number;
  grossMilkAmount: number;
  previousFeedPending: number;
  feedDeductionAmount: number;
  remainingFeedBalance: number;
  previousAdvancePending: number;
  advanceDeductionAmount: number;
  remainingAdvanceBalance: number;
  netPayableAmount: number;
  paymentMode: string;
  status: string;
  remarks?: string | null;
  createdAt: string;
}
