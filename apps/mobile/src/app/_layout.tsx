import { useAuthContext } from '@/hooks/use-auth-context';
import AuthProvider from '@/providers/auth-provider';
import { makeNavTheme, makeTheme } from '@/constants/theme';
import { Text, ThemeProvider, useTheme } from '@rneui/themed';
import { Stack, ThemeProvider as NavThemeProvider } from 'expo-router';
import { useMemo } from 'react';
import { useColorScheme } from 'react-native';

export function RootNavigator() {
    const { theme } = useTheme();
    const { isLoggedIn, accessMode } = useAuthContext();

    return (
        <>
            <Stack>
                <Stack.Protected guard={isLoggedIn}>
                    <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                </Stack.Protected>
                <Stack.Protected guard={!isLoggedIn}>
                    <Stack.Screen name="login" options={{ headerShown: false }} />
                </Stack.Protected>
                <Stack.Screen name="+not-found" />
            </Stack>
            {__DEV__ && (
                <Text
                    style={{
                        textAlign: 'center',
                        backgroundColor: theme.colors.background
                    }}
                >
                    {' '}
                    {accessMode}{' '}
                </Text>
            )}
        </>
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
                    <RootNavigator />
                </AuthProvider>
            </NavThemeProvider>
        </ThemeProvider>
    );
}
