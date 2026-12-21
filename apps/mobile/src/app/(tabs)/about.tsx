import { NewCustomerModal } from '@/components/new-customer-modal';
import SignOutButton from '@/components/sign-out-button';
import { useAuthContext } from '@/hooks/use-auth-context';
import { useCommonStyles } from '@/hooks/use-common-styles';
import { alert } from '@/lib/alert';
import { useJobsStore } from '@/store/job-store';
import { insertCustomer, pullCustomers, pullLocalJobs } from '@/store/supabase';
import { selectRole, useUserStore } from '@/store/user-store';
import type { Customer } from '@leeway/common';
import { Button, Card, Divider, makeStyles, Switch, Text } from '@rneui/themed';
import { nativeApplicationVersion, nativeBuildVersion } from 'expo-application';
import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';

const ISSUE_URL = 'https://github.com/ajone239/LeeWay/issues/new?template=Blank+issue';

// Both are null on web.
const appVersion = nativeApplicationVersion
    ? `${nativeApplicationVersion}.${nativeBuildVersion}`
    : null;

const openIssueSubmit = () => Linking.openURL(ISSUE_URL);

function resetAll() {
    useUserStore.getState().reset();
    useJobsStore.getState().reset();
}

function confirmReset() {
    alert('Reset', 'Are you sure you want to reset all data??', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: resetAll }
    ]);
}

/** Insert a customer for the user's org, then repull customers. On failure, offer a retry. */
async function addCustomer(name: string, description: string | null) {
    const org = useUserStore.getState().org;
    if (!org) return;

    const { error } = await insertCustomer(org.id, name, description);

    if (error) {
        console.error(`Failed to add customer [${name}] due to:`, error);
        alert('Add customer failed', error.message, [
            { text: 'Discard', style: 'cancel' },
            { text: 'Retry', onPress: () => addCustomer(name, description) }
        ]);
        return;
    }

    const { data, error: pullError } = await pullCustomers();
    if (pullError) console.error(`Failed to pull customers due to:`, pullError);
    if (data) useUserStore.getState().addCustomers(data);
}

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
    const profile = useUserStore((s) => s.profile);
    const role = useUserStore(selectRole);
    const org = useUserStore((s) => s.org);
    const customers = useUserStore((s) => s.customers);
    const offlineMode = useUserStore((s) => s.offlineMode);
    const setOfflineMode = useUserStore((s) => s.setOfflineMode);
    const outboxCount = useJobsStore((s) => s.outbox.length);
    const failedCount = useJobsStore((s) => s.failedOutbox.length);
    const flushing = useJobsStore((s) => s.flushing);
    const flushFailed = useJobsStore((s) => s.flushFailed);
    const { accessMode } = useAuthContext();
    const [newCustomerOpen, setNewCustomerOpen] = useState(false);
    const themed = useThemedStyles();
    const common = useCommonStyles();

    const createdAt = profile?.created_at
        ? new Date(profile.created_at).toLocaleDateString()
        : null;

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
                {!customers?.length ? (
                    <View style={styles.center}>
                        <Text>No Customers :(</Text>
                    </View>
                ) : (
                    customers.map((customer, i) => (
                        <CustomerRow
                            key={customer.id}
                            customer={customer}
                            last={i == customers?.length - 1}
                        />
                    ))
                )}
                <Button
                    title="Add customer"
                    disabled={role != 'owner' || accessMode != 'online'}
                    onPress={() => setNewCustomerOpen(true)}
                />
                <NewCustomerModal
                    isVisible={newCustomerOpen}
                    onAccept={addCustomer}
                    onDismiss={() => setNewCustomerOpen(false)}
                />
            </Card>

            <Card>
                <Card.Title>Session Info</Card.Title>
                <Card.Divider width={1} />
                <View style={styles.row}>
                    <Text style={themed.label}>Offline mode</Text>
                    {/*
                     * NOTE: this has alot of effects in auth-provider:
                     * - causing reconnect
                     * - causing queue flushing
                     */}
                    <Switch value={offlineMode} onValueChange={setOfflineMode} />
                </View>
                <Row label="Outbox" value={String(outboxCount)} />
                <Row label="Failed outbox" value={String(failedCount)} />
                <Button
                    type="outline"
                    title="Retry failed"
                    disabled={accessMode != 'online'}
                    loading={flushing}
                    onPress={flushFailed}
                    containerStyle={styles.issueButton}
                />
            </Card>

            <Card>
                <Card.Title>App Info</Card.Title>
                <Card.Divider width={1} />
                <Row label="Version" value={appVersion} />
                <Row label="Created by" value={'Austin Jones'} />
                <Button
                    type="outline"
                    title="Report a bug or issue"
                    onPress={openIssueSubmit}
                    containerStyle={styles.issueButton}
                />
            </Card>

            {__DEV__ && (
                <Card>
                    <Card.Title>Dev Functions</Card.Title>
                    <Card.Divider width={1} />
                    <Button
                        type="outline"
                        title="Clear All Data"
                        onPress={confirmReset}
                        containerStyle={styles.issueButton}
                    />
                    <Button
                        type="outline"
                        title="Clear and repull Jobs"
                        onPress={async () => {
                            useJobsStore.getState().reset();
                            const { data, error } = await pullLocalJobs();
                            if (error) console.error(`Failed to pull jobs due to:`, error);
                            if (data) useJobsStore.getState().addJobs(data);
                        }}
                        containerStyle={styles.issueButton}
                    />
                    <Button
                        type="outline"
                        title="Owner only test"
                        disabled={role != 'owner'}
                        onPress={() => alert('Owner', `Owner check passed (role: ${role})`)}
                        containerStyle={styles.issueButton}
                    />
                </Card>
            )}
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
