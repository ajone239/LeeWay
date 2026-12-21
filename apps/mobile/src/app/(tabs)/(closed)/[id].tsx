import { JobDetail } from '@/components/job-detail';
import { alert } from '@/lib/alert';
import { useJobsStore } from '@/store/job-store';
import { selectRole, useUserStore } from '@/store/user-store';
import { Button } from '@rneui/themed';
import { useLocalSearchParams } from 'expo-router';

export default function ClosedJobDetail() {
    const { id } = useLocalSearchParams<{ id: string }>();

    const job = useJobsStore((s) => s.jobsById[id]);
    const role = useUserStore(selectRole);
    const customer = useUserStore((s) =>
        job ? s.customers.find((c) => c.id == job.customer_id) : undefined
    );

    return (
        <JobDetail
            job={job}
            customer={customer}
            actions={
                <Button
                    disabled={role != 'owner'}
                    title="Edit this task"
                    onPress={() => alert('Not yet implemented sry :3')}
                />
            }
        />
    );
}
