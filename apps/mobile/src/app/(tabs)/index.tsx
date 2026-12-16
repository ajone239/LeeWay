import { useCommonStyles } from '@/hooks/use-common-styles';
import { whoDaBest } from '@leeway/common';
import { Button, Text } from '@rneui/themed';
import { View, StyleSheet } from 'react-native';

export default function Open() {
    const common = useCommonStyles();
    return (
        <View style={[common.screen, styles.container]}>
            <Text>who da best -&gt; {whoDaBest()}</Text>
            <Button onPress={() => alert('wtf')}>
                Press Me!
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
