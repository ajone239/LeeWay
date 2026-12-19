import { supabase } from '@/store/supabase';
import type { QueryData } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';

function jobDetailQuery(id: string) {
    return supabase
        .from('jobs')
        .select(
            `
            *,
            customer:customers(*),
            creator:profiles!jobs_created_by_fkey(name),
            tasks(*, creator:profiles!tasks_created_by_fkey(name))
            `
        )
        .eq('id', id)
        .order('created_at', { referencedTable: 'tasks' })
        .single();
}

export type JobDetailData = QueryData<ReturnType<typeof jobDetailQuery>>;

export function useJobDetail(id: string) {
    const [job, setJob] = useState<JobDetailData | null>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;
        jobDetailQuery(id).then(({ data, error }) => {
            if (cancelled) return;
            if (error) setError(error.message);
            else setJob(data);
        });
        return () => {
            cancelled = true;
        };
    }, [id]);

    return { job, error };
}
