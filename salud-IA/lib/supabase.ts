import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const supabaseUrl = 'https://pxdqtpoygnifbpobhueb.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB4ZHF0cG95Z25pZmJwb2JodWViIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NDQ4NTA4MywiZXhwIjoyMDkwMDYxMDgzfQ.pBFaVn-e4NiMdUn6I9LBwZOPd7FfGvCbM4bIvWiUvr0';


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
