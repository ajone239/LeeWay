import { useCommonStyles } from '@/hooks/use-common-styles';
import type { Job, JobState } from '@leeway/common';
import { Badge, ListItem, Text } from '@rneui/themed';
import { router } from 'expo-router';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';

type JobListProps = {
    jobs: Job[];
    loading?: boolean;
    error?: string;
    onRefresh?: () => void;
};

const stateBadge: Record<JobState, 'primary' | 'warning' | 'success'> = {
    new: 'primary',
    open: 'warning',
    closed: 'success'
};

export function formatDate(iso: string | null): string {
    return iso ? new Date(iso).toLocaleDateString() : '';
}

function JobRow({ job }: { job: Job }) {
    const date = job.state === 'closed' ? job.closed_at : job.created_at;

    return (
        <ListItem
            bottomDivider
            onPress={() => router.push({ pathname: '/job/[id]', params: { id: job.id } })}
        >
            <ListItem.Content>
                <ListItem.Title>
                    #{job.job_number} · {job.client_address}
                </ListItem.Title>
                <ListItem.Subtitle numberOfLines={1}>{job.description}</ListItem.Subtitle>
            </ListItem.Content>
            <View style={styles.meta}>
                <Badge value={job.state} status={stateBadge[job.state]} />
                <Text style={styles.date}>{formatDate(date)}</Text>
            </View>
            <ListItem.Chevron />
        </ListItem>
    );
}

export function JobList({ jobs, loading = false, error, onRefresh }: JobListProps) {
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
            data={jobs}
            keyExtractor={(job) => job.id}
            renderItem={({ item }) => <JobRow job={item} />}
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
