# Hapag

Hapag is a web-based counter system for a small carinderia (eatery). Staff manage the menu and stock, customers place orders, and the admin manages user roles and reviews security activity through an audit log. Built with React and Supabase.

## Project structure
- `src/src.jsx` starts the React app.
- `src/pages/` has the sign-in, signup, counter, menu, order history, and audit log screens.
- `src/CounterApp.jsx` and `src/orders.js` handle the menu, cart, and orders.
- `src/supabase/` has the sign-in, signup, and project settings.
- `supabase/` has the database setup SQL.
- `scripts/` has the build script.

## Features
- Secure login (Supabase Auth, salted bcrypt hashes)
- Password rules and lockout (5 failed attempts = 15-minute lock)
- Roles: Admin, Staff, Customer (enforced server-side with Row Level Security)
- Audit log (logins, menu changes, role changes, failed logins, lockouts)
- Intrusion alert (banner on the Admin Audit log after suspicious events)

## Requirements
- Node.js (LTS)
- A Supabase project

## Setup
1. Clone the repo and open the folder.
2. `npm install`
3. Put your Supabase URL and publishable key in the Supabase config file (`src/supabase/`).
4. In the Supabase SQL Editor, run the files in `supabase/` in this order:
   1. [paste order from `dir supabase`]
5. Deploy the `hapag-login` Edge Function.
6. In Authentication → Hooks, register `hapag_block_locked_tokens` as the Custom Access Token hook.
7. `npm run build`
8. `npm start`, then open the address shown in the terminal.

More account setup details are in `docs/README-SUPABASE.md`. Menu, order, and account data are stored in Supabase.

## Test accounts (fake data only)
| Role  | Email            | Password         |
|-------|------------------|------------------|
| Admin | admin@hapag.test | Admin12345678_   |
| Staff | staff@hapag.test | Staff12345678_   |
| Customer | customer@hapag.test | Customer12345678_   |

## Known limitations
- Wrong passwords sent directly to Supabase's Auth endpoint are not counted toward lockout.
- Failed logins for emails that don't exist are not logged.