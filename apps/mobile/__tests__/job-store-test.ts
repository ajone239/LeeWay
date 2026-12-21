import { jobEditToLocalJob, overlayJob, useJobsStore, type JobEdit } from '@/store/job-store';
import {
    holdUpsert,
    pullJobsFail,
    pullJobsOk,
    pullLocalJobsMock,
    resetSupabaseMock,
    upsertFail,
    upsertMock
} from './helpers/supabase-mock';
import {
    jobsState,
    makeJobInsert,
    makeLocalJob,
    makeTaskInsert,
    resetStores
} from './helpers/stores';

jest.mock('@/store/supabase', () => require('./helpers/supabase-mock').supabaseModule);

const UPSERT_OPTS = { onConflict: 'id', ignoreDuplicates: true };

beforeEach(() => {
    resetSupabaseMock();
    resetStores();
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
    jest.restoreAllMocks();
});

// --- pure functions ---

describe('jobEditToLocalJob', () => {
    const NOW = new Date('2026-03-01T12:00:00Z');

    beforeEach(() => jest.useFakeTimers({ now: NOW }));
    afterEach(() => jest.useRealTimers());

    test('returns undefined for a task-only edit', () => {
        const edit = { jobId: 'job-1', taskInserts: [makeTaskInsert()] };

        expect(jobEditToLocalJob('Me', edit)).toBeUndefined();
    });

    test('fills unsynced job defaults, letting the insert override them', () => {
        const insert = makeJobInsert({ state: 'open' });

        const job = jobEditToLocalJob('Me', {
            jobId: insert.id,
            jobInsert: insert,
            taskInserts: []
        });

        expect(job).toEqual({
            ...insert,
            closed_at: null,
            closed_by: null,
            job_number: null,
            revision: 0,
            created_at: NOW.toISOString(),
            state: 'open',
            creator: { name: 'Me' },
            tasks: []
        });
    });

    test('converts task inserts into unsynced tasks with their own created_at', () => {
        const task = makeTaskInsert();

        const job = jobEditToLocalJob('Me', {
            jobId: 'job-1',
            jobInsert: makeJobInsert(),
            taskInserts: [task]
        });

        expect(job?.tasks).toEqual([{ ...task, creator: { name: 'Me' }, unsynced: true }]);
    });
});

describe('overlayJob', () => {
    test('returns undefined with no cached job', () => {
        const edits = [{ jobId: 'job-1', taskInserts: [makeTaskInsert()] }];

        expect(overlayJob(undefined, edits, 'Me')).toBeUndefined();
    });

    test('returns a closed job untouched', () => {
        const closed = makeLocalJob({ state: 'closed' });
        const edits = [{ jobId: closed.id, taskInserts: [makeTaskInsert()] }];

        expect(overlayJob(closed, edits, 'Me')).toBe(closed);
    });

    test('returns the same job when nothing is pending', () => {
        const job = makeLocalJob();

        expect(overlayJob(job, [], 'Me')).toBe(job);
    });

    test('appends pending tasks from every edit, marked unsynced', () => {
        const job = makeLocalJob();
        const a = makeTaskInsert({ id: 'task-a' });
        const b = makeTaskInsert({ id: 'task-b' });

        const result = overlayJob(
            job,
            [
                { jobId: job.id, taskInserts: [a] },
                { jobId: job.id, taskInserts: [b] }
            ],
            'Me'
        );

        expect(result?.tasks).toEqual([
            { ...a, creator: { name: 'Me' }, unsynced: true },
            { ...b, creator: { name: 'Me' }, unsynced: true }
        ]);
    });

    test('skips pending tasks the cached job already has', () => {
        const synced = { ...makeTaskInsert({ id: 'task-a' }), creator: { name: 'Server' } };
        const job = makeLocalJob({ tasks: [synced] });
        const pending = makeTaskInsert({ id: 'task-a' });

        const result = overlayJob(job, [{ jobId: job.id, taskInserts: [pending] }], 'Me');

        expect(result?.tasks).toEqual([synced]);
    });
});

// --- state actions ---

describe('setJobs / addJobs', () => {
    test('setJobs replaces the cache', () => {
        jobsState().setJobs([makeLocalJob({ id: 'a' })]);
        jobsState().setJobs([makeLocalJob({ id: 'b' })]);

        expect(Object.keys(jobsState().jobsById)).toEqual(['b']);
    });

    test('addJobs merges by id, newer rows winning', () => {
        jobsState().addJobs([makeLocalJob({ id: 'a', description: 'old' })]);
        jobsState().addJobs([
            makeLocalJob({ id: 'a', description: 'new' }),
            makeLocalJob({ id: 'b' })
        ]);

        expect(Object.keys(jobsState().jobsById).sort()).toEqual(['a', 'b']);
        expect(jobsState().jobsById['a']?.description).toBe('new');
    });
});

