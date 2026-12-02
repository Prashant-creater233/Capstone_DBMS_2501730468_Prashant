import Link from 'next/link';
import { q, curEvent, ensureRanking, phase, fmt } from '../lib/db';
import { me } from '../lib/auth';
import { Chip } from '../components/Bits';

export default async function Home() {
  const u = await me(), ev = await curEvent(), _r = await ensureRanking(ev), ph = phase(ev);
  const [sum] = await q('SELECT * FROM v_event_summary WHERE event_id=?', [ev.event_id]);
  const board = await q('SELECT * FROM v_leaderboard WHERE event_name=?', [ev.event_name]);
  const ps = await q('SELECT * FROM problem_statement WHERE event_id=? ORDER BY ps_id', [ev.event_id]);
  const podium = [board[1], board[0], board[2]].filter(Boolean);
  const h = (r) => (r.rank === 1 ? 100 : r.rank === 2 ? 76 : 58);
  return (
    <>
      <section className="hero">
        <div>
          <span className={'status ' + ph.label.replace(/\W/g, '')}>{ph.label}</span>
          <h1>{ev.event_name}</h1>
          <p>{ev.mode} hackathon by the {ev.organizer}. Teams of {ev.min_team_size} to {ev.max_team_size}. Pick a problem, build it, and let the judges decide.</p>
          <div className="row">
            {!u && <><Link className="btn" href="/register">Create account</Link><Link className="btn alt" href="/login">Sign in</Link></>}
            {u?.role === 'participant' && <Link className="btn" href="/me">Open my team</Link>}
            {u?.role === 'judge' && <Link className="btn" href="/judge">Score projects</Link>}
            {u?.role === 'admin' && <Link className="btn" href="/admin">Open admin</Link>}
            <Link className="btn alt" href="/leaderboard">Full leaderboard</Link>
          </div>
        </div>
        <div className="board">
          <h3>Top teams</h3>
          {podium.length ? (
            <div className="podium">
              {podium.map((r) => (
                <div key={r.team_name} className={'pod r' + r.rank} style={{ height: h(r) + '%' }}>
                  <span className="medal">#{r.rank}</span><b>{r.team_name}</b><em>{r.total_score}</em>
                </div>))}
            </div>
          ) : <div className="locked"><p>Rankings appear here after the judges score the projects.</p></div>}
        </div>
      </section>

      <div className="stats">
        <div><b>{sum.participants}</b>participants</div><div><b>{sum.teams}</b>teams</div>
        <div><b>{sum.submissions}</b>submissions</div><div><b>{ps.length}</b>problem statements</div>
      </div>

      <section className="wrap">
        <h2>Schedule</h2>
        <ol className="timeline">
          <li className={ph.regOpen ? 'now' : 'past'}><b>{fmt(ev.registration_deadline)}</b>Registration closes</li>
          <li className={ph.label === 'Live now' ? 'now' : ph.label === 'Completed' ? 'past' : ''}><b>{fmt(ev.start_date)}</b>Hacking starts, submissions open</li>
          <li className={ph.label === 'Completed' ? 'past' : ''}><b>{fmt(ev.end_date)}</b>Submissions close, judging begins</li>
        </ol>
      </section>

      <section className="wrap">
        <h2>Problem statements</h2>
        <div className="grid">
          {ps.map((p) => (
            <article key={p.ps_id} className="card tilt">
              <div className="chips"><Chip domain={p.domain} /><span className={'diff ' + p.difficulty}>{p.difficulty}</span></div>
              <h3>{p.title}</h3><p>{p.description}</p>
            </article>))}
        </div>
      </section>
    </>
  );
}
