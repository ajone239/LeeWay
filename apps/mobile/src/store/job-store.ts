import { Job, JobInsert, Task, TaskInsert } from '@leeway/common';
import { create, StateCreator } from 'zustand';
import { Middleware, sharedStorage } from './persist';
import { persist } from 'zustand/middleware';
import { localJobSelectSchema, pullLocalJobs, supabase } from './supabase';

export type LocalTask = Task & { creator: { name: string }; unsynced?: boolean };
export type LocalJob = Job & { tasks: LocalTask[]; creator: { name: string } };
export type IddJobInsert = JobInsert & { id: string };
export type IddTaskInsert = TaskInsert & { id: string; created_at: string };
export type JobCloseInfo = {
    state: 'closed';
    id: string;
    closed_at: string;
    closed_by: string;
    revision: number;
};

export type JobEdit = {
    jobId: string;
    jobInsert?: IddJobInsert;
    taskInserts: IddTaskInsert[];
};

function taskInsertToLocalTask(creatorName: string, t: IddTaskInsert): LocalTask {
    return { ...t, creator: { name: creatorName }, unsynced: true };
}

export function jobEditToLocalJob(creatorName: string, edit: JobEdit): LocalJob | undefined {
    const job = edit.jobInsert;
    if (!job) return undefined;

    const now = new Date().toISOString();

    return {
        closed_at: null,
        closed_by: null,
        job_number: null,
        revision: 0,
        state: 'new',
        created_at: now,
        ...job,
        creator: { name: creatorName },
        tasks: edit.taskInserts.map((t) => taskInsertToLocalTask(creatorName, t))
    };
}

/**
 * Overlay pending edits for one job onto its cached copy.
 * The job comes from `base`, or else from the edit holding its `jobInsert`.
 * Pending tasks are appended, skipping ids the job already has.
 * Only open (non-closed) jobs are overlaid; a closed job is returned as cached.
 */
export function overlayJob(
    base: LocalJob | undefined,
    edits: JobEdit[],
    creatorName: string
): LocalJob | undefined {
    if (base?.state == 'closed') return base;

    if (!base) return undefined;

    const known = new Set(base.tasks.map((t) => t.id));
    const pending = edits
        .flatMap((e) => e.taskInserts)
        .filter((t) => !known.has(t.id))
        .map((t) => taskInsertToLocalTask(creatorName, t));

    return pending.length == 0 ? base : { ...base, tasks: [...base.tasks, ...pending] };
}

/** Push each edit to the server. Returns the edits (or remainders) that failed. */
async function pushEdits(edits: JobEdit[]): Promise<JobEdit[]> {
    const failedEdits: JobEdit[] = [];

    for (const edit of edits) {
        if (edit.jobInsert) {
            const { error: jobError } = await supabase
                .from('jobs')
                .upsert(
                    { ...edit.jobInsert, state: 'open' },
                    { onConflict: 'id', ignoreDuplicates: true }
                );
            if (jobError) {
                console.error(`Failed to insert job [${edit.jobId}] due to:`, jobError);
                failedEdits.push(edit);
                continue;
            }
        }

        if (edit.taskInserts.length == 0) continue;

        const { error: tasksError } = await supabase
            .from('tasks')
            .upsert(edit.taskInserts, { onConflict: 'id', ignoreDuplicates: true });

        if (tasksError) {
            console.error(`Failed to insert tasks for job [${edit.jobId}] due to:`, tasksError);
            failedEdits.push({ ...edit, jobInsert: undefined });
            continue;
        }
    }

    if (failedEdits.length > 0) {
        console.warn(`${failedEdits.length} of ${edits.length} syncs failed.`);
    }

    return failedEdits;
}

type JobsState = {
    jobsById: Record<string, LocalJob>;
    outbox: JobEdit[];
    failedOutbox: JobEdit[];
    flushing: boolean;
    setJobs: (jobs: LocalJob[]) => void;
    addJobs: (jobs: LocalJob[]) => void;
    queueJob: (job: IddJobInsert) => void;
    closeJob: (job: JobCloseInfo) => Promise<string | null>;
    queueTask: (task: IddTaskInsert) => void;
    flushQueue: () => Promise<void>;
    flushFailed: () => Promise<void>;
    reset: () => void;
};

