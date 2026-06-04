// src/store/authStore.js
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,

      setAuth: (data) => set({
        user: data.user,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        isAuthenticated: true,
      }),

      updateUser: (updates) => set((state) => ({
        user: state.user ? { ...state.user, ...updates } : null,
      })),

      updateTokens: (accessToken, refreshToken) => set((state) => ({
        accessToken,
        refreshToken: refreshToken || state.refreshToken,
      })),

      logout: () => set({
        user: null,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
      }),

      getAccessToken: () => get().accessToken,
      getRefreshToken: () => get().refreshToken,
      getRole: () => get().user?.role || null,
      isDriver: () => get().user?.role === 'DRIVER',
      isClient: () => get().user?.role === 'CLIENT',
      isAdmin: () => get().user?.role === 'ADMIN',
    }),
    {
      name: 'naqil-auth',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

export default useAuthStore;
