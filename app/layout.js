import './globals.css';
import Link from 'next/link';
import { me } from '../lib/auth';
import { events, curEvent } from '../lib/db';
import { logout, setEvent } from './actions';
import EventPicker from '../components/EventPicker';

export const metadata = { title: 'HackDesk | Online Competition and Hackathon Management System', description: 'Teams, problem statements, submissions, judging and automatic rankings.' };

export default async function Layout({ children }) {
  const u = await me(), evs = await events(), ev = await curEvent();
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;800&family=Instrument+Sans:wght@400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body>
        <header className="nav">
          <Link href="/" className="logo">HackDesk</Link>
          <nav>
            <Link href="/leaderboard">Leaderboard</Link><Link href="/teams">Teams</Link><Link href="/lab">SQL Lab</Link>
            {u?.role === 'participant' && <Link href="/me">My team</Link>}
            {u?.role === 'judge' && <Link href="/judge">Score projects</Link>}
            {u?.role === 'admin' && <><Link href="/admin">Admin</Link><Link href="/reports">Reports</Link></>}
          </nav>
          <div className="navr">
            <EventPicker events={evs} current={ev.event_id} action={setEvent} />
            {u ? <form action={logout}><button className="ghost">Sign out ({u.name.split(' ')[0]})</button></form>
               : <><Link href="/login">Sign in</Link><Link href="/register" className="btn sm">Join</Link></>}
          </div>
        </header>
        <main>{children}</main>
        <footer>
          DBMS Capstone #40: Online Competition and Hackathon Management System (MySQL, hackathon_db). Prashant Kanwal (2501730468), Yash Dagar (2501730474), Kunal Chauhan (2501730423). B.Tech CSE AIML, Section G.
        </footer>
      </body>
    </html>
  );
}
