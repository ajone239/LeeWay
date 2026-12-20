import { PropsWithChildren, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { AccessMode, AuthContext } from '@/hooks/use-auth-context';
import { supabase } from '@/store/supabase';
import { useUserStore } from '@/store/user-store';
import { useJobsStore } from '@/store/job-store';

export default function AuthProvider({ children }: PropsWithChildren) {
    const [claims, setClaims] = useState<Record<string, any> | undefined | null>();
    const [accessMode, setAccessMode] = useState<AccessMode>('signedOut');

    const profile = useUserStore((s) => s.profile);
    const resetProfile = useUserStore((s) => s.reset);
    const setInfo = useUserStore((s) => s.setInfo);
    const offlineMode = useUserStore((s) => s.offlineMode);
    const setOfflineMode = useUserStore((s) => s.setOfflineMode);

    const resetJobs = useJobsStore((s) => s.reset);
    const setJobs = useJobsStore((s) => s.setJobs);

    useEffect(() => {
        const fetchClaims = async () => {
            if (offlineMode) {
                console.log('Skipped initial claims fetching due to offlineMode');
                return;
            }

            const { data, error } = await supabase.auth.getClaims();

            if (error?.name == 'AuthRetryableFetchError') {
                console.warn('Failed to establish a connection with the server:', error);
                Alert.alert('Offline', "Couldn't reach the server. Switching to offline mode.");
                setOfflineMode(true);
                return;
            }

            if (error) {
                console.error('Error fetching claims:', error);
                console.error(JSON.stringify(error, null, 2));
            }

            setClaims(data?.claims ?? null);
        };

        fetchClaims();

        const {
            data: { subscription }
        } = supabase.auth.onAuthStateChange(async (event, _session) => {
            console.log('Auth state changed:', { event });

            if (event === 'SIGNED_OUT') {
                resetProfile();
                resetJobs();
            }

            if (offlineMode) {
                console.log('Skipped subbed claims fetching due to offlineMode');
                return;
            }

            const { data } = await supabase.auth.getClaims();
            setClaims(data?.claims ?? null);
        });

        return () => {
            subscription?.unsubscribe();
        };
    }, [offlineMode]);

    useEffect(() => {
        let stale = false;
        const fetchProfile = async () => {
            if (!claims) {
                return;
            }

            const { data, error } = await supabase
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
                .eq('id', claims.sub)
                .single();

            if (stale) return;

            if (error) {
                console.error(
                    `Failed to grab profile due to: ${error?.message ?? 'unknown error'}`
                );

                return;
            }

            const {
                org: { customers, jobs, ...org },
                ...profile
            } = data;

            setJobs(jobs);
            setInfo(profile, org, customers);
        };

        fetchProfile();

        return () => {
            stale = true;
        };
    }, [claims]);

    useEffect(() => {
        if (claims != undefined && !offlineMode) {
            setAccessMode('online');
        } else if (profile) {
            setAccessMode('offline');
        } else {
            setAccessMode('signedOut');
        }
    }, [claims, profile, offlineMode]);

    useEffect(() => {
        console.log('Access mode:', accessMode);
    }, [accessMode]);

    useEffect(() => {
        if (offlineMode) supabase.auth.stopAutoRefresh();
        else supabase.auth.startAutoRefresh();
    }, [offlineMode]);

    return (
        <AuthContext.Provider
            value={{
                claims,
                isLoggedIn: accessMode == 'online' || accessMode == 'offline',
                accessMode
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}
