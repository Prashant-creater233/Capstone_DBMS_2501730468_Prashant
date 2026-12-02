import { all, one } from '../../lib/db';
import { need, myTeam } from '../../lib/auth';
import { createTeam, joinTeam, chooseProblem, submitProject } from '../actions';

export default function Dashboard({ searchParams }) {
  const u = need('participant');
  const t = myTeam(u.id);
  const err = searchParams.e && <div className="err">{searchParams.e}</div>;
  if (!t) return (
    <div className="wrap">
      <h2>Get into a team</h2>{err}
      <div className="two">
        <div className="card"><h3>Start a team</h3>
          <form action={createTeam} className="stack"><label>Team name<input name="name" required /></label><button>Create team</button></form></div>
        <div className="card"><h3>Join with a code</h3>
          <form action={joinTeam} className="stack"><label>Join code<input name="code" required maxLength={8} /></label><button>Join team</button></form></div>
      </div>
    </div>);
  const members = all('SELECT u.name,u.college,u.id FROM team_members m JOIN users u ON u.id=m.user_id WHERE m.team_id=?', t.id);
  const problems = all('SELECT id,title FROM problems');
  const sub = one('SELECT * FROM submissions WHERE team_id=?', t.id);
  const lead = t.leader_id === u.id;
  const judged = sub ? one('SELECT COUNT(DISTINCT judge_id) n FROM scores WHERE submission_id=?', sub.id).n : 0;
  return (
    <div className="wrap">
      <h2>{t.name}</h2>{err}
      <div className="two">
        <div className="card">
          <h3>Team</h3>
          <p>Share this code so teammates can join (max 4): <span className="code">{t.code}</span></p>
          <ul>{members.map((m) => <li key={m.id}>{m.name} ({m.college}){m.id === t.leader_id && ' - leader'}</li>)}</ul>
          <h3 style={{ marginTop: 20 }}>Problem statement</h3>
          {lead ? (
            <form action={chooseProblem} className="stack">
              <select name="problem" defaultValue={t.problem_id || ''}><option value="">Choose one</option>{problems.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
              <button>Save problem</button>
            </form>) : <p>{problems.find((p) => p.id === t.problem_id)?.title || 'The leader has not chosen one yet.'}</p>}
        </div>
        <div className="card">
          <h3>{sub ? 'Your submission' : 'Submit your project'}</h3>
          {sub && <p>Last saved {sub.submitted_at} UTC. Scored by {judged} judge{judged === 1 ? '' : 's'}. You can edit until the organizers close scoring.</p>}
          <form action={submitProject} className="stack">
            <label>Project title<input name="title" defaultValue={sub?.title} required /></label>
            <label>GitHub repository URL<input name="repo" type="url" defaultValue={sub?.repo_url} required /></label>
            <label>Demo link<input name="demo" type="url" defaultValue={sub?.demo_url} /></label>
            <label>What does it do?<textarea name="summary" rows={4} defaultValue={sub?.summary} required /></label>
            <button>{sub ? 'Update submission' : 'Submit project'}</button>
          </form>
        </div>
      </div>
    </div>);
}
