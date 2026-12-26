# UltimateWeb, Stage 1

## Architecture
Static single-page app on Firebase Hosting; Firebase Auth and Realtime Database.
`app.js` routing, search; `tools.js` tools; `auth.js` accounts; `database.rules.json` permissions.

## Database
- `users/{uid}/profile`: displayName, username, country, photoURL (owner writes)
- `users/{uid}/favorites/{tool}`: true
- `users/{uid}/account`: membership, suspended (administrator only)
- `usernames/{name}`: uid (keeps names unique)
- `admins/{uid}`: true (console only)

## Setup using only the browser
1. Firebase console: create a project; enable Email/Password sign-in; create a Realtime Database; open Hosting and click Get started (skip the command steps).
2. Database > Rules: paste all of `database.rules.json`, then Publish. Repeat whenever that file changes.
3. Project settings: register a web app and copy its config into `public/firebase-config.js` on GitHub.
4. Project settings > Service accounts > Generate new private key.
5. GitHub repository > Settings > Secrets and variables > Actions: add secret `FIREBASE_SERVICE_ACCOUNT` (the whole key file). Never upload the key file to the repository.
6. Upload these files to the `main` branch. Confirm `.github/workflows/deploy.yml` is there (if not, use Add file > Create new file with that path).
7. Watch the Actions tab. If it reports "permission denied", give the service account the Firebase Hosting Admin role in Google Cloud console > IAM, then re-run.
8. Create your account on the live site, then in the database add `admins/YOUR_UID` = true. Your UID is under Authentication.

## Administrator
In the console, add `admins/YOUR_UID` = `true` (boolean). To suspend profile edits, set `users/UID/account/suspended` = `true`. The /admin page approves submissions, handles reports and suspends accounts.

## Testing
On the live site: run each tool with good and bad input; register, verify, log out, log in, reset; save a profile; try a taken username from a second account; toggle a favourite; submit an item, approve it in /admin, search for it, report it.
In the Rules Playground, confirm a normal user cannot write `account` or `admins`, or read another user.

## Needs outside accounts
- AdSense: site approval.
- Payments (e.g. Paystack or Stripe): merchant account plus a trusted server to verify payments. Cloud Functions needs the paid Blaze plan.
- Custom domain: yearly fee.

## Not built yet
Private messaging, notifications, blocking, comments, reactions, ratings, leaderboards, events, VIP memberships, payments, advertising dashboard, announcements, category and price management, creator and freelancer dashboards, static SEO pages, sitemap, robots.txt, structured data, HTML formatter, PDF compression, favourites list.
