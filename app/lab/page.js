import Link from 'next/link';
import { pool } from '../../lib/db';
import { blocks } from '../../lib/sqlfile';
import { Table } from '../../components/Bits';

async function exec(b) {
  const c = await pool.getConnection(), out = [];
  try {
    if (b.test) await c.query('START TRANSACTION');
    for (const st of b.stmts) {
      try {
        const [r, f] = await c.query(st);
        if (Array.isArray(r) && Array.isArray(f) && f[0]?.name !== undefined) { const cols = f.map((x) => x.name); out.push({ head: cols, rows: r.map((row) => cols.map((k) => row[k])) }); }
        else out.push({ note: `OK${r?.affectedRows != null ? `, ${r.affectedRows} row(s) affected` : ''}` });
      } catch (e) { out.push({ error: e.sqlMessage || e.message }); if (!b.test) break; }
    }
  } finally { await c.query('ROLLBACK').catch(() => {}); c.release(); }
  return out;
}

export default async function Lab({ searchParams }) {
  const all = blocks(), A = all.filter((b) => !b.test), T = all.filter((b) => b.test);
  const run = all.find((b) => b.id === searchParams.run);
  const res = run && !run.writes ? await exec(run) : null;
  const card = (b) => (
    <article key={b.id} id={b.id} className={'card lab' + (run?.id === b.id ? ' open' : '')}>
      <div className="chips"><h3 style={{ margin: 0 }}>{b.id}. {b.title}</h3>
        {b.writes ? <span className="diff Medium">Writes data, use the app</span> : <Link className="btn sm" href={`/lab?run=${b.id}#${b.id}`}>{b.test ? 'Run test' : 'Run query'}</Link>}</div>
      <pre>{b.sql}</pre>
      {run?.id === b.id && res && res.map((r, i) => r.head ? <Table key={i} head={r.head} rows={r.rows} />
        : r.error ? <div key={i} className={'flash ' + (b.test ? 'ok' : 'err')}>{b.test ? 'Blocked as expected. MySQL said: ' : 'Error: '}{r.error}</div>
        : <div key={i} className={'flash ' + (b.test ? 'err' : 'ok')}>{b.test ? 'Warning: this statement succeeded (it was rolled back). ' : ''}{r.note}</div>)}
    </article>);
  return (
    <div className="wrap">
      <h2>SQL Lab</h2>
      <p>Everything here runs live on your MySQL database <b>hackathon_db</b>, using the exact queries from your <code>hackathon_queries.sql</code>. Part B tests are wrapped in a transaction that is always rolled back.</p>
      <div className="two">
        <div className="card"><h3>ER diagram</h3><a href="/ER_Diagram.png" target="_blank"><img src="/ER_Diagram.png" alt="ER diagram of the 13 tables" style={{ width: '100%' }} /></a></div>
        <div className="card"><h3>Project documents</h3>
          <ul className="plain"><li><a href="/docs/SQL_Queries_Q1-Q16_Explained.pdf">SQL Queries Q1-Q16 explained (PDF)</a></li><li><a href="/docs/Constraint_Tests_Outputs.pdf">Constraint tests s (PDF)</a></li></ul>
          <p>13 tables in 3NF with composite foreign keys, 6 triggers, 1 function, 2 procedures, 4 views and 3 roles.</p></div>
      </div>
      <h2 style={{ marginTop: 36 }}>Part A: queries Q1 to Q16</h2><div className="stackcards">{A.map(card)}</div>
      <h2 style={{ marginTop: 36 }}>Part B: constraint and trigger tests</h2><div className="stackcards">{T.map(card)}</div>
    </div>);
}
