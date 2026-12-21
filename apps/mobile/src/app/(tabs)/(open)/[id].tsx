import { JobDetail } from '@/components/job-detail';
import { router } from 'expo-router';
import { NewTaskModal } from '@/components/new-task-modal';
import { useAuthContext } from '@/hooks/use-auth-context';
import { JobCloseInfo, jobEditToLocalJob, overlayJob, useJobsStore } from '@/store/job-store';
import { selectRole, useUserStore } from '@/store/user-store';
import { Button, FAB } from '@rneui/themed';
import { useLocalSearchParams } from 'expo-router';
import { alert } from '@/lib/alert';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

async function tryCloseJob(closeInfo: JobCloseInfo) {
    const error = await useJobsStore.getState().closeJob(closeInfo);

    if (!error) {
        // success => pop the open stack, then go to /closed
        router.dismissAll();
        router.push({ pathname: '/(tabs)/(closed)/closed' });
        return;
    }

    console.error(`Didn't close job [${closeInfo.id}]:`, error);
    // retry or stop
    alert('Close job failed', error, [
        { text: 'Discard', style: 'cancel' },
        { text: 'Retry', onPress: () => tryCloseJob(closeInfo) }
    ]);
    // stop => return
    return;
}

export default function OpenJobDetail() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const [newTaskOpen, setNewTaskOpen] = useState(false);

    const { accessMode } = useAuthContext();

    const job = useJobsStore((s) => s.jobsById[id]);
    const outbox = useJobsStore((s) => s.outbox);
    const failedOutbox = useJobsStore((s) => s.failedOutbox);
    const flushing = useJobsStore((s) => s.flushing);
    const queueTask = useJobsStore((s) => s.queueTask);
    const flushQueue = useJobsStore((s) => s.flushQueue);
    const offlineMode = useUserStore((s) => s.offlineMode);
    const role = useUserStore(selectRole);
    const username = useUserStore((s) => s.profile?.name ?? 'No name');
    const userId = useUserStore((s) => s.profile?.id);

    const failed = useJobsStore((s) => s.failedOutbox.some((e) => e.jobId == id));
    const createFailed = useJobsStore((s) =>
        s.failedOutbox.some((e) => e.jobId == id && !!e.jobInsert)
    );

    const [showJob, synced] = useMemo(() => {
        const edits = [...outbox, ...failedOutbox].filter((e) => e.jobId == id);
        const fullEdit = edits.find((e) => e.jobInsert);
        if (fullEdit) {
            return [jobEditToLocalJob(username, fullEdit), false];
        }
        return [overlayJob(job, edits, username), edits.length == 0];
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
                actions={
                    <Button
                        disabled={
                            role != 'owner' ||
                            accessMode != 'online' ||
                            !synced ||
                            showJob?.state !== 'open' ||
                            !showJob?.job_number // redundant w/$synced but w/e
                        }
                        title="Close this Task"
                        onPress={() => {
                            if (!showJob || !userId) return;

                            const update: JobCloseInfo = {
                                id: showJob.id,
                                state: 'closed',
                                closed_at: new Date().toISOString(),
                                revision: showJob.revision + 1,
                                closed_by: userId
                            };

                            alert(
                                'Are you sure?',
                                `Do you want to close job ${showJob.job_number}`,
                                [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                        text: 'Confirm',
                                        onPress: async () => await tryCloseJob(update)
                                    }
                                ]
                            );
                        }}
                    />
                }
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
