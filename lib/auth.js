import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import crypto from 'crypto';
import { q } from './db';

const sig = (v) => crypto.createHmac('sha256', process.env.SECRET || 'dev-secret-change-me').update(v).digest('hex').slice(0, 24);
export const setSession = (role, id) => cookies().set('sid', `${role}:${id}.${sig(role + ':' + id)}`, { httpOnly: true, path: '/', maxAge: 86400 });
export const clearSession = () => cookies().delete('sid');

export async function me() {
  const v = cookies().get('sid')?.value;
  if (!v) return null;
  const [data, s] = v.split('.');
  if (!s || sig(data) !== s) return null;
  const [role, id] = data.split(':');
  if (role === 'admin') return { role, id: 0, name: 'Admin' };
  const sql = role === 'judge' ? 'SELECT judge_id id, full_name name, email FROM judge WHERE judge_id=?' : 'SELECT participant_id id, full_name name, email FROM participant WHERE participant_id=?';
  const [u] = await q(sql, [+id]);
  return u ? { role, ...u } : null;
}
export async function need(role) {
  const u = await me();
  if (!u) redirect('/login');
  if (role && u.role !== role) redirect('/');
  return u;
}
