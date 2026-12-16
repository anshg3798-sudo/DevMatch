# DevMatch • Phase 1

## Update an existing installation

1. Extract to a new folder. Back up MongoDB, your private server/.env and server/uploads. Leave the old installation intact until the new one works.
2. Restore server/.env privately and copy server/uploads/resumes into the same location. Keep existing filenames. Resume downloads now require login. Remove any public hosting rule for uploads. Restore client/.env if you used a custom API URL.
3. Use a recent Node.js release (tested on Node 26.13.0 with npm 11) and MongoDB. Open one terminal in server and one in client. Run npm ci in each. The two lockfiles are separate.
4. Stop older DevMatch processes. In server run npm run mail:check to check SMTP authentication without sending mail, then npm start. In client run npm run dev. Open http://localhost:5173 and check http://localhost:5000/health for ready=true.
5. Check the intended MongoDB database before starting. Startup creates indexes and resumes queued application notices if mail is configured. Use a separate database and test inbox for staging.

## Fresh setup

Copy server/.env.example to server/.env. Set MONGO_URI and a long random JWT_SECRET. Generate a new secret for a new installation with node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))". Changing a secret invalidates existing sessions.

Set GMAIL_USER and GMAIL_APP_PASSWORD for the sender. Use a Google app password, never a personal account password. Signup requires a 6-digit code that expires after 10 minutes. Resends have a one-minute cooldown. An existing account skips signup mail and receives the same on-screen prompt. Use sign-in or password recovery in that case. SMTP acceptance cannot guarantee inbox delivery.

For social sign-in, configure each provider's ID and secret. Register the API origin followed by /api/auth/oauth/google/callback or /api/auth/oauth/github/callback respectively. See server/.env.example. The frontend uses client/.env.example defaults locally. Keep credentials out of client variables and version control.

## Testing

In server run npm test and npm run test:integration. The integration suite downloads a MongoDB 7.0.14 test binary on first use. It starts a temporary local database and captures mail in memory. In client run npm run lint and npm test. The client test builds the production bundle and checks CSS.

## Before publishing

Configure NODE_ENV=production, HTTPS CLIENT_URL and PUBLIC_API_URL origins, a private persistent RESUME_DIR, and a JWT_SECRET of at least 32 characters. Set VITE_API_URL to your HTTPS API URL including /api before rebuilding with npm run build in client. Serve client/dist with a fallback to index.html for deep links. The included local build targets localhost.

Configure TRUST_PROXY_HOPS only when the exact trusted reverse proxy path is known. Request limits are per process and IP. Use a shared rate limiter and shared private upload storage before running multiple instances. Verify backups, mail delivery, OAuth redirects, file persistence after restart, monitoring and the privacy notice on staging. Keep the old version available for rollback.
## GitHub contribution checks
From Student Profile, save a project with its public GitHub repository URL. Connect GitHub, select the relevant account if you have more than one, then choose Check contributions. Older results need a new check. Recruiters see the same report in applicant review and developer details.

The report identifies the connected account by its numeric GitHub ID. A manually entered profile link is self-reported. Repository ownership, code changes, merged pull requests and repository match are separate. The percentage describes how well the repository matches the project details. It is not an authorship score.

The check samples up to eight non-merge commits from the first 100 matching commits on the default branch, including the initial upload when visible. It shows up to three merged pull requests. The report identifies forks and counts commits ahead of the parent. Edits in supported source files exclude common generated and vendored paths. The sample uses up to 100 files per change. A missing or unavailable diff can make the result incomplete. A GitHub signature indicator applies to the commit.

When a different repository previously checked in this installation contains the exact same set of supported source file contents, the newer check flags shared source for review. This can happen with starter projects. Changes to source files can prevent a match. This check does not search all of GitHub. Check the linked changes and ask about the student's role before drawing conclusions.

An optional GITHUB_TOKEN in server/.env increases the available GitHub API quota. Keep credentials private. If an API request fails, retry later. No schema migration is needed. Restart the API after updating.

