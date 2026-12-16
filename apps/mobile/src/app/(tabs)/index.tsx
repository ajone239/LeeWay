import { Button } from '@expo/ui';
import { whoDaBest } from '@leeway/common';
import { Text, View, StyleSheet } from 'react-native';

export default function Open() {
    return (
        <View style={styles.container}>
            <Text>who da best -&gt; {whoDaBest()}</Text>
            <Button onPress={() => alert("wtf")}>
                <Text>
                    Press Me!
                </Text>
            </Button>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center'
    }
});
