import { createContext, useContext } from 'react';

export type AccessMode = 'signedOut' | 'online' | 'offline';

export type AuthData = {
    claims?: Record<string, any> | null;
    accessMode: AccessMode;
    isLoggedIn: boolean;
};

export const AuthContext = createContext<AuthData>({
    claims: undefined,
    accessMode: 'signedOut',
    isLoggedIn: false
});

export const useAuthContext = () => useContext(AuthContext);
