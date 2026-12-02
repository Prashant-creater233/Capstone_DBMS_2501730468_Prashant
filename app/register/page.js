import Link from 'next/link';
import { register } from '../actions';
import { Flash } from '../../components/Bits';

export default function Register({ searchParams }) {
  return (
    <div className="auth card">
      <h2>Create your account</h2><Flash sp={searchParams} />
      <form action={register} className="stack">
        <label>Full name<input name="name" required maxLength={80} /></label>
        <label>Email<input name="email" type="email" required /></label>
        <label>Phone (10 digits)<input name="phone" required pattern="[0-9]{10}" inputMode="numeric" title="Exactly 10 digits" /></label>
        <label>College<input name="college" required /></label>
        <label>City<input name="city" required /></label>
        <button>Create account</button>
      </form>
      <p>Already registered? <Link href="/login">Sign in</Link>.</p>
    </div>);
}
