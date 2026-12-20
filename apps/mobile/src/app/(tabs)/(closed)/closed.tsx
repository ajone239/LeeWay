import { JobList } from '@/components/job-list';
import { useJobsStore } from '@/store/job-store';
import { pullLocalJobs } from '@/store/supabase';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';

export default function Closed() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const addJobs = useJobsStore((s) => s.addJobs);
    const jobs = useJobsStore((s) => s.jobsById);

    const load = useCallback(async () => {
        setLoading(true);
        const { data, error } = await pullLocalJobs();
        setError(error?.message ?? '');
        addJobs(data ?? []);
        setLoading(false);
    }, []);

    return (
        <JobList
            jobs={Object.values(jobs).filter((j) => j.state == 'closed')}
            loading={loading}
            error={error}
            onRefresh={load}
            onPressJob={(job) =>
                router.push({ pathname: '/(tabs)/(closed)/[id]', params: { id: job.id } })
            }
        />
    );
}
