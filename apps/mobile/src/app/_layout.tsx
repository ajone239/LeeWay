import { useAuthContext } from '@/hooks/use-auth-context';
import AuthProvider from '@/providers/auth-provider';
import { makeNavTheme, makeTheme } from '@/constants/theme';
import { ThemeProvider } from '@rneui/themed';
import { Stack, ThemeProvider as NavThemeProvider } from 'expo-router';
import { useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { SplashScreenController } from '@/components/splash-screen-controller';

export function RootNavigator() {
    const { isLoggedIn } = useAuthContext();

    return (
        <Stack>
            <Stack.Protected guard={isLoggedIn}>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="job/[id]" />
            </Stack.Protected>
            <Stack.Protected guard={!isLoggedIn}>
                <Stack.Screen name="login" options={{ headerShown: false }} />
            </Stack.Protected>
            <Stack.Screen name="+not-found" />
        </Stack>
    );
}

export default function RootLayout() {
    const scheme = useColorScheme();
    const mode = scheme === 'dark' ? 'dark' : 'light';
    const theme = useMemo(() => makeTheme(mode), [mode]);
    const navTheme = useMemo(() => makeNavTheme(mode), [mode]);

    return (
        <ThemeProvider theme={theme}>
            <NavThemeProvider value={navTheme}>
                <AuthProvider>
                    <SplashScreenController />
                    <RootNavigator />
                </AuthProvider>
            </NavThemeProvider>
        </ThemeProvider>
    );
}
