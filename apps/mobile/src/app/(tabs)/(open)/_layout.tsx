import { Stack } from 'expo-router';

export default function OpenLayout() {
    return (
        <Stack>
            <Stack.Screen name="index" options={{ title: 'Open' }} />
            <Stack.Screen name="[id]" />
        </Stack>
    );
}
