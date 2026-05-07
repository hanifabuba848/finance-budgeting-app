import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { create } from 'zustand';

import { API_URL } from '@/constants/config';

// Wrapper to fix "ExpoSecureStore.default.setValueWithKeyAsync is not a function" on Web
async function setStorageItem(key: string, value: string) {
  if (Platform.OS === 'web') {
    localStorage.setItem(key, value);
  } else {
    await SecureStore.setItemAsync(key, value);
  }
}

async function getStorageItem(key: string) {
  if (Platform.OS === 'web') {
    return localStorage.getItem(key);
  } else {
    return await SecureStore.getItemAsync(key);
  }
}

async function deleteStorageItem(key: string) {
  if (Platform.OS === 'web') {
    localStorage.removeItem(key);
  } else {
    await SecureStore.deleteItemAsync(key);
  }
}

const K = {
  access: 'fb_access',
  refresh: 'fb_refresh',
  user: 'fb_user',
} as const;

export type User = {
  id: string;
  email: string;
  name: string;
  currency: string;
  created_at: string;
};

type State = {
  token: string | null;
  refreshToken: string | null;
  user: User | null;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  setSession: (token: string, refreshToken: string, user: User) => Promise<void>;
  setTokens: (token: string, refreshToken: string) => Promise<void>;
  setUser: (user: User) => Promise<void>;
  logout: () => Promise<void>;
};

export const useAuthStore = create<State>((set, get) => ({
  token: null,
  refreshToken: null,
  user: null,
  hydrated: false,

  hydrate: async () => {
    try {
      const [token, refreshToken, raw] = await Promise.all([
        getStorageItem(K.access),
        getStorageItem(K.refresh),
        getStorageItem(K.user),
      ]);
      const user = raw ? (JSON.parse(raw) as User) : null;
      set({ token, refreshToken, user, hydrated: true });
    } catch {
      set({ hydrated: true });
    }
  },

  setSession: async (token, refreshToken, user) => {
    await Promise.all([
      setStorageItem(K.access, token),
      setStorageItem(K.refresh, refreshToken),
      setStorageItem(K.user, JSON.stringify(user)),
    ]);
    set({ token, refreshToken, user });
  },

  setTokens: async (token, refreshToken) => {
    await Promise.all([
      setStorageItem(K.access, token),
      setStorageItem(K.refresh, refreshToken),
    ]);
    set({ token, refreshToken });
  },

  setUser: async (user) => {
    await setStorageItem(K.user, JSON.stringify(user));
    set({ user });
  },

  logout: async () => {
    const refreshToken = get().refreshToken;
    try {
      if (refreshToken) {
        await fetch(`${API_URL}/auth/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
      }
    } catch {
      /* ignore network errors on logout */
    }
    await Promise.all([
      deleteStorageItem(K.access).catch(() => {}),
      deleteStorageItem(K.refresh).catch(() => {}),
      deleteStorageItem(K.user).catch(() => {}),
    ]);
    set({ token: null, refreshToken: null, user: null });
  },
}));
