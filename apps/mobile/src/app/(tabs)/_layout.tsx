import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

export default function TabsLayout() {
    return (
        <Tabs>
            <Tabs.Screen
                name="closed"
                options={{
                    title: 'Archive',
                    tabBarIcon: ({ focused, color }) => (
                        <Ionicons
                            name={focused ? 'file-tray-full' : 'file-tray-outline'}
                            color={color as string}
                            size={24}
                        />
                    )
                }}
            />
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Open',
                    tabBarIcon: ({ focused, color }) => (
                        <Ionicons
                            name={focused ? 'document-text' : 'document-outline'}
                            color={color as string}
                            size={24}
                        />
                    )
                }}
            />
            <Tabs.Screen
                name="about"
                options={{
                    title: 'About',
                    tabBarIcon: ({ focused, color }) => (
                        <Ionicons
                            name={focused ? 'information-circle' : 'information-circle-outline'}
                            color={color as string}
                            size={24}
                        />
                    )
                }}
            />
        </Tabs>
    );
}
