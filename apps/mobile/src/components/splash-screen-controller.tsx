import { useAuthContext } from '@/hooks/use-auth-context';
import { useUserStore } from '@/store/user-store';
import { SplashScreen } from 'expo-router';
import { useEffect } from 'react';

SplashScreen.preventAutoHideAsync();

export function SplashScreenController() {
    const { isLoading } = useAuthContext();
    const offlineMode = useUserStore((s) => s.offlineMode);

    useEffect(() => {
        if (!isLoading || offlineMode) {
            SplashScreen.hideAsync();
        }
    }, [isLoading, offlineMode]);

    return null;
}