describe('queueJob', () => {
    test('adds a create edit to the outbox', () => {
        const insert = makeJobInsert();

        jobsState().queueJob(insert);

        expect(jobsState().outbox).toEqual([
            { jobId: insert.id, jobInsert: insert, taskInserts: [] }
        ]);
    });

    test('ignores a job id that is already queued', () => {
        jobsState().queueJob(makeJobInsert({ description: 'first' }));
        jobsState().queueJob(makeJobInsert({ description: 'second' }));

        expect(jobsState().outbox).toHaveLength(1);
        expect(jobsState().outbox[0]?.jobInsert?.description).toBe('first');
    });
});

describe('queueTask', () => {
    test("adds to the job's queued edit", () => {
        const insert = makeJobInsert();
        const task = makeTaskInsert({ job_id: insert.id });

        jobsState().queueJob(insert);
        jobsState().queueTask(task);

        expect(jobsState().outbox).toEqual([
            { jobId: insert.id, jobInsert: insert, taskInserts: [task] }
        ]);
    });

    test('creates a task-only edit when the job has none queued', () => {
        const task = makeTaskInsert({ job_id: 'job-9' });

        jobsState().queueTask(task);

        expect(jobsState().outbox).toEqual([{ jobId: 'job-9', taskInserts: [task] }]);
    });
});

describe('reset', () => {
    test('clears the cache and both outboxes', () => {
        jobsState().addJobs([makeLocalJob()]);
        jobsState().queueJob(makeJobInsert());
        seedFailed([{ jobId: 'job-2', taskInserts: [makeTaskInsert({ job_id: 'job-2' })] }]);

        jobsState().reset();

        expect(jobsState().jobsById).toEqual({});
        expect(jobsState().outbox).toEqual([]);
        expect(jobsState().failedOutbox).toEqual([]);
    });
});

// --- flushes ---

describe('flushQueue', () => {
    test('pushes the job, then its tasks, then pulls', async () => {
        const insert = makeJobInsert();
        const task = makeTaskInsert({ job_id: insert.id });
        jobsState().queueJob(insert);
        jobsState().queueTask(task);

        await jobsState().flushQueue();

        expect(upsertMock.jobs).toHaveBeenCalledTimes(1);
        expect(upsertMock.jobs).toHaveBeenCalledWith({ ...insert, state: 'open' }, UPSERT_OPTS);
        expect(upsertMock.tasks).toHaveBeenCalledTimes(1);
        expect(upsertMock.tasks).toHaveBeenCalledWith([task], UPSERT_OPTS);
        expect(pullLocalJobsMock).toHaveBeenCalledTimes(1);

        const [jobsOrder] = upsertMock.jobs.mock.invocationCallOrder;
        const [tasksOrder] = upsertMock.tasks.mock.invocationCallOrder;
        const [pullOrder] = pullLocalJobsMock.mock.invocationCallOrder;
        expect(jobsOrder).toBeLessThan(tasksOrder!);
        expect(tasksOrder).toBeLessThan(pullOrder!);
    });

    test('on success, empties the outbox and caches the pulled jobs', async () => {
        const pulled = makeLocalJob();
        pullJobsOk([pulled]);
        jobsState().queueJob(makeJobInsert());

        await jobsState().flushQueue();

        expect(jobsState().outbox).toEqual([]);
        expect(jobsState().failedOutbox).toEqual([]);
        expect(jobsState().jobsById).toEqual({ [pulled.id]: pulled });
        expect(jobsState().flushing).toBe(false);
    });

    test('skips the tasks upsert for a job with no tasks', async () => {
        jobsState().queueJob(makeJobInsert());

        await jobsState().flushQueue();

        expect(upsertMock.tasks).not.toHaveBeenCalled();
    });

    test('skips the jobs upsert for a task-only edit', async () => {
        jobsState().queueTask(makeTaskInsert());

        await jobsState().flushQueue();

        expect(upsertMock.jobs).not.toHaveBeenCalled();
        expect(upsertMock.tasks).toHaveBeenCalledTimes(1);
    });

    test('a failed job moves its whole edit to the failed outbox and skips its tasks', async () => {
        upsertFail('jobs');
        const insert = makeJobInsert();
        const task = makeTaskInsert({ job_id: insert.id });
        jobsState().queueJob(insert);
        jobsState().queueTask(task);

        await jobsState().flushQueue();

        expect(upsertMock.tasks).not.toHaveBeenCalled();
        expect(jobsState().outbox).toEqual([]);
        expect(jobsState().failedOutbox).toEqual([
            { jobId: insert.id, jobInsert: insert, taskInserts: [task] }
        ]);
    });

    test('failed tasks move to the failed outbox without the synced job', async () => {
        upsertFail('tasks');
        const insert = makeJobInsert();
        const task = makeTaskInsert({ job_id: insert.id });
        jobsState().queueJob(insert);
        jobsState().queueTask(task);

        await jobsState().flushQueue();

        expect(jobsState().failedOutbox).toEqual([
            { jobId: insert.id, jobInsert: undefined, taskInserts: [task] }
        ]);
    });

    test('one failure does not stop the other edits', async () => {
        upsertMock.jobs
            .mockResolvedValueOnce({ data: null, error: { message: 'nope' } })
            .mockResolvedValueOnce({ data: null, error: null });
        jobsState().queueJob(makeJobInsert({ id: 'job-a' }));
        jobsState().queueJob(makeJobInsert({ id: 'job-b' }));

        await jobsState().flushQueue();

        expect(upsertMock.jobs).toHaveBeenCalledTimes(2);
        expect(jobsState().failedOutbox.map((e) => e.jobId)).toEqual(['job-a']);
    });

    test('appends to an existing failed outbox', async () => {
        upsertFail('jobs');
        const earlier = { jobId: 'job-0', taskInserts: [makeTaskInsert({ job_id: 'job-0' })] };
        seedFailed([earlier]);
        jobsState().queueJob(makeJobInsert());

        await jobsState().flushQueue();

        expect(jobsState().failedOutbox.map((e) => e.jobId)).toEqual(['job-0', 'job-1']);
    });

    test('a failed pull still clears the outbox and leaves the cache alone', async () => {
        pullJobsFail();
        const cached = makeLocalJob({ id: 'cached' });
        jobsState().addJobs([cached]);
        jobsState().queueJob(makeJobInsert());

        await jobsState().flushQueue();

        expect(jobsState().outbox).toEqual([]);
        expect(jobsState().jobsById).toEqual({ cached });
    });

    test('holds the flushing lock while running; a second call is a no-op', async () => {
        const held = holdUpsert('jobs');
        jobsState().queueJob(makeJobInsert());

        const first = jobsState().flushQueue();
        expect(jobsState().flushing).toBe(true);

        await jobsState().flushQueue();
        expect(upsertMock.jobs).toHaveBeenCalledTimes(1);

        held.resolve({ data: null, error: null });
        await first;
        expect(jobsState().flushing).toBe(false);
    });

    test('releases the lock when a request throws', async () => {
        upsertMock.jobs.mockRejectedValueOnce(new Error('network down'));
        jobsState().queueJob(makeJobInsert());

        await expect(jobsState().flushQueue()).rejects.toThrow('network down');

        expect(jobsState().flushing).toBe(false);
    });

    test.todo('#77: keeps edits queued mid-flush instead of overwriting them');
});

