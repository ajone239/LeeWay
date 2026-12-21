import { useCommonStyles } from '@/hooks/use-common-styles';
import type { Job, JobState } from '@leeway/common';
import { Badge, ListItem, Text } from '@rneui/themed';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';

type JobListProps = {
    jobs: Job[];
    loading?: boolean;
    error?: string;
    onRefresh?: () => void;
    onPressJob: (job: Job) => void;
    /** Ids of jobs with edits in the failed outbox. */
    failedIds?: Set<string>;
};

const stateBadge: Record<JobState, 'primary' | 'warning' | 'success'> = {
    new: 'primary',
    open: 'warning',
    closed: 'success'
};

export function formatDate(iso: string | null): string {
    return iso ? new Date(iso).toLocaleDateString() : '';
}

export function JobStateBadge({ job, failed }: { job: Job; failed?: boolean }) {
    return failed ? (
        <Badge value="failed" status="error" />
    ) : (
        <Badge value={job.state} status={stateBadge[job.state]} />
    );
}

function JobRow({
    job,
    failed,
    onPress
}: {
    job: Job;
    failed: boolean;
    onPress: (job: Job) => void;
}) {
    const date = job.state === 'closed' ? job.closed_at : job.created_at;

    return (
        <ListItem bottomDivider onPress={() => onPress(job)}>
            <ListItem.Content>
                <ListItem.Title>
                    {!!job.job_number ? `#${job.job_number}` : 'NEW'} · {job.client_address}
                </ListItem.Title>
                <ListItem.Subtitle numberOfLines={1}>{job.description}</ListItem.Subtitle>
            </ListItem.Content>
            <View style={styles.meta}>
                <JobStateBadge job={job} failed={failed} />
                <Text style={styles.date}>{formatDate(date)}</Text>
            </View>
            <ListItem.Chevron />
        </ListItem>
    );
}

export function JobList({
    jobs,
    loading = false,
    error,
    onRefresh,
    onPressJob,
    failedIds
}: JobListProps) {
    const common = useCommonStyles();

    if (error) {
        return (
            <View style={[common.screen, styles.center]}>
                <Text style={common.errorText}>{error}</Text>
            </View>
        );
    }

    if (loading && jobs.length === 0) {
        return (
            <View style={[common.screen, styles.center]}>
                <ActivityIndicator />
            </View>
        );
    }

    return (
        <FlatList
            style={common.screen}
            contentInsetAdjustmentBehavior="automatic"
            data={jobs}
            keyExtractor={(job) => job.id}
            renderItem={({ item }) => (
                <JobRow job={item} failed={!!failedIds?.has(item.id)} onPress={onPressJob} />
            )}
            refreshing={loading}
            onRefresh={onRefresh}
            ListEmptyComponent={
                <View style={styles.center}>
                    <Text>No jobs</Text>
                </View>
            }
        />
    );
}

const styles = StyleSheet.create({
    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16
    },
    meta: {
        alignItems: 'flex-end',
        gap: 4
    },
    date: {
        fontSize: 12
    }
});
