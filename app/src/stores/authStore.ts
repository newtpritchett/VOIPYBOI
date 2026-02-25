import { create } from 'zustand';

interface AuthState {
  username: string | null;
  isConnected: boolean;
  error: string | null;
  setUsername: (username: string) => void;
  setConnected: (connected: boolean) => void;
  setError: (error: string | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  username: null,
  isConnected: false,
  error: null,
  setUsername: (username) => set({ username, error: null }),
  setConnected: (isConnected) => set({ isConnected }),
  setError: (error) => set({ error }),
  logout: () => set({ username: null, isConnected: false, error: null }),
}));
