import { Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * Storage adapter compatible con web y native.
 * En web usa localStorage, en native usa AsyncStorage (lazy import).
 */
const createStorage = () => {
    if (Platform.OS === 'web') {
        return {
            getItem: (key: string) => {
                try { return globalThis.localStorage.getItem(key); } catch { return null; }
            },
            setItem: (key: string, value: string) => {
                try { globalThis.localStorage.setItem(key, value); } catch { }
            },
            removeItem: (key: string) => {
                try { globalThis.localStorage.removeItem(key); } catch { }
            },
        };
    }

    // Native: lazy import AsyncStorage
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    return AsyncStorage;
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        storage: createStorage(),
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});
