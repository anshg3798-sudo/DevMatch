# Phase 1 audit and release notes

## Changes

- Removed public resume serving. A student can download their own resume. Recruiters gain access to a student's current resume and email through applications to their own projects. Search results omit email. PDF uploads have a 5 MB limit, filename and content checks, and private downloads. These checks do not scan files for malware.
- Added API and verification rate limits, request size limits, security headers, a readiness endpoint and production configuration checks. Updated dependencies and replaced nodemon with Node watch mode.
- Restricted project updates to supported fields and the owning recruiter. Recruiters can edit requirements and close or reopen applications. Deletion is blocked when applications exist. Students see closed and previously applied states.
- Validated portfolio links and duplicate entries. Portfolio size comes from saved projects. GitHub reports distinguish linked identity from repository evidence. They cannot establish sole authorship.
- Replaced sample dashboard data with saved projects, actual applicant counts and filtered applicant links. Clarified accepted application totals. Removed unsupported landing page statistics and labeled sample rankings.
- Added expired-session handling, role-specific return navigation, a missing-page fallback, a privacy and use notice, responsive layout adjustments and page-level code splitting.

## Validation

Both lockfiles installed in fresh directories on Windows. npm audit reported zero known vulnerabilities for both installations at the time of testing. ESLint completed without findings. The production build passed 10 CSS checks. The entry script measured about 275 kB before compression.

All 73 server tests passed, including the GitHub evidence, mail, signup and recruiter suites. The included integration runner completed 82 HTTP checks against an isolated MongoDB instance. It covered missing, wrong, valid and reused signup codes, account creation, login, profile changes, verification of changed email addresses, password recovery, session invalidation, roles, file access, search, project ownership and status, duplicate applications, scoring, decisions, notification generation, messaging and rate limits.

Chrome loaded 24 routes at 375 and 1366 pixel viewport widths. The check looked for page errors, unexpected redirects, blank pages and horizontal overflow. Browser interactions covered signup and login with a locally captured code, saving a student profile, downloading a test resume, viewing the recruiter profile, checking the applied state, changing project requirements and closing and reopening applications. The local browser harness routed the built client's API requests to the temporary server.

## Scope and follow-up

No live database, Gmail inbox, OAuth account or live GitHub repository was used in this pass. Mail and mail-domain checks were simulated in integration tests. External provider tests use fixtures. Verify real delivery and provider callbacks on staging. The browser run used desktop Chrome with two viewport sizes. Physical devices, other browsers, full accessibility review, concurrent load and recovery from infrastructure failures remain untested.

Before a public launch, test the intended hosting configuration, backups, retention and deletion procedures. Verify that no older public file-serving route remains accessible. The privacy page is a starting point and needs operator contact details and retention terms for the deployed service.
