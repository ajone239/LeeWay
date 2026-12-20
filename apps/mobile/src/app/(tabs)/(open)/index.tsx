import { JobList } from '@/components/job-list';
import { useJobsStore } from '@/store/job-store';
import { supabase } from '@/store/supabase';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';

export default function Open() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const addJobs = useJobsStore((s) => s.addJobs);
    const jobs = useJobsStore((s) => s.jobsById);

    const load = useCallback(async () => {
        setLoading(true);

        const { data, error } = await supabase.from('jobs').select(`
                    *,
                    creator:profiles!jobs_created_by_fkey(name),
                    tasks(
                        *,
                        creator:profiles!tasks_created_by_fkey(name)
                    )
                    `);

        setError(error?.message ?? '');
        addJobs(data ?? []);
        setLoading(false);
    }, []);

    return (
        <JobList
            jobs={Object.values(jobs).filter((j) => j.state == 'new' || j.state == 'open')}
            loading={loading}
            error={error}
            onRefresh={load}
            onPressJob={(job) =>
                router.push({ pathname: '/(tabs)/(open)/[id]', params: { id: job.id } })
            }
        />
    );
}
