import { create } from 'zustand';
import { farmerApi, unwrapData } from '../api/client';
import type { RegisteredDairySummary } from '../types/farmer';

const SELECTED_DAIRY_KEY = 'lactoflow_farmer_selected_dairy';

interface FarmerAuthState {
  mobile: string | null;
  dairies: RegisteredDairySummary[];
  selectedDairyId: string | null;
  isChecking: boolean;
  checkSession: () => Promise<void>;
  setAuthSession: (mobile: string, dairies: RegisteredDairySummary[]) => void;
  selectDairy: (adminId: string | null) => void;
  logout: () => Promise<void>;
}

export const useFarmerAuthStore = create<FarmerAuthState>((set, get) => ({
  mobile: null,
  dairies: [],
  selectedDairyId: (() => {
    try {
      return localStorage.getItem(SELECTED_DAIRY_KEY);
    } catch {
      return null;
    }
  })(),
  isChecking: true,

  checkSession: async () => {
    set({ isChecking: true });
    try {
      const res = await farmerApi.get('/auth/me');
      const data = unwrapData<{ mobile: string; dairies: RegisteredDairySummary[] }>(res);
      const currentSelected = get().selectedDairyId;
      const isValidSelection = data.dairies.some((d) => d.adminId === currentSelected);
      const nextSelected = isValidSelection
        ? currentSelected
        : data.dairies.length === 1
        ? data.dairies[0].adminId
        : null;

      if (nextSelected) {
        try {
          localStorage.setItem(SELECTED_DAIRY_KEY, nextSelected);
        } catch {
          // ignore
        }
      }

      set({
        mobile: data.mobile,
        dairies: data.dairies,
        selectedDairyId: nextSelected,
        isChecking: false,
      });
    } catch {
      set({ mobile: null, dairies: [], selectedDairyId: null, isChecking: false });
    }
  },

  setAuthSession: (mobile, dairies) => {
    const currentSelected = get().selectedDairyId;
    const isValidSelection = dairies.some((d) => d.adminId === currentSelected);
    const nextSelected = isValidSelection
      ? currentSelected
      : dairies.length === 1
      ? dairies[0].adminId
      : null;

    if (nextSelected) {
      try {
        localStorage.setItem(SELECTED_DAIRY_KEY, nextSelected);
      } catch {
        // ignore
      }
    }

    set({ mobile, dairies, selectedDairyId: nextSelected, isChecking: false });
  },

  selectDairy: (adminId) => {
    try {
      if (adminId) {
        localStorage.setItem(SELECTED_DAIRY_KEY, adminId);
      } else {
        localStorage.removeItem(SELECTED_DAIRY_KEY);
      }
    } catch {
      // ignore
    }
    set({ selectedDairyId: adminId });
  },

  logout: async () => {
    try {
      await farmerApi.post('/auth/logout');
    } catch {
      // ignore
    }
    try {
      localStorage.removeItem(SELECTED_DAIRY_KEY);
    } catch {
      // ignore
    }
    set({ mobile: null, dairies: [], selectedDairyId: null });
  },
}));
