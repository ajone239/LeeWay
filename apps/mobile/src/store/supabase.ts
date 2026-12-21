import { createClient } from '@supabase/supabase-js';
import { sharedPersist } from './persist';
import { Database } from '@leeway/common';
import { AppState } from 'react-native';
import { useUserStore } from './user-store';

function requireEnv(name: string, value: string | undefined): string {
    if (!value) {
        throw new Error(`Missing env var ${name}; set it in apps/mobile/.env`);
    }
    return value;
}

const SUPABASE_URL = requireEnv('EXPO_PUBLIC_SUPABASE_URL', process.env.EXPO_PUBLIC_SUPABASE_URL);
const SUPABASE_PUBLISHABLE_KEY = requireEnv(
    'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
        storage: sharedPersist,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false
    }
});

AppState.addEventListener('change', (state) => {
    if (useUserStore.getState().offlineMode) return;
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
});

export function pullLocalJobs() {
    // pull
    return supabase.from('jobs').select(`
        *,
        creator:profiles!jobs_created_by_fkey(name),
        tasks(
            *,
            creator:profiles!tasks_created_by_fkey(name)
        )
    `);
}

export function pullAllData(id: string) {
    return supabase
        .from('profiles')
        .select(
            `
            *,
            org:organizations(
                *,
                customers(*),
                jobs!jobs_org_id_fkey(
                    *,
                    creator:profiles!jobs_created_by_fkey(name),
                    tasks(
                        *,
                        creator:profiles!tasks_created_by_fkey(name)
                    )
                )
            )`
        )
        .eq('id', id)
        .single();
}

export function pullCustomers() {
    return supabase.from('customers').select('*');
}

export function insertCustomer(orgId: string, name: string, description: string | null) {
    return supabase.from('customers').insert({ org_id: orgId, name, description });
}
