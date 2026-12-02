import Link from 'next/link';
import { q, curEvent, fmt } from '../../lib/db';
import { need } from '../../lib/auth';
import { recompute, addProblem, addJudge, assignJudge } from '../actions';
import { Flash, Table } from '../../components/Bits';

export default async function Admin({ searchParams }) {
  await need('admin'); const ev = await curEvent();
  const [sum] = await q('SELECT * FROM v_event_summary WHERE event_id=?', [ev.event_id]);
  const [last] = await q('SELECT MAX(computed_at) t FROM result WHERE event_id=?', [ev.event_id]);
  const assigned = await q('SELECT j.judge_id, j.full_name, j.expertise, j.organization, (SELECT COUNT(*) FROM score s WHERE s.judge_id=j.judge_id AND s.event_id=ej.event_id) n FROM event_judge ej JOIN judge j ON j.judge_id=ej.judge_id WHERE ej.event_id=?', [ev.event_id]);
  const others = await q('SELECT judge_id, full_name FROM judge WHERE judge_id NOT IN (SELECT judge_id FROM event_judge WHERE event_id=?)', [ev.event_id]);
  const strict = await q('SELECT judge, ROUND(AVG(score_value),2) a, MIN(score_value) lo, MAX(score_value) hi FROM v_score_sheet WHERE event_name=? GROUP BY judge ORDER BY a', [ev.event_name]);
  const audit = await q(`SELECT a.changed_at, t.team_name, j.full_name, c.criteria_name, a.old_value, a.new_value FROM score_audit a
    JOIN score s ON s.score_id=a.score_id JOIN submission sb ON sb.submission_id=s.submission_id JOIN team t ON t.team_id=sb.team_id
    JOIN judge j ON j.judge_id=s.judge_id JOIN criteria c ON c.criteria_id=s.criteria_id ORDER BY a.audit_id DESC LIMIT 15`);
  return (
    <div className="wrap">
      <h2>Admin: {ev.event_name}</h2><Flash sp={searchParams} />
      <div className="stats" style={{ padding: 0 }}>
        <div><b>{sum.participants}</b>participants</div><div><b>{sum.teams}</b>teams</div><div><b>{sum.submissions}</b>submissions</div><div><b>{assigned.length}</b>judges</div></div>
      <div className="card" style={{ margin: '16px 0 28px' }}>
        <h3>Rankings</h3><p>{last?.t ? `Last computed ${last.t}.` : 'Not computed yet.'} This calls the stored procedure sp_compute_rankings.</p>
        <form action={recompute} style={{ display: 'inline' }}><button>Recompute rankings</button></form>{' '}
        <Link className="btn alt" href="/reports">Open reports</Link></div>
      <div className="two">
        <div className="card"><h3>Add problem statement</h3>
          <form action={addProblem} className="stack">
            <label>Title<input name="title" required maxLength={120} /></label>
            <label>Domain<select name="domain">{['AI/ML', 'Web', 'Mobile', 'IoT', 'Cybersecurity', 'HealthTech', 'FinTech'].map((d) => <option key={d}>{d}</option>)}</select></label>
            <label>Difficulty<select name="difficulty">{['Easy', 'Medium', 'Hard'].map((d) => <option key={d}>{d}</option>)}</select></label>
            <label>Description<textarea name="description" rows={3} required /></label><button>Add problem</button></form></div>
        <div className="card"><h3>Judges for this event</h3>
          <ul className="plain">{assigned.map((j) => <li key={j.judge_id}>{j.full_name} <small>{j.expertise}, {j.organization}. {j.n} scores given</small></li>)}</ul>
          {others.length > 0 && <form action={assignJudge} className="stack"><label>Assign an existing judge<select name="judge">{others.map((j) => <option key={j.judge_id} value={j.judge_id}>{j.full_name}</option>)}</select></label><button>Assign to event</button></form>}
          <details style={{ marginTop: 14 }}><summary><b>Register a new judge</b></summary>
            <form action={addJudge} className="stack" style={{ marginTop: 10 }}>
              <label>Name<input name="name" required /></label><label>Email<input name="email" type="email" required /></label>
              <label>Expertise<input name="expertise" required /></label><label>Organization<input name="org" required /></label><button>Add judge</button></form></details></div>
      </div>
      <h3 style={{ marginTop: 32 }}>Judge strictness</h3>
      <Table head={['Judge', 'Average given', 'Lowest', 'Highest']} rows={strict.map((r) => [r.judge, r.a, r.lo, r.hi])} />
      <h3 style={{ marginTop: 32 }}>Score audit log (filled by trigger trg_score_audit)</h3>
      <Table head={['Changed at', 'Team', 'Judge', 'Criterion', 'Old', 'New']} rows={audit.map((r) => Object.values(r))} />
    </div>);
}
