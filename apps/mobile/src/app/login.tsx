import { useAuthContext } from '@/hooks/use-auth-context';
import { useCommonStyles } from '@/hooks/use-common-styles';
import { Button } from '@rneui/themed';
import { View, StyleSheet } from 'react-native';

export default function Login() {
    const { logIn } = useAuthContext();
    const common = useCommonStyles();
    return (
        <View style={[common.screen, styles.container]}>
            <Button onPress={() => logIn()}>
                Log in!
            </Button>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center'
    }
});
