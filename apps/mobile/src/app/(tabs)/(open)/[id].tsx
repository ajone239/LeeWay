import { JobDetail } from '@/components/job-detail';
import { NewTaskModal } from '@/components/new-task-modal';
import { jobEditToLocalJob, overlayJob, useJobsStore } from '@/store/job-store';
import { useUserStore } from '@/store/user-store';
import { Button, FAB } from '@rneui/themed';
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

export default function OpenJobDetail() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const [newTaskOpen, setNewTaskOpen] = useState(false);

    const job = useJobsStore((s) => s.jobsById[id]);
    const outbox = useJobsStore((s) => s.outbox);
    const failedOutbox = useJobsStore((s) => s.failedOutbox);
    const flushing = useJobsStore((s) => s.flushing);
    const queueTask = useJobsStore((s) => s.queueTask);
    const flushQueue = useJobsStore((s) => s.flushQueue);
    const username = useUserStore((s) => s.profile?.name ?? 'No name');
    const offlineMode = useUserStore((s) => s.offlineMode);

    const failed = useJobsStore((s) => s.failedOutbox.some((e) => e.jobId == id));
    const createFailed = useJobsStore((s) =>
        s.failedOutbox.some((e) => e.jobId == id && !!e.jobInsert)
    );

    const showJob = useMemo(() => {
        const edits = [...outbox, ...failedOutbox].filter((e) => e.jobId == id);
        const fullEdit = edits.find((e) => e.jobInsert);
        if (fullEdit) {
            return jobEditToLocalJob(username, fullEdit);
        }
        return overlayJob(job, edits, username);
    }, [job, outbox, failedOutbox, id, username]);

    const customer = useUserStore((s) =>
        showJob ? s.customers.find((c) => c.id == showJob.customer_id) : undefined
    );

    return (
        <View style={styles.container}>
            <JobDetail
                job={showJob}
                customer={customer}
                failed={failed}
                actions={<Button title="Open action (placeholder)" onPress={() => {}} />}
            />
            {showJob && (
                <>
                    <FAB
                        icon={{
                            name: 'add',
                            color: 'white',
                            pressableProps: { accessibilityRole: 'none' }
                        }}
                        placement="right"
                        loading={flushing}
                        disabled={createFailed}
                        onPress={() => setNewTaskOpen(true)}
                    />
                    <NewTaskModal
                        isVisible={newTaskOpen}
                        jobId={showJob.id}
                        onAccept={async (task) => {
                            queueTask(task);
                            if (!offlineMode) await flushQueue();
                        }}
                        onDismiss={() => setNewTaskOpen(false)}
                    />
                </>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1
    }
});
