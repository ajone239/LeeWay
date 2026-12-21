import { formatDate } from '@/components/job-list';
import { useCommonStyles } from '@/hooks/use-common-styles';
import { LocalJob } from '@/store/job-store';
import { Customer } from '@leeway/common';
import { Badge, ListItem, Text } from '@rneui/themed';
import { Stack } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

type JobDetailProps = {
    job?: LocalJob;
    customer?: Customer;
    error?: string;
    /** Route-specific actions, rendered under the header. */
    actions?: ReactNode;
    /** The job has edits in the failed outbox. */
    failed?: boolean;
};

function Field({ label, value }: { label: string; value: string | null | undefined }) {
    if (!value) return null;
    return (
        <View style={styles.field}>
            <Text style={styles.label}>{label}</Text>
            <Text>{value}</Text>
        </View>
    );
}

export function JobDetail({ job, customer, error, actions, failed }: JobDetailProps) {
    const common = useCommonStyles();
    const title = !!job?.job_number ? `Job #${job.job_number}` : 'NEW Job';

    if (error || !job) {
        return (
            <View style={[common.screen, styles.center]}>
                <Stack.Screen options={{ title }} />
                {error ? <Text style={common.errorText}>{error}</Text> : <ActivityIndicator />}
            </View>
        );
    }

    return (
        <ScrollView
            style={common.screen}
            contentContainerStyle={styles.content}
            contentInsetAdjustmentBehavior="automatic"
        >
            <Stack.Screen options={{ title }} />
            <View style={styles.header}>
                <Text h4>{job.client_address}</Text>
                {failed ? <Badge value="failed" status="error" /> : <Badge value={job.state} />}
            </View>

            {actions}

            <Field label="Description" value={job.description} />
            <Field label="Customer" value={customer?.name} />
            <Field label="Created by" value={job.creator?.name} />
            <Field label="Created" value={formatDate(job.created_at)} />
            <Field label="Closed" value={formatDate(job.closed_at)} />

            <Text h4 style={styles.section}>
                Tasks
            </Text>
            {job.tasks.length === 0 ? (
                <Text>No tasks</Text>
            ) : (
                job.tasks.map((task) => (
                    <ListItem key={task.id} bottomDivider>
                        <ListItem.Content>
                            <ListItem.Title>
                                {task.description}
                                {task.unsynced && ' *'}
                            </ListItem.Title>
                            <ListItem.Subtitle>
                                {task.creator?.name} · {formatDate(task.created_at)}
                            </ListItem.Subtitle>
                        </ListItem.Content>
                    </ListItem>
                ))
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16
    },
    content: {
        padding: 16,
        gap: 12
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between'
    },
    field: {
        gap: 2
    },
    label: {
        fontSize: 12,
        opacity: 0.6
    },
    section: {
        marginTop: 12
    }
});
