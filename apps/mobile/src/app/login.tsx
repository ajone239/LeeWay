import { useAuthContext } from '@/hooks/use-auth-context';
import { Button } from '@expo/ui';
import { Text, View } from 'react-native';

export default function Login() {
    const { logIn } = useAuthContext();
    return (
        <View>
            <Button onPress={() => logIn()}>
                <Text>
                    Log in!
                </Text>
            </Button>
        </View>
    )
}
