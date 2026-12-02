import { q, curEvent } from '../../lib/db';
import { need } from '../../lib/auth';
import { saveScores } from '../actions';
import { Flash, Chip } from '../../components/Bits';

export default async function Judge({ searchParams }) {
  const u = await need('judge'), ev = await curEvent();
  const [asg] = await q('SELECT 1 a FROM event_judge WHERE event_id=? AND judge_id=?', [ev.event_id, u.id]);
  if (!asg) return <div className="wrap"><h2>Score projects</h2><Flash sp={searchParams} /><p>You are not assigned to {ev.event_name}. Use the event picker at the top to switch, or ask the organizer to assign you.</p></div>;
  const crit = await q('SELECT * FROM criteria WHERE event_id=? ORDER BY criteria_id', [ev.event_id]);
  const subs = await q(`SELECT s.submission_id, t.team_name, ps.title, ps.domain, s.repo_url, s.demo_url FROM submission s
    JOIN team t ON t.team_id=s.team_id JOIN problem_statement ps ON ps.ps_id=s.ps_id WHERE s.event_id=? ORDER BY t.team_name`, [ev.event_id]);
  const mine = Object.fromEntries((await q('SELECT submission_id a, criteria_id b, score_value v FROM score WHERE judge_id=? AND event_id=?', [u.id, ev.event_id])).map((r) => [`${r.a}-${r.b}`, r.v]));
  return (
    <div className="wrap">
      <h2>Score projects</h2><p>{ev.event_name}. Enter a score for every criterion (0 up to its maximum). Saving again updates your scores and the change is logged in the audit table. Rankings recompute automatically.</p>
      <Flash sp={searchParams} />
      {!subs.length && <p>No submissions yet.</p>}
      <div className="grid wide">
        {subs.map((s) => {
          const scored = crit.every((c) => mine[`${s.submission_id}-${c.criteria_id}`] !== undefined);
          return (
            <article className="card" key={s.submission_id}>
              <div className="chips"><Chip domain={s.domain} /><span className={'diff ' + (scored ? 'Easy' : 'Medium')}>{scored ? 'Scored' : 'Pending'}</span></div>
              <h3>{s.team_name}</h3><p>{s.title}</p>
              <p><a href={s.repo_url} target="_blank" rel="noreferrer">Repository</a>{s.demo_url && <> | <a href={s.demo_url} target="_blank" rel="noreferrer">Demo</a></>}</p>
              <form action={saveScores} className="stack"><input type="hidden" name="sid" value={s.submission_id} />
                <div className="scorebox">{crit.map((c) => (
                  <label key={c.criteria_id}>{c.criteria_name} ({c.weight_percent}%)
                    <input name={'c' + c.criteria_id} type="number" min="0" max={c.max_score} step="0.5" required defaultValue={mine[`${s.submission_id}-${c.criteria_id}`]} /></label>))}</div>
                <button>Save scores</button></form>
            </article>); })}
      </div>
    </div>);
}
