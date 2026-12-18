import { supabase } from '@/store/supabase';
import { Button } from '@rneui/themed';

async function onSignOutButtonPress() {
    // TODO(ajone239): confirm lol
    // TODO(ajone239): invalidate alot of date
    const { error } = await supabase.auth.signOut();

    if (error) {
        console.error('Error signing out:', error);
    }
}

export default function SignOutButton() {
    return <Button title="Sign out" onPress={onSignOutButtonPress} />;
}
