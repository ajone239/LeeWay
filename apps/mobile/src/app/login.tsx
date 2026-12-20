import { useCommonStyles } from '@/hooks/use-common-styles';
import { supabase } from '@/store/supabase';
import { useUserStore } from '@/store/user-store';
import { Button, Input, Text } from '@rneui/themed';
import { useRef, useState } from 'react';
import { View, StyleSheet, TextInput } from 'react-native';

export default function Login() {
    const common = useCommonStyles();

    const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);

    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const offlineMode = useUserStore((s) => s.offlineMode);
    const setOfflineMode = useUserStore((s) => s.setOfflineMode);

    async function signInWithEmail() {
        setLoading(true);
        setError('');

        setOfflineMode(false);
        const { error } = await supabase.auth.signInWithPassword({ email, password });

        if (error) setError(error.message);
        setLoading(false);
    }

    return (
        <View style={[common.screen, styles.container]}>
            <Text h1 style={styles.title}>
                Leeway
            </Text>
            {offlineMode && (
                <Text style={[common.errorText, styles.error]}>
                    Failed attempting to connect to the server. A login attempt will attempt to
                    reconnect.
                </Text>
            )}
            {!!error && (
                <Text h4 style={[common.errorText, styles.error]}>
                    {error}
                </Text>
            )}
            {loading && <Text>Loading...</Text>}
            <Input
                placeholder="email"
                containerStyle={styles.inputContainer}
                value={email}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                onChangeText={setEmail}
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => passwordRef.current?.focus()}
            />

            {/* SAFETY: this as any cast makes the input type happy */}
            <Input
                ref={passwordRef as any}
                placeholder="password"
                containerStyle={styles.inputContainer}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                rightIcon={{
                    type: 'material-design',
                    name: showPassword ? 'eye-off' : 'eye',
                    iconStyle: common.inputIcon,
                    onPress: () => setShowPassword((s) => !s)
                }}
                returnKeyType="go"
                onSubmitEditing={signInWithEmail}
            />
            <Button
                onPress={signInWithEmail}
                disabled={loading || !email || !password}
                title="Log in!"
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center'
    },
    title: {
        marginBottom: 24
    },
    error: {
        marginBottom: 12
    },
    inputContainer: {
        paddingHorizontal: 12
    }
});
