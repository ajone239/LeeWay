import { act } from 'react';
import type { Customer, Organization, Profile } from '@leeway/common';
import {
    useJobsStore,
    type IddJobInsert,
    type IddTaskInsert,
    type LocalJob
} from '@/store/job-store';
import { useUserStore } from '@/store/user-store';

/*
 * The stores are real. MMKV swaps itself for an in-memory mock under Jest
 * (react-native-mmkv/src/isTest.ts), and it hydrates synchronously, so state
 * set before render is what a relaunch would read from disk.
 */

/** Call in `beforeEach`: empty both stores and their persisted copies. */
export function resetStores() {
    useUserStore.getState().reset();
    useJobsStore.getState().reset();
    useUserStore.persist.clearStorage();
    useJobsStore.persist.clearStorage();
}

type SeedUser = {
    profile?: Profile;
    org?: Organization;
    customers?: Customer[];
    offlineMode?: boolean;
};

/** Stand-in for user state persisted by a previous launch. Call before rendering. */
export function seedUser(seed: SeedUser) {
    useUserStore.setState(seed);
}

/** Flip offline mode the way the about-screen toggle does, while rendered. */
export async function setOfflineMode(isOffline: boolean) {
    await act(async () => {
        useUserStore.getState().setOfflineMode(isOffline);
    });
}

export const userState = () => useUserStore.getState();
export const jobsState = () => useJobsStore.getState();

// --- fixtures ---

export function makeProfile(overrides: Partial<Profile> = {}): Profile {
    return {
        id: 'user-1',
        org_id: 'org-1',
        name: 'Test User',
        role: 'owner',
        created_at: '2026-01-01T00:00:00Z',
        ...overrides
    };
}

export function makeOrg(overrides: Partial<Organization> = {}): Organization {
    return {
        id: 'org-1',
        name: 'Test Org',
        created_at: '2026-01-01T00:00:00Z',
        ...overrides
    };
}

/** Shape returned by AuthProvider's profiles query (profile + org with customers and jobs). */
export function makeProfileRow(
    opts: { profile?: Profile; org?: Organization; customers?: Customer[]; jobs?: unknown[] } = {}
) {
    const profile = opts.profile ?? makeProfile();
    const org = opts.org ?? makeOrg({ id: profile.org_id });
    return {
        ...profile,
        org: { ...org, customers: opts.customers ?? [], jobs: opts.jobs ?? [] }
    };
}

export function makeJobInsert(overrides: Partial<IddJobInsert> = {}): IddJobInsert {
    return {
        id: 'job-1',
        org_id: 'org-1',
        created_by: 'user-1',
        customer_id: 'customer-1',
        client_address: '1 Main St',
        description: 'Fix the sink',
        state: 'new',
        ...overrides
    };
}

export function makeTaskInsert(overrides: Partial<IddTaskInsert> = {}): IddTaskInsert {
    return {
        id: 'task-1',
        job_id: 'job-1',
        created_by: 'user-1',
        description: 'Replace the trap',
        created_at: '2026-02-01T00:00:00Z',
        ...overrides
    };
}

/** A job as pulled from the server (synced, no unsynced tasks). */
export function makeLocalJob(overrides: Partial<LocalJob> = {}): LocalJob {
    return {
        id: 'job-1',
        org_id: 'org-1',
        created_by: 'user-1',
        customer_id: 'customer-1',
        client_address: '1 Main St',
        description: 'Fix the sink',
        state: 'open',
        job_number: 1,
        revision: 0,
        created_at: '2026-01-01T00:00:00Z',
        closed_at: null,
        closed_by: null,
        creator: { name: 'Test User' },
        tasks: [],
        ...overrides
    };
}
