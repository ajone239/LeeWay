import { useCommonStyles } from '@/hooks/use-common-styles';
import { useCounterStore } from '@/store/counter';
import { whoDaBest } from '@leeway/common';
import { Button, Text } from '@rneui/themed';
import { View, StyleSheet } from 'react-native';

export default function Open() {
    const common = useCommonStyles();

    const count = useCounterStore((s) => s.count);
    const increment = useCounterStore((s) => s.increment);
    const decrement = useCounterStore((s) => s.decrement);
    const reset = useCounterStore((s) => s.reset);

    return (
        <View style={[common.screen, styles.container]}>
            <View style={styles.container}>
                <Text>{count}</Text>
                <View style={styles.buttonContainer}>
                    <Button onPress={() => increment()}>+</Button>
                    <Button onPress={() => decrement()}>-</Button>
                </View>
            </View>
            <Text>who da best -&gt; {whoDaBest()}</Text>
            <Button onPress={() => reset()}>Press Me!</Button>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: 'center',
        justifyContent: 'center'
    },
    buttonContainer: {
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center'
    }
});
