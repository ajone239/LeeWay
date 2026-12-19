import { JobDetail } from '@/components/job-detail';
import { useCommonStyles } from '@/hooks/use-common-styles';
import { supabase } from '@/store/supabase';
import type { QueryData } from '@supabase/supabase-js';
import { Text } from '@rneui/themed';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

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

export default function JobDetailRoute() {
    const common = useCommonStyles();
    const { id } = useLocalSearchParams<{ id: string }>();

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

    const title = job ? `Job #${job.job_number}` : 'Job';

    return (
        <>
            <Stack.Screen options={{ title }} />
            {error ? (
                <View style={[common.screen, styles.center]}>
                    <Text style={common.errorText}>{error}</Text>
                </View>
            ) : !job ? (
                <View style={[common.screen, styles.center]}>
                    <ActivityIndicator />
                </View>
            ) : (
                <JobDetail job={job} />
            )}
        </>
    );
}

const styles = StyleSheet.create({
    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16
    }
});
