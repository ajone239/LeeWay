import { JobList } from '@/components/job-list';
import { NewJobModal } from '@/components/new-job-modal';
import { jobEditToLocalJob, LocalJob, useJobsStore } from '@/store/job-store';
import { pullLocalJobs } from '@/store/supabase';
import { useUserStore } from '@/store/user-store';
import { FAB } from '@rneui/themed';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

export default function Open() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [newJobOpen, setNewJobOpen] = useState(false);

    const offlineMode = useUserStore((s) => s.offlineMode);
    const jobsById = useJobsStore((s) => s.jobsById);
    const jobEdits = useJobsStore((s) => s.outbox);
    const failedEdits = useJobsStore((s) => s.failedOutbox);
    const flushQueue = useJobsStore((s) => s.flushQueue);
    const flushing = useJobsStore((s) => s.flushing);
    const queueJob = useJobsStore((s) => s.queueJob);
    const addJobs = useJobsStore((s) => s.addJobs);

    const jobsToShow = [
        ...[...jobEdits, ...failedEdits]
            .map((e) => jobEditToLocalJob('nameDoesntShow', e))
            .filter((j) => j && !jobsById[j.id])
            .map((j) => j as LocalJob),
        ...Object.values(jobsById).filter((j) => j.state == 'new' || j.state == 'open')
    ];

    const failedIds = new Set(failedEdits.map((e) => e.jobId));

    const load = useCallback(async () => {
        setLoading(true);

        const { data, error } = await pullLocalJobs();

        setError(error?.message ?? '');
        addJobs(data ?? []);
        setLoading(false);
    }, []);

    return (
        <View style={styles.container}>
            <JobList
                jobs={jobsToShow}
                failedIds={failedIds}
                loading={loading}
                error={error}
                onRefresh={load}
                onPressJob={(job) =>
                    router.push({ pathname: '/(tabs)/(open)/[id]', params: { id: job.id } })
                }
            />
            <FAB
                icon={{
                    name: 'add',
                    color: 'white',
                    pressableProps: { accessibilityRole: 'none' }
                }}
                placement="right"
                loading={flushing}
                onPress={() => setNewJobOpen(true)}
            />
            <NewJobModal
                isVisible={newJobOpen}
                onAccept={async (job) => {
                    queueJob(job);
                    if (!offlineMode) {
                        await flushQueue();
                    }
                    // TODO handle fail
                    router.push({ pathname: '/(tabs)/(open)/[id]', params: { id: job.id } });
                }}
                onDismiss={() => setNewJobOpen(false)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1
    }
});
