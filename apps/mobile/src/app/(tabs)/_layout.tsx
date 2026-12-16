import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

export default function TabsLayout() {
    return (
        <Tabs>
            <Tabs.Screen
                name="closed"
                options={{
                    title: 'Archive',
                    tabBarIcon: ({ focused }) => (
                        <Ionicons
                            name={focused ? 'file-tray-full' : 'file-tray-outline'}
                            size={24} />
                    ),
                }}
            />
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Open',
                    tabBarIcon: ({ focused }) => (
                        <Ionicons
                            name={focused ? 'document-text' : 'document-outline'}
                            size={24} />
                    ),
                }}
            />
            <Tabs.Screen
                name="about"
                options={{
                    title: 'About',
                    tabBarIcon: ({ focused }) => (
                        <Ionicons
                            name={focused ? 'information-circle' : 'information-circle-outline'}
                            size={24} />
                    ),
                }}
            />
        </Tabs>
    );
}
