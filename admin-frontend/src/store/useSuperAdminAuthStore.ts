import { create } from 'zustand';
import { adminApi, unwrapData } from '../api/client';
import type { SuperAdminUser } from '../types/superAdmin';

interface SuperAdminAuthState {
  superAdmin: SuperAdminUser | null;
  isCheckingSession: boolean;
  authError: string | null;
  checkSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useSuperAdminAuthStore = create<SuperAdminAuthState>((set) => ({
  superAdmin: null,
  isCheckingSession: true,
  authError: null,

  checkSession: async () => {
    set({ isCheckingSession: true });
    try {
      const res = await adminApi.get('/auth/me');
      const { superAdmin } = unwrapData<{ superAdmin: SuperAdminUser }>(res);
      set({ superAdmin, isCheckingSession: false, authError: null });
    } catch {
      set({ superAdmin: null, isCheckingSession: false });
    }
  },

  login: async (email: string, password: string) => {
    set({ authError: null });
    try {
      const res = await adminApi.post('/auth/login', { email, password });
      const { superAdmin } = unwrapData<{ superAdmin: SuperAdminUser }>(res);
      set({ superAdmin, authError: null });
      return true;
    } catch (err: any) {
      set({ authError: err?.message || 'Login failed' });
      return false;
    }
  },

  logout: async () => {
    try {
      await adminApi.post('/auth/logout');
    } finally {
      set({ superAdmin: null, authError: null });
    }
  },

  clearError: () => set({ authError: null }),
}));
