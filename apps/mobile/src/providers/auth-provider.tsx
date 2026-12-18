import { PropsWithChildren, useEffect, useState } from 'react';
import { AuthContext } from '@/hooks/use-auth-context';
import { supabase } from '@/store/supabase';
import { Profile, Organization } from '@leeway/common';

export default function AuthProvider({ children }: PropsWithChildren) {
    const [claims, setClaims] = useState<Record<string, any> | undefined | null>();
    const [profile, setProfile] = useState<Profile | null>();
    const [org, setOrg] = useState<Organization | null>();
    const [isLoading, setIsLoading] = useState<boolean>(true);

    useEffect(() => {
        const fetchClaims = async () => {
            setIsLoading(true);

            const { data, error } = await supabase.auth.getClaims();

            if (error) {
                console.error('Error fetching claims:', error);
            }

            setClaims(data?.claims ?? null);
            setIsLoading(false);
        };

        fetchClaims();

        const {
            data: { subscription }
        } = supabase.auth.onAuthStateChange(async (event, _session) => {
            console.log('Auth state changed:', { event });
            const { data } = await supabase.auth.getClaims();
            setClaims(data?.claims ?? null);
        });

        return () => {
            subscription.unsubscribe();
        };
    }, []);

    useEffect(() => {
        let stale = false;
        const fetchProfile = async () => {
            if (!claims) {
                setProfile(null);
                setOrg(null);
                return;
            }

            const { data, error } = await supabase
                .from('profiles')
                .select('*, organizations(*)')
                .eq('id', claims.sub)
                .single();

            if (stale) return;

            if (error) {
                console.error(
                    `Failed to grab profile due to: ${error?.message ?? 'unknown error'}`
                );

                setProfile(null);
                setOrg(null);
                return;
            }

            const profile = data as Profile;
            const org = data.organizations as Organization;

            setOrg(org);
            setProfile(profile);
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
                profile,
                org,
                isLoading,
                isLoggedIn: claims != undefined
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}
