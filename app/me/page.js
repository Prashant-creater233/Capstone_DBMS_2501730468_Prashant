import { q, curEvent, ensureRanking, phase, fmt } from '../../lib/db';
import { need } from '../../lib/auth';
import { registerEvent, createTeam, joinTeam, saveSubmission } from '../actions';
import { Flash, Meter } from '../../components/Bits';

export default async function Me({ searchParams }) {
  const u = await need('participant'), ev = await curEvent(), _r = await ensureRanking(ev), ph = phase(ev);
  const [reg] = await q('SELECT * FROM registration WHERE event_id=? AND participant_id=?', [ev.event_id, u.id]);
  const [team] = await q('SELECT t.* FROM team t JOIN team_member tm ON tm.team_id=t.team_id WHERE tm.event_id=? AND tm.participant_id=?', [ev.event_id, u.id]);
  let body;
  if (!reg) {
    body = (
      <div className="card"><h3>Register for {ev.event_name}</h3>
        <p>{ph.regOpen ? `Registration is open until ${fmt(ev.registration_deadline)}.` : `Registration closed on ${fmt(ev.registration_deadline)}. The database trigger rejects late registrations.`}</p>
        <form action={registerEvent}><button disabled={!ph.regOpen}>Register now</button></form></div>);
  } else if (!team) {
    const open = await q('SELECT * FROM (SELECT t.team_id, t.team_name, fn_team_size(t.team_id) m FROM team t WHERE t.event_id=?) x WHERE m < ?', [ev.event_id, ev.max_team_size]);
    body = (
      <div className="two">
        <div className="card"><h3>Start a team</h3><p>You become the leader. Teams have {ev.min_team_size} to {ev.max_team_size} members.</p>
          <form action={createTeam} className="stack"><label>Team name<input name="name" required maxLength={60} /></label><button>Create team</button></form></div>
        <div className="card"><h3>Join a team</h3>
          {open.length ? <form action={joinTeam} className="stack"><label>Teams with free slots
            <select name="team">{open.map((t) => <option key={t.team_id} value={t.team_id}>{t.team_name} ({t.m}/{ev.max_team_size})</option>)}</select></label><button>Join team</button></form>
            : <p>No team has a free slot right now.</p>}</div>
      </div>);
  } else {
    const members = await q('SELECT member, role, college FROM v_team_roster WHERE team_id=? ORDER BY role, member', [team.team_id]);
    const ps = await q('SELECT ps_id, title, domain FROM problem_statement WHERE event_id=?', [ev.event_id]);
    const [sub] = await q('SELECT * FROM submission WHERE team_id=?', [team.team_id]);
    const [rk] = await q('SELECT `rank`, total_score FROM v_leaderboard WHERE event_name=? AND team_name=?', [ev.event_name, team.team_name]);
    body = (
      <div className="two">
        <div className="card"><h3>{team.team_name}</h3>
          <small>{members.length} of {ev.max_team_size} members</small><Meter v={members.length} max={ev.max_team_size} label="" />
          <ul className="plain">{members.map((m) => <li key={m.member}>{m.member} <small>{m.college}</small> {m.role === 'Leader' && <span className="tag">Leader</span>}</li>)}</ul>
          {rk && <p className="bigrank">Rank <b>#{rk.rank}</b> with {rk.total_score} points</p>}</div>
        <div className="card"><h3>{sub ? 'Your submission' : 'Submit your project'}</h3>
          <p>{ph.subOpen ? `Submissions are open until ${fmt(ev.end_date)}.` : `Submissions open ${fmt(ev.start_date)} and close ${fmt(ev.end_date)}.`}</p>
          <form action={saveSubmission} className="stack">
            <label>Problem statement<select name="ps" defaultValue={sub?.ps_id}>{ps.map((p) => <option key={p.ps_id} value={p.ps_id}>{p.title} ({p.domain})</option>)}</select></label>
            <label>GitHub repository URL<input name="repo" type="url" required defaultValue={sub?.repo_url} /></label>
            <label>Demo link (optional)<input name="demo" type="url" defaultValue={sub?.demo_url || ''} /></label>
            <button disabled={!sub && !ph.subOpen}>{sub ? 'Update submission' : 'Submit project'}</button>
          </form>
          {sub && <small>Submitted {sub.submitted_at}</small>}</div>
      </div>);
  }
  return <div className="wrap"><h2>{u.name}</h2><p>{ev.event_name}</p><Flash sp={searchParams} />{body}</div>;
}
