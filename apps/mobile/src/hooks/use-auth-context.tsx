import { Organization, Profile } from '@leeway/common';
import { createContext, useContext } from 'react';

export type AuthData = {
    claims?: Record<string, any> | null;
    profile?: Profile | null;
    org?: Organization | null;
    isLoading: boolean;
    isLoggedIn: boolean;
};

export const AuthContext = createContext<AuthData>({
    claims: undefined,
    profile: undefined,
    org: undefined,
    isLoading: true,
    isLoggedIn: false
});

export const useAuthContext = () => useContext(AuthContext);
