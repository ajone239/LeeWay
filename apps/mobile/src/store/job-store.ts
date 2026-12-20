import { Job, JobInsert, Task, TaskInsert } from '@leeway/common';
import { create, StateCreator } from 'zustand';
import { Middleware, sharedStorage } from './persist';
import { persist } from 'zustand/middleware';

type LocalTask = Task & { creator: { name: string } };
type LocalJob = Job & { tasks: LocalTask[]; creator: { name: string } };
type IddJobInsert = JobInsert & { id: string };

type JobEdit = {
    jobId: string;
    jobInsert?: IddJobInsert;
    taskInserts: TaskInsert[];
};

type JobsState = {
    jobsById: Record<string, LocalJob>;
    outbox: JobEdit[];
    setJobs: (jobs: LocalJob[]) => void;
    addJobs: (jobs: LocalJob[]) => void;
    queueJob: (job: IddJobInsert) => void;
    queueTask: (task: TaskInsert) => void;
    reset: () => void;
};

const jobsCreator: StateCreator<JobsState, Middleware> = (set) => ({
    jobsById: {},
    outbox: [],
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
    reset: () =>
        set(() => ({
            jobsById: {},
            outbox: []
        }))
});

const partialize = (s: JobsState) => ({
    jobsById: s.jobsById,
    outbox: s.outbox
});

export const useJobsStore = create<JobsState>()(
    persist(jobsCreator, {
        name: 'jobs-store',
        storage: sharedStorage,
        partialize,
        version: 1
    })
);
