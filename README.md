# HackDesk: Online Competition and Hackathon Management System

DBMS Capstone #40. Next.js 14 website on top of the project's own MySQL database `hackathon_db`
(13 tables, 6 triggers, 1 function, 2 procedures, 4 views). Group: Prashant Kanwal (2501730468), Yash Dagar (2501730474), Kunal Chauhan (2501730423).

## Run
1. Database: if you already ran `hackathon_schema_data.sql` in MySQL Workbench, skip this. Otherwise `npm run db:setup` (after step 2).
2. Copy `.env.local.example` to `.env.local` and put your MySQL password.
3. `npm install` then `npm run dev`, open http://localhost:3000

## Logins (no password column in the schema, so email is the login)
- Participant: aarav.sharma@example.com (or any participant email)
- Judge: neha.k@example.org, sandeep.r@example.com style emails from the judge table
- Admin: password `admin123` (set ADMIN_PASSWORD in .env.local)

## What uses which database object
- sp_create_team: "Start a team" | sp_compute_rankings: after every judge save and on the Admin page
- fn_team_size: team cards and "teams with free slots" | v_leaderboard, v_score_sheet, v_team_roster, v_event_summary: home, leaderboard, reports
- trg_registration_deadline, trg_team_size, trg_submission_window, trg_score_range_*: errors shown on the pages | trg_score_audit: Admin audit log
- SQL Lab page runs Q1-Q16 and T1-T8 straight from db/hackathon_queries.sql
