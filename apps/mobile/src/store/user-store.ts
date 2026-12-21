import { Profile, Organization, Customer, ProfileRole } from '@leeway/common';
import { create, StateCreator } from 'zustand';
import { Middleware, sharedStorage } from './persist';
import { persist } from 'zustand/middleware';

type UserState = {
    profile?: Profile;
    org?: Organization;
    customers: Customer[];
    offlineMode: boolean;
    setInfo: (profile: Profile, org: Organization, customers: Customer[]) => void;
    addCustomers: (customers: Customer[]) => void;
    setOfflineMode: (isOffline: boolean) => void;
    reset: () => void;
};

const userCreator: StateCreator<UserState, Middleware> = (set) => ({
    profile: undefined,
    org: undefined,
    customers: [],
    offlineMode: false,
    setInfo: (profile, org, customers) =>
        set(() => ({
            profile: profile,
            org: org,
            customers: customers
        })),
    addCustomers: (customers) =>
        set((s) => {
            const byId = new Map(s.customers.map((c) => [c.id, c]));
            customers.forEach((c) => byId.set(c.id, c));
            return { customers: [...byId.values()] };
        }),
    setOfflineMode: (isOffline) =>
        set(() => ({
            offlineMode: isOffline
        })),
    reset: () =>
        set(() => ({
            profile: undefined,
            org: undefined,
            customers: [],
            offlineMode: false
        }))
});

const partialize = (s: UserState) => ({
    profile: s.profile,
    org: s.org,
    customers: s.customers,
    offlineMode: s.offlineMode
});

export const useUserStore = create<UserState>()(
    persist(userCreator, {
        name: 'user-store',
        storage: sharedStorage,
        partialize,
        version: 1
    })
);

/** The signed-in user's role; undefined until the profile is loaded. */
export const selectRole = (s: UserState): ProfileRole | undefined => s.profile?.role;
