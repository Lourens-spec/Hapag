# Hapag with Supabase sign-in

Run supabase/Hapag-Security-Starter.sql in a new Supabase project. In Authentication,
create the two test users, then use their user IDs in the role assignment
statement at the bottom of the SQL. Run that assignment after replacing the
sample IDs. Enable email sign-ups to use the Create an account button. For each approved user, assign Staff explicitly.

Put the project URL and publishable key in src/supabase/supabase-config.js. Use the email
addresses and passwords of your own test users on the sign-in page.

Double-click index.html to open Hapag. After editing the React source, run npm run build and reopen index.html.

Supabase verifies credentials and determines the assigned role. Once accounts
are assigned roles, run supabase/Hapag-Shared-Orders.sql. It seeds the shared menu
and adds the customer order table and order function. Run the starter SQL first
if the Hapag tables do not exist.

Staff see Customer orders, which refreshes every five seconds. Customer and
Admin orders use the shared menu. Old browser-only menu edits and orders are
not imported. Account lockout and login auditing are separate features.

For an existing Supabase project, run supabase/Hapag-Staff-Menu.sql to transfer
menu editing from Admin to Staff. The starter SQL already includes the Staff
policy for new projects. Staff menu edits still appear in Admin's audit log.

## Five-attempt lockout

1. Run supabase/Hapag-Account-Lockout.sql in the project SQL Editor.
2. In Authentication → Auth Hooks, select hapag_block_locked_tokens as the
   Postgres Custom Access Token hook. If the project already uses that hook
   for another purpose, merge the checks before replacing the existing hook.
3. Deploy supabase/functions/hapag-login/index.ts as the hapag-login Edge
   Function. Turn off gateway JWT verification for this pre-login function.
   The function uses Supabase's server-only environment variables.
4. Set useLoginLockout to true in src/supabase/supabase-config.js and run
   npm run build. Test with a disposable account.

The fifth consecutive failed password submitted through Hapag locks that
account for 15 minutes. A successful Hapag sign-in resets the counter. The
token hook also rejects new tokens for locked accounts. Wrong passwords sent
directly to the Supabase Auth endpoint do not increment Hapag's counter.