const jobsCreator: StateCreator<JobsState, Middleware> = (set, get) => ({
    jobsById: {},
    outbox: [],
    failedOutbox: [],
    flushing: false,
    setJobs: (jobs) =>
        set(() => ({
            jobsById: {
                ...Object.fromEntries(jobs.map((j) => [j.id, j]))
            }
        })),
    addJobs: (jobs) =>
        set((s) => ({
            jobsById: {
                ...s.jobsById,
                ...Object.fromEntries(jobs.map((j) => [j.id, j]))
            }
        })),
    queueJob: (job) =>
        set((s) =>
            s.outbox.some((je) => je.jobId == job.id)
                ? {}
                : {
                      outbox: [
                          ...s.outbox,
                          {
                              jobId: job.id,
                              jobInsert: job,
                              taskInserts: []
                          }
                      ]
                  }
        ),
    closeJob: async (closedInfo): Promise<string | null> => {
        const { data, error } = await supabase
            .from('jobs')
            .update(closedInfo)
            .eq('id', closedInfo.id)
            .select(localJobSelectSchema)
            .single();

        if (error) {
            console.error(`Failed to close job [${closedInfo.id}]: `, error);
            return error.message;
        }

        // save new row
        get().addJobs([data]);

        const { data: mintData, error: mintError } = await supabase.functions.invoke(
            'mint-job-pdf',
            {
                body: { jobId: closedInfo.id }
            }
        );

        if (mintError) {
            console.error(`Failed to close job [${closedInfo.id}]: `, mintError);
        }

        console.log('Minted pdf at: ', mintData);

        // success
        return null;
    },
    queueTask: (task) =>
        set((s) => {
            const prev = s.outbox.find((e) => e.jobId === task.job_id);

            const next: JobEdit = prev
                ? { ...prev, taskInserts: [...prev.taskInserts, task] }
                : { jobId: task.job_id, taskInserts: [task] };

            return {
                outbox: [...s.outbox.filter((j) => j.jobId != next.jobId), next]
            };
        }),
    flushQueue: async (): Promise<void> => {
        if (get().flushing) return;
        set(() => ({ flushing: true }));
        try {
            const failedEdits = await pushEdits(get().outbox);
            await pullJobs(get().addJobs);

            // TODO(#77): this overwrites entries queued mid-flush;
            //            only drop the processed snapshot.
            set((s) => ({
                outbox: [],
                failedOutbox: [...s.failedOutbox, ...failedEdits]
            }));
        } finally {
            set(() => ({ flushing: false }));
        }
    },
    flushFailed: async (): Promise<void> => {
        if (get().flushing) return;
        set(() => ({ flushing: true }));
        try {
            const failedEdits = await pushEdits(get().failedOutbox);
            await pullJobs(get().addJobs);

            // Safe to overwrite: only flushes add to failedOutbox, and they share the lock.
            set(() => ({ failedOutbox: failedEdits }));
        } finally {
            set(() => ({ flushing: false }));
        }
    },
    reset: () =>
        set(() => ({
            jobsById: {},
            outbox: [],
            failedOutbox: []
        }))
});

async function pullJobs(addJobs: (jobs: LocalJob[]) => void) {
    const { data, error } = await pullLocalJobs();

    if (error) {
        console.error(`Failed to pull jobs due to:`, error);
    }

    if (data) {
        addJobs(data);
    }
}

const partialize = (s: JobsState) => ({
    jobsById: s.jobsById,
    outbox: s.outbox,
    failedOutbox: s.failedOutbox
});

export const useJobsStore = create<JobsState>()(
    persist(jobsCreator, {
        name: 'jobs-store',
        storage: sharedStorage,
        partialize,
        version: 1
    })
);
