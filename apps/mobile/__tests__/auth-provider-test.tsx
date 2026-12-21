import {
    claimsError,
    claimsNetworkFail,
    claimsNone,
    claimsOk,
    emitAuthEvent,
    profileOk,
    resetSupabaseMock,
    supabaseMock
} from './helpers/supabase-mock';
import {
    makeProfile,
    makeProfileRow,
    resetStores,
    seedUser,
    setOfflineMode,
    userState
} from './helpers/stores';
import { cleanupAuth, renderAuth, waitFor } from './helpers/render-auth';
import { alert } from '@/lib/alert';
import { AuthError } from '@supabase/supabase-js';

jest.mock('@/store/supabase', () => require('./helpers/supabase-mock').supabaseModule);
jest.mock('@/lib/alert', () => ({ alert: jest.fn() }));

const { getClaims, startAutoRefresh, stopAutoRefresh } = supabaseMock.auth;
const claims = { sub: 'user-1' };

const alertMock = jest.mocked(alert);

beforeEach(() => {
    resetSupabaseMock();
    resetStores();
    alertMock.mockClear();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(async () => {
    await cleanupAuth();
    jest.restoreAllMocks();
});

test('happy path: no claims, then logging in reports online', async () => {
    claimsNone();
    const auth = await renderAuth();

    await waitFor(() => expect(getClaims).toHaveBeenCalled());
    expect(auth.current.accessMode).toBe('signedOut');
    expect(auth.current.isLoggedIn).toBe(false);

    claimsOk(claims);
    profileOk(makeProfileRow());
    await emitAuthEvent('SIGNED_IN');

    await waitFor(() => expect(auth.current.accessMode).toBe('online'));
    expect(auth.current.isLoggedIn).toBe(true);
});

test('happy path with claims: comes up online', async () => {
    claimsOk(claims);
    profileOk(makeProfileRow());

    const auth = await renderAuth();

    await waitFor(() => expect(auth.current.accessMode).toBe('online'));
    expect(auth.current.isLoggedIn).toBe(true);
});

test('no server, cached profile: goes offline and alerts', async () => {
    seedUser({ profile: makeProfile() });
    claimsNetworkFail();

    const auth = await renderAuth();

    await waitFor(() => expect(alertMock).toHaveBeenCalled());
    expect(alertMock).toHaveBeenCalledWith(
        'Offline',
        "Couldn't reach the server. Switching to offline mode."
    );
    expect(userState().offlineMode).toBe(true);
    expect(auth.current.accessMode).toBe('offline');
    expect(auth.current.isLoggedIn).toBe(true);
});

test('init with offline mode: skips the claims check', async () => {
    seedUser({ profile: makeProfile(), offlineMode: true });

    const auth = await renderAuth();

    expect(getClaims).not.toHaveBeenCalled();
    expect(auth.current.accessMode).toBe('offline');
});

test('toggling offline mode off triggers a refetch', async () => {
    seedUser({ profile: makeProfile(), offlineMode: true });
    const auth = await renderAuth();
    expect(getClaims).not.toHaveBeenCalled();

    claimsOk(claims);
    profileOk(makeProfileRow());
    await setOfflineMode(false);

    await waitFor(() => expect(getClaims).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(auth.current.accessMode).toBe('online'));
});

test('toggling offline mode on goes offline without logging out', async () => {
    claimsOk(claims);
    profileOk(makeProfileRow());
    const auth = await renderAuth();
    await waitFor(() => expect(auth.current.accessMode).toBe('online'));
    await waitFor(() => expect(userState().profile).toBeDefined());

    await setOfflineMode(true);

    expect(auth.current.accessMode).toBe('offline');
    expect(auth.current.isLoggedIn).toBe(true);
    expect(userState().profile).toBeDefined();
});

test('no server, no profile: goes to login and tells the user it is offline', async () => {
    claimsNetworkFail();

    const auth = await renderAuth();

    await waitFor(() => expect(alertMock).toHaveBeenCalled());
    expect(alertMock).toHaveBeenCalledWith(
        'Offline',
        "Couldn't reach the server. Switching to offline mode."
    );
    expect(userState().offlineMode).toBe(true);
    expect(auth.current.accessMode).toBe('signedOut');
    expect(auth.current.isLoggedIn).toBe(false);
});

test('stops autorefresh when going offline and starts it when coming back', async () => {
    seedUser({ profile: makeProfile() });
    claimsNetworkFail();
    const auth = await renderAuth();

    await waitFor(() => expect(userState().offlineMode).toBe(true));
    expect(stopAutoRefresh).toHaveBeenCalled();

    startAutoRefresh.mockClear();
    claimsOk(claims);
    profileOk(makeProfileRow());
    await setOfflineMode(false);

    expect(startAutoRefresh).toHaveBeenCalled();
    await waitFor(() => expect(auth.current.accessMode).toBe('online'));
});

test('non-network claims error leaves offline mode off', async () => {
    claimsError(new AuthError('Invalid JWT', 401));

    await renderAuth();

    await waitFor(() => expect(getClaims).toHaveBeenCalled());
    expect(userState().offlineMode).toBe(false);
    expect(alert).not.toHaveBeenCalled();
});
