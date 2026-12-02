import fs from 'fs';
import path from 'path';

// Reads db/hackathon_queries.sql and splits it into Q1..Q16 and T1..T8 blocks (single source of truth = your SQL file)
export function blocks() {
  const lines = fs.readFileSync(path.join(process.cwd(), 'db', 'hackathon_queries.sql'), 'utf8').split(/\r?\n/);
  const out = []; let cur = null;
  for (const l of lines) {
    const m = l.match(/^-- ([QT]\d+)\. (.*)$/);
    if (m) { cur = { id: m[1], title: m[2], raw: [] }; out.push(cur); continue; }
    if (cur && !/^-- (PART|-{5,})/.test(l) && !/^-- -+$/.test(l)) cur.raw.push(l);
  }
  return out.map((b) => {
    const sqlLines = b.raw.filter((l) => !l.trim().startsWith('--'));
    const sql = sqlLines.join('\n').trim();
    const stmts = sqlLines.map((l) => l.replace(/\s--\s.*$/, '')).join('\n').split(';').map((s) => s.trim()).filter(Boolean);
    return { id: b.id, title: b.title, sql, stmts, test: b.id[0] === 'T', writes: b.id === 'Q16' };
  });
}
