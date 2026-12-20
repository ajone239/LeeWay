import { Profile, Organization, Customer } from '@leeway/common';
import { create, StateCreator } from 'zustand';
import { Middleware, sharedStorage } from './persist';
import { persist } from 'zustand/middleware';

type UserState = {
    profile?: Profile;
    org?: Organization;
    customers: Customer[];
    setInfo: (profile: Profile, org: Organization, customers: Customer[]) => void;
    addCustomers: (customers: Customer[]) => void;
    reset: () => void;
};

const userCreator: StateCreator<UserState, Middleware> = (set) => ({
    profile: undefined,
    org: undefined,
    customers: [],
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
    reset: () =>
        set(() => ({
            profile: undefined,
            org: undefined,
            customers: []
        }))
});

const partialize = (s: UserState) => ({
    profile: s.profile,
    org: s.org,
    customers: s.customers
});

export const useUserStore = create<UserState>()(
    persist(userCreator, {
        name: 'user-store',
        storage: sharedStorage,
        partialize,
        version: 1
    })
);
