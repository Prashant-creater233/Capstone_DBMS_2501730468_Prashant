import { q, curEvent, fmt } from '../../lib/db';
import { Meter } from '../../components/Bits';

export default async function Teams() {
  const ev = await curEvent();
  const teams = await q(`SELECT t.team_id, t.team_name, t.created_on, fn_team_size(t.team_id) members,
    (SELECT COUNT(*) FROM submission s WHERE s.team_id=t.team_id) submitted FROM team t WHERE t.event_id=? ORDER BY t.team_name`, [ev.event_id]);
  const roster = await q('SELECT team_id, member, role, college FROM v_team_roster WHERE event_name=? ORDER BY team_id, role, member', [ev.event_name]);
  const free = await q(`SELECT p.full_name, p.college FROM registration r JOIN participant p ON p.participant_id=r.participant_id
    WHERE r.event_id=? AND NOT EXISTS (SELECT 1 FROM team_member tm WHERE tm.event_id=r.event_id AND tm.participant_id=r.participant_id)`, [ev.event_id]);
  const colleges = await q(`SELECT p.college, COUNT(DISTINCT r.participant_id) participants, COUNT(DISTINCT tm.team_id) teams
    FROM registration r JOIN participant p ON p.participant_id=r.participant_id
    LEFT JOIN team_member tm ON tm.event_id=r.event_id AND tm.participant_id=r.participant_id WHERE r.event_id=? GROUP BY p.college ORDER BY participants DESC, p.college`, [ev.event_id]);
  const top = Math.max(1, ...colleges.map((c) => c.participants));
  return (
    <div className="wrap">
      <h2>{ev.event_name}: teams</h2>
      <div className="grid">
        {teams.map((t) => (
          <article key={t.team_id} className="card">
            <div className="chips"><h3 style={{ margin: 0 }}>{t.team_name}</h3><span className={'diff ' + (t.submitted ? 'Easy' : 'Hard')}>{t.submitted ? 'Submitted' : 'Not submitted'}</span></div>
            <small>{t.members} of {ev.max_team_size} members. Formed {fmt(t.created_on)}</small>
            <Meter v={t.members} max={ev.max_team_size} label={`${t.members}/${ev.max_team_size}`} />
            <ul className="plain">{roster.filter((r) => r.team_id === t.team_id).map((r) => (
              <li key={r.member}>{r.member} <small>{r.college}</small> {r.role === 'Leader' && <span className="tag">Leader</span>}</li>))}</ul>
          </article>))}
        {!teams.length && <p>No teams yet for this event.</p>}
      </div>
      <div className="two" style={{ marginTop: 36 }}>
        <div className="card"><h3>Looking for a team ({free.length})</h3>
          <ul className="plain">{free.map((p) => <li key={p.full_name}>{p.full_name} <small>{p.college}</small></li>)}</ul>
          {!free.length && <p>Everyone registered is in a team.</p>}</div>
        <div className="card"><h3>Participation by college</h3>
          {colleges.map((c) => (<div key={c.college} className="barrow"><span>{c.college}</span><Meter v={c.participants} max={top} label={c.participants} /><b>{c.participants}</b><small>{c.teams} team{c.teams === 1 ? '' : 's'}</small></div>))}</div>
      </div>
    </div>);
}
