import { useCommonStyles } from '@/hooks/use-common-styles';
import { Text } from '@rneui/themed';
import { StyleSheet, View } from 'react-native';

export default function Closed() {
    const common = useCommonStyles();
    return (
        <View style={[common.screen, styles.container]}>
            <Text>Closed holder</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center'
    }
});
