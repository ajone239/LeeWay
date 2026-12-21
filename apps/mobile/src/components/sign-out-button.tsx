import { alert } from '@/lib/alert';
import { supabase } from '@/store/supabase';
import { Button } from '@rneui/themed';

// scope 'local' clears this device's session before contacting the server,
// so it succeeds offline. The refresh token may stay valid server-side.
async function forceSignOut() {
    const { error } = await supabase.auth.signOut({ scope: 'local' });

    if (error) {
        console.error('Error force signing out:', error);
    }
}

function confirmForceSignOut() {
    alert('Sign out failed', "Couldn't reach the server. Sign out on this device anyway?", [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Force sign out', style: 'destructive', onPress: forceSignOut }
    ]);
}

async function signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
        console.error('Error signing out:', error);
        confirmForceSignOut();
    }
}

function confirmSignOut() {
    alert('Sign out', 'Are you sure you want to sign out?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign out', style: 'destructive', onPress: signOut }
    ]);
}

export default function SignOutButton() {
    return <Button title="Sign out" onPress={confirmSignOut} />;
}
