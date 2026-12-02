import mysql from 'mysql2/promise';
import { cookies } from 'next/headers';

export const pool = (globalThis.__pool ||= mysql.createPool({
  host: process.env.MYSQL_HOST || 'localhost', port: +(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'root', password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'hackathon_db',
  dateStrings: true, decimalNumbers: true, connectionLimit: 8,
}));
export const q = async (sql, p = []) => (await pool.query(sql, p))[0];
export const events = () => q('SELECT event_id, event_name FROM event ORDER BY event_id');
export async function curEvent() {
  const id = +cookies().get('ev')?.value || 1;
  return (await q('SELECT * FROM event WHERE event_id=?', [id]))[0] || (await q('SELECT * FROM event ORDER BY event_id LIMIT 1'))[0];
}
export function phase(ev) {
  const t = new Date().toISOString().slice(0, 10);
  return { regOpen: t <= ev.registration_deadline, subOpen: t >= ev.start_date && t <= ev.end_date,
    label: t < ev.start_date ? 'Upcoming' : t <= ev.end_date ? 'Live now' : 'Completed' };
}
export const fmt = (s) => s ? new Date(String(s).slice(0, 10) + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export async function report(r, ev) {
  const n = ev.event_name, id = ev.event_id;
  const rows = (x) => x.map(Object.values);
  if (r === 'teams') return { title: 'Team rosters', head: ['Team', 'Member', 'Role', 'College'],
    rows: rows(await q('SELECT team_name, member, role, college FROM v_team_roster WHERE event_name=? ORDER BY team_id, role, member', [n])) };
  if (r === 'scores') return { title: 'Judge score sheet', head: ['Team', 'Judge', 'Criterion', 'Score', 'Max'],
    rows: rows(await q('SELECT team_name, judge, criteria_name, score_value, max_score FROM v_score_sheet WHERE event_name=? ORDER BY team_name, judge, criteria_name', [n])) };
  if (r === 'results') return { title: 'Final result report', head: ['Rank', 'Team', 'Problem statement', 'Total score'],
    rows: rows(await q('SELECT `rank`, team_name, problem_statement, total_score FROM v_leaderboard WHERE event_name=?', [n])) };
  return { title: 'Participant list', head: ['Name', 'Email', 'Phone', 'College', 'City', 'Registered', 'Team'],
    rows: rows(await q(`SELECT p.full_name, p.email, p.phone, p.college, p.city, r.registered_on, COALESCE(t.team_name,'No team yet')
      FROM registration r JOIN participant p ON p.participant_id=r.participant_id
      LEFT JOIN team_member tm ON tm.event_id=r.event_id AND tm.participant_id=r.participant_id
      LEFT JOIN team t ON t.team_id=tm.team_id WHERE r.event_id=? AND r.status='Registered' ORDER BY p.full_name`, [id])) };
}

// Sample data has scores but an empty result table until sp_compute_rankings runs. Compute once automatically.
export async function ensureRanking(ev) {
  const [r] = await q('SELECT (SELECT COUNT(*) FROM result WHERE event_id=?) r, (SELECT COUNT(*) FROM score WHERE event_id=?) s', [ev.event_id, ev.event_id]);
  if (!r.r && r.s) await q('CALL sp_compute_rankings(?)', [ev.event_id]);
}
