import { supabase } from '@/store/supabase';
import { Button } from '@rneui/themed';
import { Alert, Platform } from 'react-native';

// scope 'local' clears this device's session before contacting the server,
// so it succeeds offline. The refresh token may stay valid server-side.
async function forceSignOut() {
    const { error } = await supabase.auth.signOut({ scope: 'local' });

    if (error) {
        console.error('Error force signing out:', error);
    }
}

function confirmForceSignOut() {
    Alert.alert('Sign out failed', "Couldn't reach the server. Sign out on this device anyway?", [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Force sign out', style: 'destructive', onPress: forceSignOut }
    ]);
}

async function signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
        console.error('Error signing out:', error);
        if (Platform.OS === 'web') {
            await forceSignOut();
        } else {
            confirmForceSignOut();
        }
    }
}

function confirmSignOut() {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign out', style: 'destructive', onPress: signOut }
    ]);
}

export default function SignOutButton() {
    // Alert.alert is a no-op on web, so sign out directly there.
    return <Button title="Sign out" onPress={Platform.OS === 'web' ? signOut : confirmSignOut} />;
}
