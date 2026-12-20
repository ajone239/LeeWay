import { JobDetail } from '@/components/job-detail';
import { useJobsStore } from '@/store/job-store';
import { useUserStore } from '@/store/user-store';
import { Button } from '@rneui/themed';
import { useLocalSearchParams } from 'expo-router';

export default function ClosedJobDetail() {
    const { id } = useLocalSearchParams<{ id: string }>();

    const job = useJobsStore((s) => s.jobsById[id]);
    const customer = useUserStore((s) =>
        job ? s.customers.find((c) => c.id == job.customer_id) : undefined
    );

    return (
        <JobDetail
            job={job}
            customer={customer}
            actions={<Button title="Closed action (placeholder)" onPress={() => {}} />}
        />
    );
}
