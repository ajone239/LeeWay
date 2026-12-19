import { Stack } from 'expo-router';

export default function ClosedLayout() {
    return (
        <Stack>
            <Stack.Screen name="closed" options={{ title: 'Archive' }} />
            <Stack.Screen name="[id]" />
        </Stack>
    );
}
