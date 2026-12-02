import { q, curEvent, ensureRanking } from '../../lib/db';
import { Table, Meter } from '../../components/Bits';

export default async function Leaderboard() {
  const ev = await curEvent(); await ensureRanking(ev);
  const board = await q('SELECT * FROM v_leaderboard WHERE event_name=?', [ev.event_name]);
  const avg = await q(`SELECT team_name, criteria_name, ROUND(AVG(score_value),2) a, max_score m FROM v_score_sheet WHERE event_name=? GROUP BY team_name, criteria_name, max_score`, [ev.event_name]);
  const crit = await q('SELECT criteria_name, weight_percent FROM criteria WHERE event_id=? ORDER BY criteria_id', [ev.event_id]);
  const ties = await q(`SELECT t.team_name, r.total_score, RANK() OVER (ORDER BY r.total_score DESC) rk, DENSE_RANK() OVER (ORDER BY r.total_score DESC) dr,
    ROW_NUMBER() OVER (ORDER BY r.total_score DESC, t.team_name) rn FROM result r JOIN submission s ON s.submission_id=r.submission_id JOIN team t ON t.team_id=s.team_id WHERE r.event_id=?`, [ev.event_id]);
  const get = (t, c) => avg.find((x) => x.team_name === t && x.criteria_name === c);
  return (
    <div className="wrap">
      <h2>{ev.event_name}: leaderboard</h2>
      <p>Final score = for each criterion, the average of all judges divided by the maximum score, times its weight. The total is out of 100. Teams with equal totals share a rank.</p>
      {board.length ? (
        <div className="stackcards">
          {board.map((r) => (
            <div key={r.team_name} className={'rowcard r' + Math.min(r.rank, 4)}>
              <span className="rk">#{r.rank}</span>
              <div className="who"><b>{r.team_name}</b><small>{r.problem_statement}</small>
                <div className="crit">{crit.map((c) => { const a = get(r.team_name, c.criteria_name); return (
                  <div key={c.criteria_name}><small>{c.criteria_name} ({c.weight_percent}%)</small><Meter v={a?.a || 0} max={a?.m || 10} label={`${a?.a} / ${a?.m}`} /></div>); })}</div></div>
              <div className="pts"><b>{r.total_score}</b><small>of 100</small></div>
            </div>))}
        </div>
      ) : <p>Rankings are not available yet for this event.</p>}
      {ties.length > 0 && <details className="card" style={{ marginTop: 28 }}><summary><b>RANK vs DENSE_RANK vs ROW_NUMBER</b></summary>
        <Table head={['Team', 'Score', 'RANK', 'DENSE_RANK', 'ROW_NUMBER']} rows={ties.map((t) => [t.team_name, t.total_score, t.rk, t.dr, t.rn])} /></details>}
    </div>);
}
