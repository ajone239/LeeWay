import { supabase } from '@/store/supabase';
import { Button } from '@rneui/themed';
import { Alert, Platform } from 'react-native';

async function signOut() {
    // TODO(ajone239): invalidate alot of date
    const { error } = await supabase.auth.signOut();

    if (error) {
        console.error('Error signing out:', error);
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
