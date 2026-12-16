import { useAuthContext } from '@/hooks/use-auth-context';
import { useCommonStyles } from '@/hooks/use-common-styles';
import { Button, Text } from '@rneui/themed';
import { View, StyleSheet } from 'react-native';

export default function About() {
    const { logOut } = useAuthContext();
    const common = useCommonStyles();
    return (
        <View style={[common.screen, styles.container]}>
            <Text>About holder</Text>
            <Button onPress={() => logOut()}>
                Log Out!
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
