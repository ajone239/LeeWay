import { JobDetail } from '@/components/job-detail';
import { useJobDetail } from '@/hooks/use-job-detail';
import { Button } from '@rneui/themed';
import { useLocalSearchParams } from 'expo-router';

export default function ClosedJobDetail() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const { job, error } = useJobDetail(id);

    return (
        <JobDetail
            job={job}
            error={error}
            actions={<Button title="Closed action (placeholder)" onPress={() => {}} />}
        />
    );
}
