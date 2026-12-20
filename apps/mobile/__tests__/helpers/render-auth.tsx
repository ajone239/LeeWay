import { act } from 'react';
import { Alert } from 'react-native';
import { create, type ReactTestRenderer } from 'react-test-renderer';
import { useAuthContext, type AccessMode, type AuthData } from '@/hooks/use-auth-context';
import AuthProvider from '@/providers/auth-provider';

// Tells React that `act` is in use; RNTL would normally set this.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mounted = new Set<ReactTestRenderer>();

/** Unmount everything `renderAuth` mounted. Call in `afterEach`, before resetting stores. */
export async function cleanupAuth() {
    await act(async () => {
        mounted.forEach((r) => r.unmount());
    });
    mounted.clear();
}

/**
 * Render AuthProvider with a probe that records every context value it renders.
 * Mock `@/store/supabase` and seed the stores before calling this.
 */
export async function renderAuth() {
    const history: AuthData[] = [];

    function Probe() {
        history.push(useAuthContext());
        return null;
    }

    let renderer: ReactTestRenderer | undefined;
    await act(async () => {
        renderer = create(
            <AuthProvider>
                <Probe />
            </AuthProvider>
        );
    });
    if (renderer) mounted.add(renderer);

    return {
        /** Every context value the probe rendered, in order. */
        history,
        /** The latest context value. */
        get current(): AuthData {
            const last = history[history.length - 1];
            if (!last) throw new Error('Probe never rendered');
            return last;
        },
        /** accessMode over time, with consecutive repeats collapsed. */
        accessModes(): AccessMode[] {
            return history
                .map((h) => h.accessMode)
                .filter((mode, i, all) => i === 0 || mode !== all[i - 1]);
        },
        unmount: () =>
            act(() => {
                if (!renderer) return;
                mounted.delete(renderer);
                renderer.unmount();
            })
    };
}

/** Retry `assertion` until it passes, flushing React work between tries. */
export async function waitFor(assertion: () => void, timeoutMs = 1000) {
    const start = Date.now();
    for (;;) {
        try {
            assertion();
            return;
        } catch (e) {
            if (Date.now() - start > timeoutMs) throw e;
            await act(async () => {
                await new Promise((resolve) => setTimeout(resolve, 10));
            });
        }
    }
}

/** Silence and record Alert.alert. Restore with `jest.restoreAllMocks()`. */
export function spyOnAlert() {
    return jest.spyOn(Alert, 'alert').mockImplementation(() => {});
}
