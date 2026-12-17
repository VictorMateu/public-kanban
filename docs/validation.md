# Validation

Use the [development guide](development.md) for setup and the [product record](product.md#implementation-and-acceptance-status) for owner acceptance. Passing automation does not imply visual acceptance. Results below belong to their recorded revisions, not later changes.

## Check matrix

| Check | Prerequisites and scope |
| --- | --- |
| `node --test tests/navigation-browser.ts` | Run separately against a local production build with local Supabase and at least one published, non-hidden board. Uses the same loopback environment and Chromium executable as the task browser suite. No writes. |
| npm run lint; npm run typecheck; npm test; npm run build | Locked dependencies. No database required. The build retrieves fonts. |
| supabase test db --local | Fresh disposable database only. The suite aborts before fixture setup if users or projects exist. Fixed identities and temporary authorization are approved for disposable CI, not a populated owner instance. |
| tests/project-content-db.sql, tests/project-management-db.sql, tests/task-comments-db.sql | Inspect first. Use local psql with ON_ERROR_STOP and an existing administrator; fixtures roll back. Not part of npm test or the disposable pgTAP command. |
| npm run test:public | Production build, loopback server and local Supabase. Report skips: the empty catalog and administrator-dependent checks have different prerequisites. |
| npm run test:images; node --test tests/task-browser.ts; node --test tests/task-comments-browser.ts | Run individually with a configured local owner, isolated Chromium and local production server. These suites are not run by the default CI job. |
| Visual and keyboard review | Check desktop and mobile, translations, zoom, focus, reduced motion and empty, loading, unavailable and error states. Record actual observations separately. |

Never reset a populated instance or create users to make a check pass. Run fixture suites sequentially and remove only that run's identified fixtures. See [database rules](../AGENTS.md#database-operations-and-external-services).

## Navigation timing

The navigation browser test runs three anonymous desktop trips from Overview to the catalog, the first linked board and back. It checks that displaying cards alone fetches no boards, focusing a link fetches only its board and navigation never fetches comments or archived tasks. It adds 120 ms of network latency and allows 1.2 seconds for prefetching before each click. It checks for a rendered project link, board columns or task metrics on an animation frame within 100 ms of the click. This approximates content availability and does not measure final pixel presentation, image completion or the initial page load.

With selective board prefetching, a local Edge run against the production build passed all nine transitions (9.3–84 ms). Treat the budget as a regression target for prepared routes. Early clicks, slow devices, stale entries, mobile and authenticated sessions need independent measurement.

## Loading states

Local Edge checks with delayed Supabase reads covered Overview, Projects and board loading at 1440 × 900 and 375 × 812. The placeholder shapes had no focusable controls, respected reduced motion and caused no horizontal document overflow. Desktop screenshots were inspected. The browser navigation budget applies to real content, including the seven Overview metrics after streaming. The initial HTML can carry those metrics outside the main element until React inserts them.

## Session renewal

The refresh proxy matches /, /admin, /projects and /project-images, including descendants of the three named routes. AppShell reads the session after the proxy. The HTTP suite verifies expired access with an invalid refresh token on Overview and Projects. Both responses must clear cookies, prevent caching and omit owner controls.

With an authorized local account, compare direct visits to Overview and Projects near expiry and after expiry. Verify updated cookies on the response and retained access on a subsequent request, without logging values. Test sign-out, failed Auth and anonymous browsing separately. Repeat over HTTPS before production acceptance.

## Local review on 2026-12-13

- Lint, type checking, 109 unit tests and the configured production build passed. The offline Dependabot policy passed in an isolated container with Bash and jq. Git Bash alone lacked jq. npm reports peer ranges incompatible with ESLint 10 in the Next.js lint stack. An in-memory TSX sample triggered import/no-anonymous-default-export, jsx-a11y/alt-text and react/jsx-key with the installed configuration. This checks representative rules only. Dependency versions were unchanged.
- Local database lint and the three rollback SQL suites passed. Direct reason reads were denied. Reopened projects retained owner access without returning the reason publicly through the API, HTML or RSC. HTTP checks passed 34 cases and skipped the empty catalog on the populated database. The read-only pgTAP precondition rejected the populated database as expected. The full suite requires an empty, separately authorized instance.
- Isolated Edge runs passed for tasks, comments and project images, including keyboard focus, a long dialog title at 320 by 480 and linked validation errors. Chrome checked Overview, catalog, board, login and missing project with reduced motion at 320 by 640 (es), 768 by 1024 (ca) and 1440 by 900 (en). Each page had one h1 and no horizontal document overflow. Selected screenshots were reviewed during loading and after rendering. This sample does not cover every locale at every width or assistive technology.

### Disposable local verification at bfe5097

The owner separately authorized a disposable Supabase instance for this run. Its 14 migrations applied on an empty database. Database lint passed and all 62 pgTAP assertions passed. The transaction left no users, administrator or projects. A separate production build and the public and localization HTTP suites targeted the isolated instance. Only the test copy's Docker container name changed. All 25 checks passed, including the empty catalog.

A one-off HTTP harness used two independent password sessions for one temporary Auth account. A 20-second token lifetime failed to preserve owner controls after expiry. This is shorter than the installed Auth client's 90-second refresh margin. The exact cause was not isolated. With 150-second tokens, both Overview and Projects showed owner controls before expiry, returned fresh Secure cookies with private no-store responses after expiry, and kept owner controls on the next request. Removing the temporary administrator entry denied the same still-valid token administrator access, removed controls on both routes and blocked a project insert.

The disposable containers, volumes, network and test copy were removed. The original local application still served Projects. This was loopback HTTP with cookie headers handled by the test harness. Browser cookie transport over production HTTPS remains unverified.

### Scale and release review on 2026-12-13

The production build at bc16ecc used an empty local Supabase instance with no users. Each sample had as many published projects as visible tasks on one board. Timings are median loopback HTTP reads of the full response after one warm-up and three measured requests. Sizes are decoded HTML, including the RSC payload. Browser rendering and asset downloads are excluded.

| Projects and tasks | Overview | Catalog | Catalog bytes | Board | Tasks returned |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 24 | 33 ms | 36 ms | 141,588 | 29 ms | 24 |
| 250 | 30 ms | 85 ms | 1,031,472 | 35 ms | 250 |
| 1,001 | 41 ms | 237 ms | 3,998,681 | 56 ms | 1,000 |

All project IDs appeared in the catalog at each size, including tied positions. Database pagination does not bound HTML size. The active board still has the documented 1,000-row cap. In separate batches of six concurrent requests, 24 WebP files of 157,938 bytes each took a median 268 ms per full batch after warm-up. These synthetic fixtures measure local transfer and query costs only. The disposable instance and test copy were removed.

After syncing with origin/main, a clean script-disabled install retained peer warnings. In-memory TSX probes exercised the 22 diagnostic rules and two JSX usage rules enabled from the three affected plugins under ESLint 10.16.0. The checks passed without suppressions. The full npm audit reported zero advisories.

Anonymous production HTTPS requests returned 200 for Overview, Projects and login with HSTS and no-store. The admin route redirected to login with 307. Chrome confirmed the secure login form. These checks cover the already deployed version only. The release for c9026c3 stopped before deployment when the migration-history request returned HTTP 401. Successful production session renewal remains unverified.

### Local read baseline

One warm-up and 15 measured iterations against local Supabase timed SDK requests and counted decoded body bytes, excluding headers and page rendering. Overview with three visible projects and two tasks made eight parallel requests (292 bytes, median 12.73 ms, range 9.10 to 18.85 ms). The catalog with four published projects including one hidden made two sequential requests (1,639 bytes, median 10.32 ms, range 7.46 to 15.87 ms). Description content accounted for 403 bytes against 72 bytes of previews. This small sample does not establish production latency or justify a new aggregation or cover API.

## Checks when configuring an account or environment

| Case | Expected result |
| --- | --- |
| Request `/admin` without a session | Redirect to `/admin/login` |
| Incorrect password | Error without administrative access |
| Valid account without authorized UUID | Administrative access rejected |
| Authorized UUID | Redirect from `/admin` to Overview with owner controls |
| Reload and session renewal | Session retained and cookies updated |
| UUID revocation | Immediate permission loss |
| Sign-out | Redirect to Overview and loss of access |
| Anonymous or unauthorized Data API access | Publicly visible content only; writes denied |

## Board loading and task image regression

Local check on 2026-12-12 (Node 24.22.1, npm 11.19.1, local Supabase): lint, typecheck, 104 unit tests and the production build passed. The three rollback-only SQL suites passed. HTTP passed 32 checks and skipped the empty catalog on the populated instance. Isolated Chromium passed the task, comment and project image suites. Manual visual review and live session renewal remain outstanding.

The archive regression checks that the owner board omits archived content and anonymous archive requests return an empty 404. Chromium checks 41 tasks, including 39 with identical timestamps, against the database order. It blocks a page request to test retry and retained results, checks automatic loading on mobile and uses Enter with IntersectionObserver unavailable on desktop. Focus moves to the first appended task after keyboard activation and returns to the trigger on close.

On the same published project in fresh anonymous Edge profiles, summed Resource Timing `encodedBodySize` for JavaScript fell from 345,996 to 209,279 bytes after deferring task and comment forms. Sampled 1.5 seconds after board columns appeared, before interaction, the downloaded scripts no longer contained the ProseMirror marker. This single local comparison excludes headers and does not measure latency or first edit cost.

For a direct production-mode HTML request to that published project, sharing the verified client within the React render reduced observed server-side `is_admin` RPCs from six to one. The owner request still made two Auth user requests. With the on-demand archive, both owner and anonymous board loads made one task request each. The anonymous request made no owner RPC. These Undici counts exclude subsequent navigation and prefetching. The HTTP suite requests the same board concurrently with and without owner cookies and checks that only the owner receives management controls.

The task browser suite selects an image during creation and editing, checks that Save is disabled and the selection survives Enter and direct form submission, then exercises missing alternative text, insertion and clearing. Verify the localized pending notice, keyboard access and layout on desktop and mobile. Earlier image runs predate this regression. The project suite checks simultaneous selections and focus in both editors. The comment suite checks Ctrl+Enter with an uninserted file.

## Historical evidence

## Phase 2: integration evidence

A temporary local script, excluded from Git, completed 58 checks. They are not part of `npm test` or a versioned browser suite. The checks used real Auth, the Data API and Server Actions over HTTP:

- Public registration blocked; existing accounts could use password sign-in.
- Exact project, column and task visibility for anonymous access, another user and the administrator; drafts hidden from unauthorized identities.
- Writes rejected for anonymous access and the other user, permitted for the administrator.
- Tasks assigned to another project's column rejected.
- Incorrect passwords, unauthorized users and anonymous administrative requests rejected or redirected.
- Administrator sign-in, session persistence and responses with `Cache-Control: no-store`.
- Proxy renewal of an expired session and updated response cookies.
- Immediate UUID revocation with an otherwise valid JWT, and sign-out.

Two temporary users were created exclusively in local Supabase with explicit authorization and credentials kept in memory. They were removed with their temporary projects, columns, tasks and administrator authorization. Counts confirmed that those tables and `auth.users` were empty at that point. The owner's permanent local account was created and authorized manually afterwards.

## Structure, security and supporting-page review — 2026-11-08

- Read-only local SQL in `BEGIN READ ONLY`/`ROLLBACK` confirmed RLS on projects, columns, tasks and the private administrator table; installed policies matched the migrations. Anonymous insertion is denied; application roles cannot create objects in `public` or access `private`; `is_admin` is restricted to authenticated execution, uses `SECURITY DEFINER` and has an empty search path. No records were changed by this inspection.

### Project 404 rendering limitation

The original segment-level response had the localized React heading but no heading in the initial HTML. See the [subsequent fix](#project-404-initial-html-fix).

### Project 404 initial HTML fix

On 2026-11-22, the production build returned a localized project heading and
home link in initial HTML with HTTP 404, no redirect and no shared caching.
This supersedes the earlier [rendering limitation](#project-404-rendering-limitation).
The HTTP suite checked English, Spanish and Catalan; identical public handling
of draft, hidden and missing projects; absence of private data in HTML and
React Flight responses; rejection of a caller-supplied routing marker on a
visible project; and continued owner access to private projects.

Lint, TypeScript, 97 unit tests, and the production build passed. The HTTP
suite against existing local Supabase passed 30 checks and skipped the
empty-catalog check on the populated database. It used the existing owner and
removed only its own fixtures. No migration or browser run was performed.

## Public excerpts on hidden project cards - 2026-11-21

Lint, type checking, all 88 unit tests and the production build passed.
The isolated Chrome suite passed all 10 checks, including a static hidden card
with an excerpt and no cover image at 320, 390 and 1440px. An earlier Edge run
failed in the image editor before it reached the new card assertion.

Migration `20261121000200` was applied to local Supabase. The populated local
instance also already had the task-management migration from another branch.
The lifecycle SQL suite and all eight rich-content HTTP checks passed with
run-only fixture adaptations using the generated columns. The nine i18n HTTP
checks passed. The legacy public-board fixture suite was not run against the
new column schema. The privacy assertions covered the 240-character excerpt in
RPC, HTML and RSC, draft omission, and continued denial of hidden details,
columns, tasks and images. No remote database migration was applied.

## Task management - 2026-11-21

- `npm run lint`, `npm run typecheck`, `npm test` (90 passing tests) and
  `npm run build` passed on Windows with Node.js 24.22.1 and npm 11.19.1.
- Supabase CLI 2.122.0 applied migration `20261121000100` locally.
  `supabase db lint --local --fail-on warning` passed. The existing project
  received the four columns and had no previous tasks or columns to convert.
- The rollback suite `tests/project-management-db.sql` passed through local
  PostgreSQL with `ON_ERROR_STOP=1`. It checked owner authorization, cross-project
  destination rejection, stale writes, retry-safe creation, completion,
  reopening, archiving and per-task visibility without creating users.
- `npm run test:public` against the local production server passed with 29
  tests and one expected skip for the empty-list case on a populated database.
- `node --test tests/task-browser.ts` passed in isolated Chromium at desktop
  and mobile widths. It checked modal focus, create/edit, pointer reordering
  and movement, keyboard ordering, touch movement, completion/reopening,
  hiding, archiving and anonymous HTML/RSC exclusion. The test verified
  fixture cleanup and preserved the existing population and authorization.

### Task description rich text and images

- The local migration `20261121000300_task_rich_text` was applied to the
  populated development instance. The migration CLI used a temporary copy
  containing the exact `20261121000200_public_hidden_project_excerpts`
  migration already present in the local database from another branch.
- `npm run lint`, `npm run typecheck`, `npm test` (91 tests) and
  `npm run build` passed.
- `tests/task-browser.ts` passed against the production build on port 3136.
  It uploaded a real PNG during task creation, saved formatted text,
  retained the image on editing, rejected a cross-task reference and
  checked anonymous route and Storage access before saving, after hiding,
  after showing and after archiving. The public detail still rendered
  legacy plain text. The fixture population was restored after the test.

### System task protection

- Migration `20261121000600` applied locally. `supabase db lint --local
  --fail-on warning` and the populated-database-safe project management SQL
  suite passed. The suite verifies the flag on seeded and manual tasks, rejects
  edits and archival through the task RPC, and moves a system task to Done.
- `npm run lint`, `npm run typecheck`, `npm test` (91 tests), and `npm run build`
  passed. The HTTP suite passed 29 checks and skipped the empty catalog check
  on the populated instance. Draft creation, retry and publication preserve
  the starter tasks and their flag.
- `node --test tests/task-browser.ts` passed against the local production build.
  Chromium verified the System task badge on the card and in its detail,
  the read-only description, and the absence of edit and archive controls.

### Public Overview KPIs

- `npm run lint`, `npm run typecheck`, `npm test` (91 tests) and
  `npm run build` passed. The production HTTP suite passed 30 checks and
  skipped the empty-catalog check against the populated local database.
- HTTP fixtures verified all seven count deltas, including the exclusion
  of draft and hidden projects, their tasks, and hidden and archived
  tasks on public boards. The counts changed immediately after unpublishing,
  returned to baseline after cleanup and matched with or without the
  existing administrator session. The Overview did not serialize fixture
  content. No migration or user creation was needed.
- A second production server without Supabase configuration passed the
  three locale checks, including the unavailable state instead of zero.
  HTTP assertions cover markup and localized output, not browser layout,
  keyboard interaction or visual acceptance.

### Public Overview activity

- `npm run lint`, `npm run typecheck`, `npm test` (93 tests) and
  `npm run build` passed. Unit checks cover UTC windows, a leap-day
  boundary, independent creation and completion dates, zeroes and
  unavailable buckets.
- The production HTTP suite passed 30 checks and skipped the empty catalog
  check against the populated local database. The server-rendered task chart
  showed the expected creation and completion deltas without counting
  hidden or archived records. Cleanup restored the original values.
- The three locale checks also passed against a production server without
  Supabase configuration. Browser interaction and visual review remain pending.

## Task tags - 2026-11-27

- `npm run lint`, `npm run typecheck`, `npm test` (101 tests), and
  `npm run build` passed.
- `supabase migration up --local` applied `20261127000100`.
  Supabase schema lint passed. The migration gave all 19 existing tasks an
  empty list and preserved the project, task, user and administrator counts.
- `tests/project-management-db.sql` passed with all fixtures rolled back.
  It checked tag limits, rejected duplicate and stale writes, and verified
  clearing, retries, moves, archival, system-task protection and read
  permissions. The empty-instance database suite was left to CI.
- `npm run test:public` passed 31 checks and skipped the empty-catalog case
  on populated local Supabase. Public HTML renders two tags and an accessible
  count. HTML and RSC responses omit tags from hidden or archived tasks and
  from draft or hidden projects.
- `node --test tests/task-browser.ts` passed against the local production
  build in Chrome. Automated browser checks covered keyboard addition and
  removal, focus, duplicate feedback, saving a typed tag, clearing all tags,
  archive detail and wrapping on a 390 CSS pixel viewport. Owner visual
  review is pending.

## Task comments - 2026-11-27

- `npm run lint`, `npm run typecheck`, `npm test` (103 tests),
  `npm run build` and `git diff --check` passed.
- Migration `20261127000200` was applied to local Supabase. The local
  instance also contained the task-tags migration from another branch.
  `supabase db lint --local --fail-on warning` and
  `tests/task-comments-db.sql` passed. The SQL test checks owner and
  nonowner writes, stale versions, task and image scope, and comment and
  Storage access as visibility changes. Its fixtures roll back.
- The focused Chromium test exercised the production app at 1440px and
  390px. It checked keyboard opening and focus return, loading and retry,
  private default visibility, upload and rendering of a real image,
  publication, visitor reading, confirmed deletion, read-only archive
  access and pagination. It also checked the public HTML and RSC payload
  for private comment content and used the real image URL and Storage API.
- The HTTP regression suite passed 30 checks and skipped the empty-catalog
  case on the populated instance. The existing project image browser suite
  passed its 10 checks. The task browser suite passed on the final build
  after the owner dialog kept the Add comment control in place during loading.

After updating the branch to the main revision that includes task tags,
the task detail retained its tags alongside the comment tabs. Lint,
type checking, 104 unit tests and the production build passed. The HTTP
and focused Chromium suites passed 33 checks and skipped the empty
catalog check on the populated instance. The task comment and project
management SQL suites passed with rolled-back fixtures.

## Strict CI and security pipeline — 2026-11-14

The [CI and security policy](adr/0004-strict-ci-and-security.md) requires both aggregate gates. The initial dependency audit and test-only CodeQL failures were not waived. The approved historical Gitleaks exception is limited to the documented fingerprint; see [maintenance](development.md#approved-historical-false-positive).

## Approved minimatch override — 2026-11-14

The initial parser-only override used minimatch 11.0.1 outside the declared major range. The December 3 repair moved to 11.0.8 and cross-spawn 7.1.2. See [removal criteria](development.md#approved-temporary-minimatch-override) and the December 7 check below.

### Minimatch audit repair — 2026-12-07

GitHub Security runs on `main` and six Dependabot PRs failed the low-threshold
audit for `GHSA-3924-r96c-gp9w`. Dependabot PR #41 updated the root-level
transitive `minimatch` to `11.0.10` while the scoped parser override retained
`11.0.8`. Updating both copies cleared the advisory locally.

With Node.js 24.22.1 and npm 11.19.1, the script-disabled `npm ci` passed with
existing ESLint peer warnings. `npm ls minimatch --all` confirmed the two
patched resolution paths. `npm audit --package-lock-only --ignore-scripts
--include=dev --audit-level=low` reported zero vulnerabilities. `npm run lint`,
`npm run typecheck`, `npm test` (104 tests) and `npm run build` passed. Database
and HTTP validation run in the hosted CI gate.

## GitHub activation and PR publication — 2026-11-15

### Remote configuration read-back

| Setting/check | Observed result |
| --- | --- |
| Repository permissions | Public repository; current authenticated user has administrator access. |
| Actions permissions | Enabled, `allowed_actions: selected`, `sha_pinning_required: true`; GitHub-owned actions allowed, verified marketplace actions disabled, additional patterns empty. |
| Workflow token | Default `read`; workflow creation/approval of PRs disabled. |
| Dependabot | Vulnerability-alert endpoint enabled; automated security fixes enabled and not paused. The default branch still reports the existing minimatch advisory `GHSA-g3hv-75wg-m249`; it was not dismissed. |
| Secret scanning | Scanning and push protection already enabled; retained without broad exceptions. |
| Main ruleset | ID `27306411`, active, no bypass actors; API reports current administrator bypass as `never`. PRs/resolved threads and an up-to-date branch are required; force pushes/deletion blocked. |
| Required checks | `CI gate` and `Security gate`, each bound to GitHub Actions app ID 15368. |
| CodeQL merge protection | CodeQL required with both security and alert thresholds set to `all`. Default setup is `not-configured`; advanced analysis comes from the versioned workflow, not a duplicate default setup. |

## Owner-approved test-only HTML parser — 2026-11-15

Both HTTP suites now use `tests/helpers/html.ts` rather than regex removal of scripts, comments, tags or hidden spans. The helper parses before inspecting, preserves the original response, and never executes scripts. The inspection serialization omits script/style/template payloads and comments; decoded-text inspection ignores hidden decorative spans so labels cannot be satisfied by their arrows or SVG titles. Original HTML/React-payload leakage and escaped-owner-content assertions remain independent. This helper is test instrumentation, not a production HTML sanitizer or a full browser visibility model. [ADR 0004](adr/0004-strict-ci-and-security.md#owner-approved-test-only-html-parser--2026-11-15) records the accepted dependency choice, alternatives and consequences.

## Successful hosted parser verification — 2026-11-15

GitHub's completed results were inspected for PR #5 at exact head `b1750dbc24f1251946c9c8b6e90a772fc935d38b`. All ten check runs succeeded, including required `CI gate` and `Security gate`; the PR was open, mergeable and `CLEAN` when inspected. This is actual GitHub-hosted evidence for the parser correction, superseding the preceding pending-run state without erasing earlier failures.

| Hosted control | Verified result |
| --- | --- |
| [CI workflow](https://github.com/VictorMateu/public-kanban/actions/runs/43700237126) | Successful Application checks, Database and HTTP checks and CI gate. |
| Disposable Supabase | Migration/policy step passed; database lint reported no schema errors; pgTAP passed all 53 assertions; cleanup succeeded. No owner's instance was used. |
| Production HTTP integration | All 22 tests passed, zero failed and zero skipped. The Supabase-dependent sign-in-feedback case ran here, unlike its explicitly skipped local run. |
| [Security workflow](https://github.com/VictorMateu/public-kanban/actions/runs/43700237119) | Successful dependency audit, Dependency Review, Secret scan, both CodeQL languages and Security gate. |
| CodeQL local SARIF gates | JavaScript/TypeScript and Actions each logged `CodeQL gate: 0 finding(s).` The earlier ten test-filter results are resolved without exclusions, severity changes or an existing-alert baseline. |
| Additional code-scanning check | GitHub's CodeQL check also succeeded; this alone was not substituted for the strict SARIF gate. |

## PR 11 CodeQL browser-helper findings - 2026-11-21

Security run 44893871529 at feature head 1ce1854 completed its analyses but
blocked publication with two JavaScript/TypeScript findings:

- js/bad-code-sanitization in tests/project-images-browser.ts: JSON.stringify
  values were interpolated into JavaScript sent to the test browser.
- js/file-access-to-http in tests/support/image-browser.ts: data read from
  DevToolsActivePort contributed to an outbound WebSocket URL.

Both locations are test infrastructure. The run's dependency audit, dependency
review, secret scan and Actions CodeQL checks passed; the aggregate security
gate failed because the JavaScript/TypeScript findings were nonzero. No result
was dismissed, excluded or downgraded, and the blocking policy is unchanged.

The browser helper now communicates over inherited CDP pipes rather than a
TCP debugging listener, removing the file-to-network construction. Static
expressions retain Runtime.evaluate; parameterized functions use
Runtime.callFunctionOn with separately serialized arguments and released remote
object handles. All dynamic selectors/messages/statuses/URLs in the browser
suite use those arguments, preserving unknown/Zod result boundaries. A new
isolated-browser regression round-trips quotes, closing script tags, backslashes,
line/Unicode separators, false and null without executing the supplied text.
No library, application code, schema, permission or migration changed.

### Dependabot merge automation — 2026-11-27

Local validation passed for `npm run lint`, `npm run typecheck`, `npm test`
(100 tests), `npm run build`, the shell policy tests and `actionlint`. A
read-only scan against GitHub found five eligible updates (PRs #22–#25 and #27) and excluded the ESLint major update (PR #26). The scan checked the
signed commits, their current base and both successful PR workflows. It did
not exercise the GitHub App merge or the resulting production release.

### Production release workflow preparation

On 2026-11-22, a clean locked install without lifecycle scripts, lint,
typecheck, 100 unit tests, and the production build passed locally. The new
tests cover exact main-SHA eligibility, rejection of stale or unsuccessful
validation, and current, pending, and divergent migration histories.
Actionlint 1.7.12 validated the workflows, and Gitleaks 8.30.1 found no
secrets in new code or added documentation lines. The full scan of this
validation document returned a finding both before and after the change.
Read-only GitHub API queries confirmed that the
existing CI and Security push runs can be selected by workflow and exact SHA.

No GitHub secrets, environments or settings were written. No production
credentials, remote migration, hosted workflow execution, or Vercel release
was used for validation. Local Supabase-backed HTTP checks were not repeated
because the Docker engine was unavailable. Remote release, HTTPS
authentication and storage verification remain pending.

Subsequent setup verified that the production Supabase project recorded all
11 initial migrations after a successful CLI dry run and push. GitHub
environment secret names and the exact `main` branch policy were verified
without printing values. The separate Vercel Hobby project was verified as
linked to the repository with `main` as its production branch and automatic
Git deployments disabled. It reported zero deployments before PR
publication. The workflow activation flag was not set.
