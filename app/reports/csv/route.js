import { report, curEvent } from '../../../lib/db';
import { need } from '../../../lib/auth';

export async function GET(req) {
  await need('admin');
  const r = new URL(req.url).searchParams.get('r') || 'participants';
  const { head, rows } = await report(r, await curEvent());
  const c = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return new Response([head, ...rows].map((x) => x.map(c).join(',')).join('\n'), { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': `attachment; filename=${r}.csv` } });
}
