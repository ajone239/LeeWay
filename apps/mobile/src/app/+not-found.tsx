import { useCommonStyles } from '@/hooks/use-common-styles';
import { Text, useTheme } from '@rneui/themed';
import { Link, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';

export default function NotFoundScreen() {
    const common = useCommonStyles();
    const { theme } = useTheme();
    return (
        <>
            <Stack.Screen options={{ title: 'Oops!' }} />
            <View style={[common.screen, styles.container]}>
                <Text>This screen doesnt exist.</Text>
                <Link href="/" style={[styles.link, { color: theme.colors.primary }]}>
                    Go to home screen!
                </Link>
            </View>
        </>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20
    },
    link: {
        marginTop: 15,
        paddingVertical: 15
    }
});
