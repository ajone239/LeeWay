import SignOutButton from '@/components/sign-out-button';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useCommonStyles } from '@/hooks/use-common-styles';
import { Button, Card, makeStyles, Text } from '@rneui/themed';
import { nativeApplicationVersion, nativeBuildVersion } from 'expo-application';
import { Linking, StyleSheet, View } from 'react-native';

const ISSUE_URL = 'https://github.com/ajone239/LeeWay/issues/new?template=Blank+issue';

// Both are null on web.
const appVersion = nativeApplicationVersion
    ? `${nativeApplicationVersion}.${nativeBuildVersion}`
    : null;

const openIssueSubmit = () => Linking.openURL(ISSUE_URL);

function Row({ label, value }: { label: string; value?: string | null }) {
    const themed = useThemedStyles();
    return (
        <View style={styles.row}>
            <Text style={themed.label}>{label}</Text>
            <Text style={styles.value}>{value ?? '—'}</Text>
        </View>
    );
}

export default function About() {
    const { profile, org } = useAuthContext();
    const common = useCommonStyles();

    const createdAt = profile?.created_at
        ? new Date(profile.created_at).toLocaleDateString()
        : null;

    return (
        <View style={[common.screen, styles.container]}>
            <Card>
                <Card.Title>Profile</Card.Title>
                <Card.Divider width={1} />
                <Row label="Name" value={profile?.name} />
                <Row label="Role" value={profile?.role} />
                <Row label="Profile ID" value={profile?.id} />
                <Row label="Joined" value={createdAt} />
                <Card.Divider width={1} style={{ marginVertical: 8 }} />
                <Row label="Organization" value={org?.name} />
                <Row label="Org ID" value={profile?.org_id} />
            </Card>

            <Card>
                <Card.Title>App Info</Card.Title>
                <Card.Divider width={1} />
                <Row label="Version" value={appVersion} />
                <Button
                    type="outline"
                    title="Report a bug or issue"
                    onPress={openIssueSubmit}
                    containerStyle={styles.issueButton}
                />
            </Card>

            <View style={styles.footer}>
                <SignOutButton />
            </View>
        </View>
    );
}

const useThemedStyles = makeStyles((theme) => ({
    label: {
        color: theme.colors.grey2
    }
}));

const styles = StyleSheet.create({
    container: {
        justifyContent: 'center'
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
        paddingVertical: 6
    },
    value: {
        flexShrink: 1,
        textAlign: 'right',
        fontWeight: '500'
    },
    issueButton: {
        marginTop: 8
    },
    footer: {
        marginHorizontal: 15,
        marginTop: 12
    }
});
