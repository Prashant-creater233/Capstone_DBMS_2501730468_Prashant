import Link from 'next/link';
import { report, curEvent } from '../../lib/db';
import { need } from '../../lib/auth';
import { Table } from '../../components/Bits';
import PrintBtn from '../../components/PrintBtn';

const tabs = [['participants', 'Participant list'], ['teams', 'Team rosters'], ['scores', 'Score sheet'], ['results', 'Final results']];
export default async function Reports({ searchParams }) {
  await need('admin'); const ev = await curEvent();
  const r = tabs.some((t) => t[0] === searchParams.r) ? searchParams.r : 'participants';
  const { title, head, rows } = await report(r, ev);
  return (
    <div className="wrap">
      <h2>{title}</h2><p>{ev.event_name} | generated {new Date().toLocaleString('en-IN')}</p>
      <div className="tabs">{tabs.map(([k, l]) => <Link key={k} href={`/reports?r=${k}`} className={'btn' + (k === r ? ' alt' : '')}>{l}</Link>)}</div>
      <p className="noprint"><a href={`/reports/csv?r=${r}`}>Download CSV</a> | <PrintBtn /></p>
      <Table head={head} rows={rows} />
    </div>);
}
