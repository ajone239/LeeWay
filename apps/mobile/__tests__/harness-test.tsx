/*
 * Smoke test for the test harness only. It checks that AuthProvider renders
 * under the mocks; it does not assert any auth/offline behaviour.
 */
import { activeSubscriptionCount, resetSupabaseMock } from './helpers/supabase-mock';
import { resetStores } from './helpers/stores';
import { cleanupAuth, renderAuth } from './helpers/render-auth';

jest.mock('@/store/supabase', () => require('./helpers/supabase-mock').supabaseModule);

beforeEach(() => {
    resetSupabaseMock();
    resetStores();
});

afterEach(async () => {
    await cleanupAuth();
    jest.restoreAllMocks();
});

test('AuthProvider renders under the mocked supabase client', async () => {
    const auth = await renderAuth();

    expect(auth.history.length).toBeGreaterThan(0);
    expect(activeSubscriptionCount()).toBe(1);

    await auth.unmount();
    expect(activeSubscriptionCount()).toBe(0);
});
