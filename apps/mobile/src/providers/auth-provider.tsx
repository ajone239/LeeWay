import { PropsWithChildren, useEffect, useState } from 'react';
import { AuthContext } from '@/hooks/use-auth-context';
import { supabase } from '@/store/supabase';
import { useUserStore } from '@/store/user-store';
import { useJobsStore } from '@/store/job-store';

export default function AuthProvider({ children }: PropsWithChildren) {
    const [claims, setClaims] = useState<Record<string, any> | undefined | null>();
    const [isLoading, setIsLoading] = useState<boolean>(true);

    const resetProfile = useUserStore((s) => s.reset);
    const setInfo = useUserStore((s) => s.setInfo);
    const setOfflineMode = useUserStore((s) => s.setOfflineMode);

    const resetJobs = useJobsStore((s) => s.reset);
    const setJobs = useJobsStore((s) => s.setJobs);

    useEffect(() => {
        const fetchClaims = async () => {
            setIsLoading(true);

            const { data, error } = await supabase.auth.getClaims();

            if (error?.name == 'AuthRetryableFetchError') {
                console.error("Frick!");
                setOfflineMode(true);
                setIsLoading(false);
                return;
            }

            if (error) {
                console.error('Error fetching claims:', error);
                console.error(JSON.stringify(error, null, 2));
            }

            setClaims(data?.claims ?? null);
            setIsLoading(false);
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

            const { data } = await supabase.auth.getClaims();
            setClaims(data?.claims ?? null);
        });

        return () => {
            subscription?.unsubscribe();
        };
    }, []);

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

    return (
        <AuthContext.Provider
            value={{
                claims,
                isLoading,
                isLoggedIn: claims != undefined
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}
