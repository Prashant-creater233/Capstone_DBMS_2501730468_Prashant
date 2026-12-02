'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { cookies, headers } from 'next/headers';
import { q, curEvent } from '../lib/db';
import { setSession, clearSession, need } from '../lib/auth';

const s = (f, k) => String(f.get(k) || '').trim();
const fail = (path, e) => redirect(`${path}?e=${encodeURIComponent(e.sqlMessage || e.message)}`);
const done = (path, m) => { revalidatePath('/', 'layout'); redirect(`${path}?ok=${encodeURIComponent(m)}`); };

export async function register(f) {
  let id;
  try {
    id = (await q('INSERT INTO participant(full_name,email,phone,college,city) VALUES(?,?,?,?,?)',
      [s(f, 'name'), s(f, 'email').toLowerCase(), s(f, 'phone'), s(f, 'college'), s(f, 'city')])).insertId;
  } catch (e) { return fail('/register', e); }
  setSession('participant', id);
  redirect('/me?ok=Account created. Register for an event to get started.');
}
export async function login(f) {
  const role = s(f, 'role'), email = s(f, 'email').toLowerCase();
  if (role === 'admin') {
    if (s(f, 'password') !== (process.env.ADMIN_PASSWORD || 'admin123')) return fail('/login', { message: 'Wrong admin password' });
    setSession('admin', 0); redirect('/admin');
  }
  const [u] = role === 'judge' ? await q('SELECT judge_id id FROM judge WHERE email=?', [email]) : await q('SELECT participant_id id FROM participant WHERE email=?', [email]);
  if (!u) return fail('/login', { message: `No ${role} found with that email` });
  setSession(role, u.id);
  redirect(role === 'judge' ? '/judge' : '/me');
}
export async function logout() { clearSession(); redirect('/'); }
export async function setEvent(f) {
  cookies().set('ev', s(f, 'e'), { path: '/' });
  const ref = headers().get('referer');
  redirect(ref ? new URL(ref).pathname : '/');
}

export async function registerEvent() {
  const u = await need('participant'), ev = await curEvent();
  try { await q('INSERT INTO registration(event_id,participant_id,registered_on) VALUES(?,?,CURDATE())', [ev.event_id, u.id]); }
  catch (e) { return fail('/me', e); }
  done('/me', `Registered for ${ev.event_name}`);
}
export async function createTeam(f) {
  const u = await need('participant'), ev = await curEvent();
  try { await q('CALL sp_create_team(?,?,?,CURDATE(),@new_team)', [ev.event_id, s(f, 'name'), u.id]); }
  catch (e) { return fail('/me', e); }
  done('/me', 'Team created. You are the leader.');
}
export async function joinTeam(f) {
  const u = await need('participant'), ev = await curEvent();
  try { await q('INSERT INTO team_member(team_id,event_id,participant_id,joined_on) VALUES(?,?,?,CURDATE())', [+s(f, 'team'), ev.event_id, u.id]); }
  catch (e) { return fail('/me', e); }
  done('/me', 'You joined the team.');
}
export async function saveSubmission(f) {
  const u = await need('participant'), ev = await curEvent();
  const [t] = await q('SELECT team_id FROM team_member WHERE event_id=? AND participant_id=?', [ev.event_id, u.id]);
  if (!t) return fail('/me', { message: 'Join a team first' });
  try {
    const [old] = await q('SELECT submission_id FROM submission WHERE team_id=?', [t.team_id]);
    if (old) await q('UPDATE submission SET ps_id=?, repo_url=?, demo_url=? WHERE team_id=?', [+s(f, 'ps'), s(f, 'repo'), s(f, 'demo') || null, t.team_id]);
    else await q('INSERT INTO submission(team_id,event_id,ps_id,repo_url,demo_url,submitted_at) VALUES(?,?,?,?,?,NOW())', [t.team_id, ev.event_id, +s(f, 'ps'), s(f, 'repo'), s(f, 'demo') || null]);
  } catch (e) { return fail('/me', e); }
  done('/me', 'Submission saved.');
}

export async function saveScores(f) {
  const u = await need('judge'), ev = await curEvent(), sid = +s(f, 'sid');
  try {
    for (const c of await q('SELECT criteria_id FROM criteria WHERE event_id=?', [ev.event_id]))
      await q(`INSERT INTO score(submission_id,event_id,judge_id,criteria_id,score_value,scored_at) VALUES(?,?,?,?,?,NOW())
               ON DUPLICATE KEY UPDATE score_value=VALUES(score_value), scored_at=NOW()`, [sid, ev.event_id, u.id, c.criteria_id, parseFloat(s(f, 'c' + c.criteria_id)) || 0]);
    await q('CALL sp_compute_rankings(?)', [ev.event_id]);   // ranking is recomputed automatically after every scoring
  } catch (e) { return fail('/judge', e); }
  done('/judge', 'Scores saved and rankings updated.');
}

export async function recompute() {
  await need('admin'); const ev = await curEvent();
  try { await q('CALL sp_compute_rankings(?)', [ev.event_id]); } catch (e) { return fail('/admin', e); }
  done('/admin', 'Rankings recomputed.');
}
export async function addProblem(f) {
  await need('admin'); const ev = await curEvent();
  try { await q('INSERT INTO problem_statement(event_id,title,domain,difficulty,description) VALUES(?,?,?,?,?)', [ev.event_id, s(f, 'title'), s(f, 'domain'), s(f, 'difficulty'), s(f, 'description')]); }
  catch (e) { return fail('/admin', e); }
  done('/admin', 'Problem statement added.');
}
export async function addJudge(f) {
  await need('admin');
  try { await q('INSERT INTO judge(full_name,email,expertise,organization) VALUES(?,?,?,?)', [s(f, 'name'), s(f, 'email').toLowerCase(), s(f, 'expertise'), s(f, 'org')]); }
  catch (e) { return fail('/admin', e); }
  done('/admin', 'Judge added.');
}
export async function assignJudge(f) {
  await need('admin'); const ev = await curEvent();
  try { await q('INSERT INTO event_judge(event_id,judge_id) VALUES(?,?)', [ev.event_id, +s(f, 'judge')]); }
  catch (e) { return fail('/admin', e); }
  done('/admin', 'Judge assigned to this event.');
}
