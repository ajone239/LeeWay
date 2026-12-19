import { JobList } from '@/components/job-list';
import { supabase } from '@/store/supabase';
import type { Job } from '@leeway/common';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

export default function Closed() {
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('jobs')
            .select('*')
            .eq('state', 'closed')
            .order('closed_at', { ascending: false });
        setError(error?.message ?? '');
        setJobs(data ?? []);
        setLoading(false);
    }, []);

    useFocusEffect(
        useCallback(() => {
            load();
        }, [load])
    );

    return (
        <JobList
            jobs={jobs}
            loading={loading}
            error={error}
            onRefresh={load}
            onPressJob={(job) =>
                router.push({ pathname: '/(tabs)/(closed)/[id]', params: { id: job.id } })
            }
        />
    );
}
