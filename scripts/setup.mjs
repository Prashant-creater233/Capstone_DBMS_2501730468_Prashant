
// Runs db/hackathon_schema_data.sql
import 'dotenv/config';
import mysql from 'mysql2/promise';
import fs from 'fs';

const conn = await mysql.createConnection({
  host: process.env.MYSQL_HOST || 'localhost',
  port: +(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || '',
  database: process.env.MYSQL_DATABASE || 'hackathon_db',
  ssl: undefined,
  allowPublicKeyRetrieval: true
});

let delim = ';';
let buf = '';
let n = 0;

try {
  for (const raw of fs.readFileSync('db/hackathon_schema_data.sql', 'utf8').split(/\r?\n/)) {
    const line = raw.trim();

    if (!buf && (line === '' || line.startsWith('--'))) continue;

    if (!buf && /^DELIMITER\s+/i.test(line)) {
      delim = line.split(/\s+/)[1];
      continue;
    }

    buf += raw + '\n';

    if (line.endsWith(delim)) {
      const st = buf.trim().slice(0, -delim.length).trim();
      buf = '';

      if (!st) continue;

      try {
        await conn.query(st);
        n++;
      } catch (e) {
        if (/^(CREATE ROLE|GRANT)/i.test(st)) {
          console.warn('Skipped (needs privileges):', st.slice(0, 40));
        } else {
          throw e;
        }
      }
    }
  }

  console.log(`Done: ${n} statements executed. Database hackathon_db is ready.`);
} catch (error) {
  console.error('Database setup failed:', error.message);
} finally {
  await conn.end();
}
