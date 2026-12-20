import { JobDetail } from '@/components/job-detail';
import { jobEditToLocalJob, useJobsStore } from '@/store/job-store';
import { useUserStore } from '@/store/user-store';
import { Button } from '@rneui/themed';
import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

export default function OpenJobDetail() {
    const { id } = useLocalSearchParams<{ id: string }>();

    const job = useJobsStore((s) => s.jobsById[id]);
    const username = useUserStore((s) => s.profile?.name ?? 'No name');
    const edit = useJobsStore(
        (s) => s.outbox.find((e) => e.jobId == id) ?? s.failedOutbox.find((e) => e.jobId == id)
    );

    const failed = useJobsStore((s) => s.failedOutbox.some((e) => e.jobId == id));

    const editJob = useMemo(() => {
        if (!edit) return undefined;
        return jobEditToLocalJob(username, edit);
    }, [edit, username]);

    // TODO(21): merge tasks
    const showJob = job ?? editJob;

    const customer = useUserStore((s) =>
        showJob ? s.customers.find((c) => c.id == showJob.customer_id) : undefined
    );

    return (
        <JobDetail
            job={showJob}
            customer={customer}
            failed={failed}
            actions={<Button title="Open action (placeholder)" onPress={() => {}} />}
        />
    );
}
