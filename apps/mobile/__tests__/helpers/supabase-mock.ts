import { act } from 'react';
import {
    AuthRetryableFetchError,
    type AuthChangeEvent,
    type AuthError
} from '@supabase/supabase-js';

/*
 * Stand-in for `@/store/supabase`. Wire it up at the top of a test file with:
 *
 *   jest.mock('@/store/supabase', () => require('./helpers/supabase-mock').supabaseModule);
 *
 * then drive it with the helpers below and call `resetSupabaseMock()` in `beforeEach`.
 */

type AuthCallback = (event: AuthChangeEvent, session: null) => void | Promise<void>;
type Subscription = { callback: AuthCallback; active: boolean };

let subscriptions: Subscription[] = [];

const profileQuery = {
    select: jest.fn(),
    eq: jest.fn(),
    single: jest.fn()
};

type UpsertTable = 'jobs' | 'tasks';

/** `from('jobs' | 'tasks').upsert(...)`; every other table gets the profiles chain. */
const tableQueries: Record<UpsertTable, { upsert: jest.Mock }> = {
    jobs: { upsert: jest.fn() },
    tasks: { upsert: jest.fn() }
};

export const upsertMock: Record<UpsertTable, jest.Mock> = {
    jobs: tableQueries.jobs.upsert,
    tasks: tableQueries.tasks.upsert
};

export const supabaseMock = {
    auth: {
        getClaims: jest.fn(),
        onAuthStateChange: jest.fn(),
        signOut: jest.fn(),
        startAutoRefresh: jest.fn(),
        stopAutoRefresh: jest.fn()
    },
    from: jest.fn()
};

export const pullAllDataMock = jest.fn();
export const pullLocalJobsMock = jest.fn();

export const supabaseModule = {
    supabase: supabaseMock,
    pullAllData: pullAllDataMock,
    pullLocalJobs: pullLocalJobsMock,
    pullCustomers: jest.fn(),
    insertCustomer: jest.fn()
};

export function resetSupabaseMock() {
    subscriptions = [];

    for (const fn of [...Object.values(supabaseMock.auth), ...Object.values(profileQuery)]) {
        fn.mockReset();
    }
    supabaseMock.from.mockReset();
    pullAllDataMock.mockReset();
    pullLocalJobsMock.mockReset();
    upsertMock.jobs.mockReset();
    upsertMock.tasks.mockReset();

    // Route through the profiles chain so profileOk/profileFail keep driving it.
    pullAllDataMock.mockImplementation((id: string) =>
        supabaseMock.from('profiles').select('*').eq('id', id).single()
    );
    pullLocalJobsMock.mockResolvedValue({ data: [], error: null });

    supabaseMock.from.mockImplementation((table: string) =>
        table === 'jobs' || table === 'tasks' ? tableQueries[table] : profileQuery
    );
    upsertOk('jobs');
    upsertOk('tasks');
    profileQuery.select.mockImplementation(() => profileQuery);
    profileQuery.eq.mockImplementation(() => profileQuery);

    supabaseMock.auth.onAuthStateChange.mockImplementation((callback: AuthCallback) => {
        const sub: Subscription = { callback, active: true };
        subscriptions.push(sub);
        return {
            data: {
                subscription: {
                    unsubscribe: () => {
                        sub.active = false;
                    }
                }
            }
        };
    });

    // No stored session: the `{ data: null, error: null }` branch of getClaims.
    claimsNone();
    profileFail('no profile response configured');
}

// --- getClaims ---

export function claimsOk(claims: Record<string, unknown>) {
    supabaseMock.auth.getClaims.mockResolvedValue({
        data: { claims, header: {}, signature: new Uint8Array() },
        error: null
    });
}

export function claimsNone() {
    supabaseMock.auth.getClaims.mockResolvedValue({ data: null, error: null });
}

export function claimsNetworkFail() {
    supabaseMock.auth.getClaims.mockResolvedValue({
        data: null,
        error: new AuthRetryableFetchError('Network request failed', 0)
    });
}

export function claimsError(error: AuthError) {
    supabaseMock.auth.getClaims.mockResolvedValue({ data: null, error });
}

// --- profiles query: from('profiles').select(...).eq('id', sub).single() ---

export function profileOk(row: unknown) {
    profileQuery.single.mockResolvedValue({ data: row, error: null });
}

export function profileFail(message = 'profile fetch failed') {
    profileQuery.single.mockResolvedValue({ data: null, error: { message } });
}

// --- deferred results ---

export type Deferred<T> = {
    promise: Promise<T>;
    resolve: (value: T) => void;
    reject: (reason: unknown) => void;
};

/** A promise the test settles by hand, to hold a request open mid-flush. */
export function deferred<T>(): Deferred<T> {
    let resolve!: (value: T) => void;
    let reject!: (reason: unknown) => void;
    const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
    });
    return { promise, resolve, reject };
}

type QueryResult = { data: unknown; error: { message: string } | null };

// --- upserts: from('jobs' | 'tasks').upsert(rows, options) ---

export function upsertOk(table: UpsertTable) {
    upsertMock[table].mockResolvedValue({ data: null, error: null });
}

export function upsertFail(table: UpsertTable, message = `${table} upsert failed`) {
    upsertMock[table].mockResolvedValue({ data: null, error: { message } });
}

/** The next upsert on `table` waits until the returned deferred is settled. */
export function holdUpsert(table: UpsertTable): Deferred<QueryResult> {
    const d = deferred<QueryResult>();
    upsertMock[table].mockImplementationOnce(() => d.promise);
    return d;
}

// --- pullLocalJobs ---

export function pullJobsOk(rows: unknown[]) {
    pullLocalJobsMock.mockResolvedValue({ data: rows, error: null });
}

export function pullJobsFail(message = 'pull failed') {
    pullLocalJobsMock.mockResolvedValue({ data: null, error: { message } });
}

// --- onAuthStateChange ---

/** Deliver an auth event to every live `onAuthStateChange` subscriber. */
export async function emitAuthEvent(event: AuthChangeEvent) {
    await act(async () => {
        await Promise.all(
            subscriptions.filter((s) => s.active).map((s) => s.callback(event, null))
        );
    });
}

export function activeSubscriptionCount() {
    return subscriptions.filter((s) => s.active).length;
}
