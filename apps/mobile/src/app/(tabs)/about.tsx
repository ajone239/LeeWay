import SignOutButton from '@/components/sign-out-button';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useCommonStyles } from '@/hooks/use-common-styles';
import { supabase } from '@/store/supabase';
import type { Customer } from '@leeway/common';
import { Button, Card, Divider, makeStyles, Text } from '@rneui/themed';
import { nativeApplicationVersion, nativeBuildVersion } from 'expo-application';
import { useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';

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

function CustomerRow({ customer, last }: { customer: Customer; last: boolean }) {
    const createdAt = new Date(customer.created_at).toLocaleDateString();

    return (
        <View>
            <Row label="Name" value={customer.name} />
            <Row label="Joined" value={createdAt} />
            {!!customer.description?.length && (
                <Text style={styles.desc}>{customer.description}</Text>
            )}
            {!last && <Divider width={1} />}
        </View>
    );
}

export default function About() {
    const { profile, org } = useAuthContext();
    const common = useCommonStyles();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [customers, setCustomers] = useState<Customer[]>([]);

    const createdAt = profile?.created_at
        ? new Date(profile.created_at).toLocaleDateString()
        : null;

    useEffect(() => {
        let stale = false;
        const fetchCust = async () => {
            setLoading(true);
            const { data, error } = await supabase.from('customers').select('*');
            if (stale) {
                setLoading(false);
                return;
            }

            if (error) setError(error.message);
            setCustomers(data ?? []);
            setLoading(false);
        };
        fetchCust();
        return () => {
            stale = true;
        };
    }, []);

    return (
        <ScrollView style={common.screen}>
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
                <SignOutButton />
            </Card>

            <Card>
                <Card.Title>Customers</Card.Title>
                <Card.Divider width={1} />
                {loading ? (
                    <View style={styles.center}>
                        <Text>Loading...</Text>
                    </View>
                ) : !!error ? (
                    <View style={styles.center}>
                        <Text>Error: {error}</Text>
                    </View>
                ) : !customers.length ? (
                    <View style={styles.center}>
                        <Text>No Customers :(</Text>
                    </View>
                ) : (
                    customers.map((customer, i) => (
                        <CustomerRow key={i} customer={customer} last={i == customers.length - 1} />
                    ))
                )}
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
        </ScrollView>
    );
}

const useThemedStyles = makeStyles((theme) => ({
    label: {
        color: theme.colors.grey2
    }
}));

const styles = StyleSheet.create({
    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16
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
    desc: {
        margin: 8,
        fontStyle: 'italic'
    }
});
