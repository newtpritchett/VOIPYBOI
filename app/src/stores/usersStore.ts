import { create } from 'zustand';

interface UsersState {
  onlineUsers: string[];
  setOnlineUsers: (users: string[]) => void;
}

export const useUsersStore = create<UsersState>((set) => ({
  onlineUsers: [],
  setOnlineUsers: (onlineUsers) => set({ onlineUsers }),
}));
