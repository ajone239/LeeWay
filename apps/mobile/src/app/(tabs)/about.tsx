import { useAuthContext } from "@/hooks/use-auth-context";
import { Button } from "@expo/ui";
import { Text, View } from "react-native";

export default function About() {
    const { logOut } = useAuthContext();
    return (
        <View>
            <Text>About holder</Text>
            <Button onPress={() => logOut()}>
                <Text>
                    Log Out!
                </Text>
            </Button>
        </View>
    );
}
