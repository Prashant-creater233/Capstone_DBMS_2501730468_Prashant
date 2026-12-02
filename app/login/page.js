import Link from 'next/link';
import { login } from '../actions';
import { Flash } from '../../components/Bits';

export default function Login({ searchParams }) {
  return (
    <div className="wrap">
      <h2>Sign in</h2><Flash sp={searchParams} />
      <p>Participants and judges sign in with the email stored in the database. There is no password because the project schema has no password column.</p>
      <div className="grid">
        <form action={login} className="card stack"><input type="hidden" name="role" value="participant" /><h3>Participant</h3>
          <label>Email<input name="email" type="email" required placeholder="aarav.sharma@example.com" /></label><button>Sign in as participant</button></form>
        <form action={login} className="card stack"><input type="hidden" name="role" value="judge" /><h3>Judge</h3>
          <label>Email<input name="email" type="email" required placeholder="neha.k@example.org" /></label><button>Sign in as judge</button></form>
        <form action={login} className="card stack"><input type="hidden" name="role" value="admin" /><h3>Organizer</h3>
          <label>Admin password<input name="password" type="password" required placeholder="admin123" /></label><button>Sign in as admin</button></form>
      </div>
      <p>New participant? <Link href="/register">Create an account</Link>.</p>
    </div>);
}