describe('flushFailed', () => {
    test('retries the failed outbox, then pulls', async () => {
        const failed = { jobId: 'job-1', jobInsert: makeJobInsert(), taskInserts: [] };
        seedFailed([failed]);

        await jobsState().flushFailed();

        expect(upsertMock.jobs).toHaveBeenCalledWith(
            { ...failed.jobInsert, state: 'open' },
            UPSERT_OPTS
        );
        expect(pullLocalJobsMock).toHaveBeenCalledTimes(1);
        expect(jobsState().failedOutbox).toEqual([]);
    });

    test('keeps only what fails again', async () => {
        upsertMock.jobs
            .mockResolvedValueOnce({ data: null, error: null })
            .mockResolvedValueOnce({ data: null, error: { message: 'still no' } });
        const a = { jobId: 'job-a', jobInsert: makeJobInsert({ id: 'job-a' }), taskInserts: [] };
        const b = { jobId: 'job-b', jobInsert: makeJobInsert({ id: 'job-b' }), taskInserts: [] };
        seedFailed([a, b]);

        await jobsState().flushFailed();

        expect(jobsState().failedOutbox).toEqual([b]);
    });

    test('leaves the normal outbox alone', async () => {
        jobsState().queueJob(makeJobInsert({ id: 'queued' }));
        seedFailed([{ jobId: 'job-1', jobInsert: makeJobInsert(), taskInserts: [] }]);

        await jobsState().flushFailed();

        expect(jobsState().outbox.map((e) => e.jobId)).toEqual(['queued']);
        expect(upsertMock.jobs).toHaveBeenCalledTimes(1);
    });

    test('shares the flushing lock with flushQueue', async () => {
        const held = holdUpsert('jobs');
        jobsState().queueJob(makeJobInsert());
        seedFailed([
            { jobId: 'job-2', jobInsert: makeJobInsert({ id: 'job-2' }), taskInserts: [] }
        ]);

        const first = jobsState().flushQueue();
        await jobsState().flushFailed();
        expect(upsertMock.jobs).toHaveBeenCalledTimes(1);

        held.resolve({ data: null, error: null });
        await first;
    });
});

/** Seed the failed outbox directly; only flushes write to it in the app. */
function seedFailed(edits: JobEdit[]) {
    useJobsStore.setState({ failedOutbox: edits });
}
