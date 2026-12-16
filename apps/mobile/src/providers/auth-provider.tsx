import { PropsWithChildren, useState } from 'react';
import { AuthContext } from '@/hooks/use-auth-context';

export default function AuthProvider({ children }: PropsWithChildren) {
    const [claims, setClaims] = useState<Record<string, any> | undefined | null>();
    const [profile, setProfile] = useState<any>();
    const [isLoading, setIsLoading] = useState<boolean>(true);

    return (
        <AuthContext.Provider
            value={{
                claims,
                isLoading,
                profile,
                isLoggedIn: claims != undefined,
                logIn: () => setClaims({ test: 'test' }),
                logOut: () => setClaims(null)
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}
