import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

/** Token in SecureStore on native, AsyncStorage (localStorage) on web. */
const secure = {
  getItem: (k: string) => (Platform.OS === 'web' ? AsyncStorage.getItem(k) : SecureStore.getItemAsync(k)),
  setItem: (k: string, v: string) => (Platform.OS === 'web' ? AsyncStorage.setItem(k, v) : SecureStore.setItemAsync(k, v)),
  removeItem: (k: string) => (Platform.OS === 'web' ? AsyncStorage.removeItem(k) : SecureStore.deleteItemAsync(k)),
};

type Session = {
  token: string | null;
  hydrated: boolean;
  setToken: (t: string | null) => void;
  signOut: () => void;
};

export const useSession = create<Session>()(
  persist(
    (set) => ({
      token: null,
      hydrated: false,
      setToken: (token) => set({ token }),
      signOut: () => set({ token: null }),
    }),
    {
      name: 'birkun-session',
      storage: createJSONStorage(() => secure),
      partialize: (s) => ({ token: s.token }),
      onRehydrateStorage: () => () => useSession.setState({ hydrated: true }),
    },
  ),
);

/** Device-local preferences and flow state that doesn't belong on the server. */
type Prefs = {
  lang: number; // 0 uz, 1 ru, 2 en
  seenIntro: boolean; // passed splash → lang → onboarding
  /** Registration draft kept between reg → sms → form */
  regName: string;
  regPhone: string;
  regInvite: string;
  regDevCode: string;
  setLang: (l: number) => void;
  setSeenIntro: (v: boolean) => void;
  setReg: (p: Partial<Pick<Prefs, 'regName' | 'regPhone' | 'regInvite' | 'regDevCode'>>) => void;
};

export const usePrefs = create<Prefs>()(
  persist(
    (set) => ({
      lang: 0,
      seenIntro: false,
      regName: '',
      regPhone: '',
      regInvite: '',
      regDevCode: '',
      setLang: (lang) => set({ lang }),
      setSeenIntro: (seenIntro) => set({ seenIntro }),
      setReg: (p) => set(p),
    }),
    {
      name: 'birkun-prefs', storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ lang: s.lang, seenIntro: s.seenIntro, regName: s.regName, regPhone: s.regPhone, regInvite: s.regInvite }),
    },
  ),
);
