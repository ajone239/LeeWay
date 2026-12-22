import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';
import { PDFDocument, PDFFont, PDFPage, StandardFonts } from 'pdf-lib';

const BUCKET = 'jobs-pdfs';

const JOB_SELECT = `
  *,
  organization:organizations(*),
  customer:customers(*),
  created_by_profile:profiles!jobs_created_by_fkey(name, role),
  closed_by_profile:profiles!jobs_closed_by_fkey(name, role),
  tasks(*, created_by_profile:profiles(name))
`;

export default {
    fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
        const { jobId } = await req.json().catch(() => ({}));
        if (typeof jobId !== 'string') {
            return Response.json({ error: 'jobId required' }, { status: 400 });
        }

        // 1 + 2. RLS-scoped read: a row only comes back if the caller is in the job's org
        const { data: job, error: jobError } = await ctx.supabase
            .from('jobs')
            .select(JOB_SELECT)
            .eq('id', jobId)
            .maybeSingle();

        if (jobError) {
            return Response.json({ error: jobError.message }, { status: 500 });
        }
        if (!job) {
            return Response.json({ error: 'job not found' }, { status: 404 });
        }

        // 3. make pdf
        const bytes = await buildPdf(job);

        // 4. upload pdf
        const rev: number = job.revision;
        const path = `${job.org_id}/${job.id}/${rev}.pdf`;

        const { error: uploadError } = await ctx.supabaseAdmin.storage
            .from(BUCKET)
            .upload(path, bytes, { contentType: 'application/pdf', upsert: true });

        if (uploadError) {
            return Response.json({ error: uploadError.message }, { status: 500 });
        }

        // 5. set row in table
        const { error: rowError } = await ctx.supabaseAdmin
            .from('job_pdfs')
            .upsert({ job_id: job.id, org_id: job.org_id, rev, path });

        if (rowError) {
            return Response.json({ error: rowError.message }, { status: 500 });
        }

        // 6. success
        return Response.json({ jobId: job.id, rev, path });
    })
};

// ---------- pdf ----------

const PAGE_W = 612; // US letter
const PAGE_H = 792;
const MARGIN = 50;
const SIZE = 10;
const LINE_H = 14;

// deno-lint-ignore no-explicit-any
async function buildPdf(job: any): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const w = new Writer(doc, font, bold);

    w.title(`Job #${job.job_number ?? '?'} - Revision ${job.revision}`);
    w.blank();

    w.heading('Organization');
    w.field('Name', job.organization?.name);
    w.field('ID', job.organization?.id);
    w.blank();

    w.heading('Customer');
    w.field('Name', job.customer?.name);
    w.field('Description', job.customer?.description);
    w.field('ID', job.customer?.id);
    w.field('Created', job.customer?.created_at);
    w.blank();

    w.heading('Job');
    w.field('Job number', job.job_number);
    w.field('State', job.state);
    w.field('Revision', job.revision);
    w.field('Client address', job.client_address);
    w.field('Description', job.description);
    w.field('Created', job.created_at);
    w.field('Created by', job.created_by_profile?.name);
    w.field('Closed', job.closed_at);
    w.field('Closed by', job.closed_by_profile?.name);
    w.field('ID', job.id);
    w.blank();

    // deno-lint-ignore no-explicit-any
    const tasks: any[] = [...(job.tasks ?? [])].sort((a, b) =>
        a.created_at.localeCompare(b.created_at)
    );
    w.heading(`Tasks (${tasks.length})`);
    tasks.forEach((t, i) => {
        w.text(`${i + 1}. ${t.description}`);
        w.text(`    ${t.created_at} - ${t.created_by_profile?.name ?? '?'}`);
    });

    w.blank();
    w.text(`Generated ${new Date().toISOString()}`);

    return doc.save();
}

class Writer {
    private page!: PDFPage;
    private y = 0;

    constructor(
        private doc: PDFDocument,
        private font: PDFFont,
        private bold: PDFFont
    ) {
        this.newPage();
    }

    title(s: string) {
        this.line(s, this.bold, 16);
    }

    heading(s: string) {
        this.line(s, this.bold, 12);
    }

    field(label: string, value: unknown) {
        const v = value === null || value === undefined || value === '' ? '-' : String(value);
        this.text(`${label}: ${v}`);
    }

    text(s: string) {
        for (const l of this.wrap(clean(s), this.font, SIZE)) {
            this.line(l, this.font, SIZE);
        }
    }

    blank() {
        this.advance(LINE_H);
    }

    private line(s: string, font: PDFFont, size: number) {
        this.advance(size + 4);
        this.page.drawText(clean(s), { x: MARGIN, y: this.y, size, font });
    }

    private advance(dy: number) {
        if (this.y - dy < MARGIN) this.newPage();
        this.y -= dy;
    }

    private newPage() {
        this.page = this.doc.addPage([PAGE_W, PAGE_H]);
        this.y = PAGE_H - MARGIN;
    }

    private wrap(s: string, font: PDFFont, size: number): string[] {
        const max = PAGE_W - MARGIN * 2;
        const out: string[] = [];
        for (const para of s.split('\n')) {
            let cur = '';
            for (const word of para.split(' ')) {
                const next = cur ? `${cur} ${word}` : word;
                if (font.widthOfTextAtSize(next, size) > max && cur) {
                    out.push(cur);
                    cur = word;
                } else {
                    cur = next;
                }
            }
            out.push(cur);
        }
        return out;
    }
}

// standard fonts are WinAnsi-only; drawText throws on anything else
function clean(s: string): string {
    return s.replace(/\r/g, '').replace(/[^\n\x20-\x7E\xA0-\xFF]/g, '?');
}
