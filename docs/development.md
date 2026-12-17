# Development and configuration

## Requirements and tools

- Node.js 24.x and npm 11.x. Use npm and retain the lockfile; do not mix package managers.
- Docker running for local Supabase. Run the CLI through `npx supabase@2.122.0`; no global installation is required.
- Environment recorded during validation on 2026-11-01: Windows, Node.js 24.22.1, npm 11.19.1, Docker Desktop 4.97.0, Docker Engine 29.9.2, WSL 2.7.14 and PostgreSQL 17.

Use `package.json` for direct versions and overrides and `package-lock.json` for the resolved tree. Install with `npm ci`. Only use `npm install` for confirmed dependency changes.

ESLint 10.16.0 runs the configured checks, but the import, React and JSX accessibility plugins installed through eslint-config-next 16.5.1 declare peer support through ESLint 9. Consequently `npm ls eslint --all` reports invalid peers. Review these packages together before changing versions.

## Application commands

```sh
npm ci
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

`dev` serves the application at `http://localhost:3000`. `typecheck` runs `next typegen` followed by `tsc --noEmit`; it works before the first build. Lint runs separately from the build. `start` requires an existing build. Application tests use the Node.js 24 test runner without an additional framework.

The owner approved `parse5@8.1.1` solely for HTTP-test inspection. `tests/helpers/html.ts` parses server markup, excludes script/style/template payloads and comments from the inspection copy, and reads decoded text while ignoring `aria-hidden="true"` decoration. Both HTTP suites retain the original response separately for private-data and React-payload assertions. The helper is not a sanitizer, a browser renderer or production code; it does not execute scripts or evaluate CSS visibility. Do not reuse it to make untrusted content safe for rendering. Parser regressions cover malformed script endings, comments, escaped owner content, nested hidden decorations, catalog-only payloads and entity semantics. The dependency and its transitive `entities` package are locked as development-only and included in the full blocking audit.

The application builds without Supabase configuration and does not query the database during compilation. After changing `NEXT_PUBLIC_*` variables, restart `dev` and rebuild before using `start`: those variables are incorporated into the browser bundle at build time.

### Formatting

Pass the paths you want to format or check:

```sh
npm run format -- package.json
npm run format:check -- package.json
```

Prettier uses its defaults and keeps each file's existing line-ending style. It respects `.gitignore`, and `.prettierignore` also excludes the npm lockfile and Supabase database types. Apply formatting to the files you are working on. Existing files may report differences, and formatting is a local command outside the CI checks.

## Continuous integration and security

The owner approved [ADR 0004](adr/0004-strict-ci-and-security.md). These workflows validate only: they do not deploy, connect a remote Supabase project or use Vercel credentials. Hosted activation and actual run evidence remain separate from the [local validation record](validation.md#strict-ci-and-security-pipeline--2026-11-14).

### Triggers and required checks

- `.github/workflows/ci.yml` runs on all pull requests, pushes to `main`, merge groups and manual dispatch, without path filters.
- `.github/workflows/security.yml` adds a daily 04:23 UTC security run. The scheduled workflow must first exist on the default branch. Scheduling is best effort, not an immediate notification guarantee.
- Superseded workflow/ref runs are cancelled; jobs have explicit timeouts.
- Require the stable `CI gate` and `Security gate` checks. They execute after upstream failures and reject failed, cancelled or unexpectedly skipped jobs. Dependency Review is intentionally skipped outside pull requests; the full audit still runs.

The application job verifies npm 11.19.1, installs with `npm ci --ignore-scripts --no-audit --no-fund`, then runs `npm run lint`, `npm run typecheck`, `npm test`, `bash tests/dependabot-automerge.sh` (offline, requires jq) and `npm run build`. Node.js 24.22.1 bundles that npm version. Engine mismatches fail the application jobs. Lifecycle scripts and automatic dependency caches are disabled; a future package requiring an installation script needs an explicit reviewed policy change, not global removal of the restriction.

### Disposable database and HTTP integration

The integration job requires a fresh GitHub-hosted Ubuntu 24.04 runner and refuses an existing `supabase_db_portfolio-kanban` container. Do not run it through a local runner or against an owner's instance.

It installs checksum-verified Supabase CLI 2.122.0, starts a new local instance with the versioned configuration/migrations, then runs:

```sh
supabase migration up --local
supabase db lint --local --fail-on warning
supabase test db --local
npm run build
npm run test:public
```

The SQL suite is authorized to insert its two fixed test users and temporary administrator registry only in this disposable CI database; its transaction is rolled back. This is not permission to create users or change authorization in existing local/remote instances. The HTTP suite creates identifiable project/column/task fixtures and cleans up only their specific UUIDs. Public registration remains disabled.

Only the validated loopback API URL and new-format publishable key are exported to the build. Raw Supabase start/status/stop output stays in ephemeral runner-local files because it includes privileged credentials; the public key is masked. No raw status, environment dump or credential-bearing logs are uploaded. Production HTTP tests use `127.0.0.1` and bounded readiness checks. The server is terminated on exit, Supabase stop is attempted after failure, and GitHub discards the runner/resources. No reset, linked migration or remote operation is used.

### Blocking security policy

| Control | Policy |
| --- | --- |
| npm audit | `npm audit --package-lock-only --ignore-scripts --include=dev --audit-level=low` includes development and transitive dependencies. Low-or-higher advisories and audit errors fail. No automatic fix or severity waiver. |
| Dependency Review | PRs fail on newly introduced low-or-higher vulnerabilities in runtime, development or unknown scopes. No license allowlist policy was approved, so license checks are disabled. No PR comments or PR-write permissions. |
| CodeQL | JavaScript/TypeScript and GitHub Actions use `security-extended`. No project build or dependency install runs in this privileged scanning job. Results are uploaded to code scanning, then the local SARIF gate blocks every returned alert, including notes, existing alerts and suppressed results still emitted. |
| SARIF gate | `scripts/ci/check-codeql.ts` rejects missing/malformed reports, empty run collections, non-CodeQL runs and reported analysis failures. Every result in every report counts. On findings it logs only rule IDs, file locations and line numbers, never messages, snippets or code-flow content. Tests cover parser failures, alert policy, CLI exit status and non-disclosure. The analyzer action must also succeed. |
| Gitleaks | Checksum-pinned CLI 8.30.1 scans all fetched Git history with built-in rules and full redaction. Inline `gitleaks:allow` comments are ignored. Findings and scanner errors fail. The job refuses root `.gitleaks.toml` overrides and requires the reviewed `.gitleaksignore` containing only the owner-approved historical fingerprint below. No baseline or broad rule/path exclusion is used. |

These tools detect known advisories/patterns, not every vulnerability or secret. CodeQL blocks findings emitted by the selected query suite, not vulnerabilities beyond its analysis. Confirmed false positives still need owner approval for a narrow exception. Do not lower thresholds, add broad exclusions, rewrite history or use `continue-on-error` to obtain a green check. Existing blockers remain recorded in validation until resolved.

### Approved historical false positive

The owner approved continuing with the exact historical exception identified during initial validation. `.gitleaksignore` contains only:

```text
9ce4e58f4a3b72e5da4fc2f76ae79472f51d82e6:docs/validation.md:generic-api-key:137
```

That immutable commit/file/rule/line fingerprint identifies ordinary documentation prose, not a credential. It does not exempt the file, the rule, other commits or new matches at that line. A temporary synthetic fixture at the same relative path and line still failed scanning both with and without this ignore file. The full fetched-history scan passes with the single exception. New exceptions still require owner review and explicit approval; do not replace it with a baseline, regex or directory exclusion. [ADR 0004](adr/0004-strict-ci-and-security.md#subsequent-owner-approved-false-positive-correction--2026-11-14) records this limited amendment.

### Approved temporary minimatch override

On 2026-11-14, the owner explicitly approved a temporary compatibility override to remediate `GHSA-g3hv-75wg-m249` in development tooling. Registry inspection found that stable `typescript-eslint@8.72.2` / `@typescript-eslint/typescript-estree@8.72.2` still depend on `minimatch ^10.2.2`, while the advisory's patched version is `11.0.1`. A compatible-range audit fix preview made no changes and retained seven affected packages from that one advisory.

The root `package.json` overrides `minimatch` to exactly `11.0.10` only beneath `@typescript-eslint/typescript-estree`. The original `11.0.1` pin was updated to `11.0.8` on 2026-12-03 to address `GHSA-cf2h-pxjq-68xw` and `GHSA-c859-jr93-m5j4`. That audit repair also resolved the transitive `cross-spawn` to `7.1.2` within the existing dependency range for `GHSA-ghv9-86vm-4v8m`. The 2026-12-07 repair updates both the parser override and the root-level transitive `minimatch` to `11.0.10` for `GHSA-3924-r96c-gp9w`. The override crosses the parser's declared major-version range, so upstream compatibility is not guaranteed. Node.js 24 satisfies the patched package's engine requirement.

The scoped override was chosen instead of waiting with a known advisory, adopting a parser prerelease, forcing a broad upgrade or weakening the low-severity gate. Validate it with a clean script-disabled install, lint, typecheck, all tests, production build and the full low-threshold audit; see the [recorded results](validation.md#approved-minimatch-override--2026-11-14). These checks exercise the installed tooling but do not prove compatibility for every parser option or platform.

When reviewing parser/ESLint dependency updates, check whether a stable upstream release natively accepts a non-vulnerable minimatch version. After owner approval of that update, remove this override, regenerate the lockfile and repeat the same checks. Do not leave the override in place to mask an upstream incompatibility or expand it globally. The exact pin also requires review when a new minimatch advisory or fixed release appears.

### Tool pins and maintenance

| Tool | Reviewed version | Commit or archive SHA-256 |
| --- | --- | --- |
| actions/checkout | 7.0.1 | `3d3c42e5aac5ba805825da76410c181273ba90b1` |
| actions/setup-node | 7.2.0 | `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce` |
| github/codeql-action | 4.39.3 | `33d7b85da1a04171e211befe2c739303b9a4c066` |
| actions/dependency-review-action | 5.0.0 | `a1d282b36b6f3519aa1f3fc636f609c47dddb294` |
| Supabase Linux amd64 archive | 2.122.0 | `59ed066847b98d7461c60e9109d40cab6b9756177ce06ebb05b51338519f5136` |
| Gitleaks Linux x64 archive | 8.30.1 | `551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb` |

Every action is pinned by full commit SHA. Binary hashes were verified against the publishers' versioned checksum lists; update versions/hashes together. No third-party Gitleaks action or license token is required. This is not hermetic: GitHub-managed runner contents, Node distributions, Supabase container images and CodeQL bundles/queries remain upstream inputs. Security databases intentionally stay current.

Default token permission is `contents: read`. Only CodeQL has `security-events: write`. Checkout does not persist credentials. There are no production secrets, OIDC permissions, shared caches, untrusted event expressions embedded in shell commands or `pull_request_target` executions.

Dependabot checks npm and Actions weekly on Monday at 08:00 Europe/Madrid, opening at most five version-update PRs per ecosystem. Binary pins and Node/npm versions need deliberate manual maintenance. Alerts and security-update PRs require separate GitHub settings.

### Dependabot merge automation

The `Dependabot merge` workflow scans every four hours and supports manual
dispatch in read-only mode by default. It recognizes a single stable patch
or minor update from a signed Dependabot commit. npm updates may touch the
root manifest and lockfile. Action updates may change pinned references for
the declared action in existing workflows. Major, `0.x`, prerelease and
unrecognized updates stay open for review. The merge requires the current
`main`, successful CI and Security PR runs and GitHub's normal ruleset.
The workflow merges at most one PR per run. Dependabot can rebase the other
branches onto the new `main`. Older PRs can need a Dependabot rebase or
recreate request before the workflow can evaluate their latest checks.

Install a dedicated private GitHub App on this repository without ruleset
bypass. Grant Contents write, Pull requests read and Workflows write for
action updates. Save its numeric ID in `DEPENDABOT_MERGE_APP_ID` and its
private key in the `DEPENDABOT_MERGE_APP_PRIVATE_KEY` Actions secret. Run a
read-only dispatch before setting `DEPENDABOT_AUTOMERGE_ENABLED` to `true`.
To pause automatic merges, remove that variable or set it to `false`.
The workflow calls the merge API when a PR is ready. The repository's
native auto-merge setting can stay disabled. The App's merge triggers the
usual push validation and gated release for the new `main` commit.

### GitHub activation checklist

Versioned YAML alone does not enforce branch protection. The owner authorized publication and repository activation on 2026-11-15; the applied settings are recorded below. Retain this checklist for maintenance and outstanding hosted verification.

1. Enable GitHub Actions for the pinned actions; approve first-time contributor runs when required. Keep default token permissions read-only and do not permit workflows to create/approve PRs.
2. Enable the dependency graph, Dependabot alerts and security-update PRs. Keep GitHub's native auto-merge disabled. Enable secret scanning and push protection where available.
3. Use CodeQL **advanced setup** with `security.yml`, not an additional default setup. Verify successful uploads for both languages in Security. Missing product access or failed uploads must not bypass the gate.
4. Create an active `main` ruleset: require PRs, `CI gate` and `Security gate` from GitHub Actions, and an up-to-date branch; block force pushes/deletion and leave no routine administrator/bypass exemption. Select actual check names from the first run, not merely a scan-completed check.
5. Where available, additionally require CodeQL merge protection at all available security/alert thresholds. The repository SARIF gate remains mandatory regardless of that feature.
6. Review changes to workflows, scripts, dependencies and security configuration. This single-owner project does not introduce a mandatory second reviewer unable to approve the owner's own PR. Verify fork/Dependabot PR behavior without adding production credentials.

Feature availability depends on repository visibility/account entitlements. The repository was publicly readable during setup; verify actual owner-account settings. New advisories can fail a scheduled run after a previously green commit; this does not retroactively invalidate a merge or stop a running application. Monitor Actions/Security notifications and re-run checks before merging. Production deployment uses a [separate release workflow](#production-release-through-github-actions).

### Activated repository settings — 2026-11-15

The public repository's owner authorized [PR #5](https://github.com/VictorMateu/public-kanban/pull/5) and GitHub configuration. API read-back confirmed:

- Actions is enabled and restricted to GitHub-owned actions; verified marketplace actions and additional patterns are not allowed. Full-SHA pinning is required at repository level as well as in the workflows.
- The default workflow token remains read-only; workflows cannot create or approve pull requests. Automatic merging remains disabled.
- Dependabot vulnerability alerts and security-update PRs are enabled. Secret scanning and push protection were already enabled and remain enabled. No existing alert was dismissed.
- The active [Strict CI and security ruleset](https://github.com/VictorMateu/public-kanban/rules/27306411) targets `main`, requires a PR and resolved review threads, blocks deletion/force pushes, and has no bypass actors (the current administrator cannot bypass it).
- The ruleset requires an up-to-date branch and both `CI gate` and `Security gate` from the GitHub Actions app (integration ID 15368). It also requires CodeQL with all security and alert thresholds. No second-reviewer requirement was introduced for this single-owner repository.
- CodeQL default setup is not configured; the PR's advanced workflow runs both language analyses. After correcting the HTTP-test filters, all ten checks passed for `b1750db`, including both aggregate gates, both zero-finding CodeQL analyses and the disposable database/HTTP job. See the [hosted evidence](validation.md#successful-hosted-parser-verification--2026-11-15). Always verify the latest PR head before merging; historical success does not validate later commits.

The dependency graph is available: PR Dependency Review succeeded and the default-branch minimatch advisory is visible in Dependabot. That alert remains open until the patched dependency reaches `main`; the PR's complete audit passes without dismissing it. Daily security and weekly version-update scheduling require merging the workflow/configuration to the default branch. Fork/Dependabot workflow behavior is not yet validated. No merge, deployment, Vercel connection or remote Supabase operation is included in activation. See [the evidence and limitations](validation.md#github-activation-and-pr-publication--2026-11-15).

## Shared UI colors

`app/globals.css` is the single source for the cozy palette. `:root` stores the nine `--palette-*` values; Tailwind's `@theme inline` maps them to roles that components can use without repeating color values. Keeping the palette in CSS avoids a JavaScript theme object, client provider or additional dependency.

| Role / Tailwind utilities | Palette color |
| --- | --- |
| `bg-background`, `text-foreground` | Cream background, espresso text |
| `bg-surface` | Cream surface |
| `bg-surface-secondary` | Peach secondary surface |
| `bg-accent`, `text-accent-foreground` | Honey accent, espresso text |
| `bg-pine`, `text-surface` | Pine actions and active navigation with cream text |
| `bg-positive`, `text-positive-foreground` | Sage positive treatment, espresso text |
| `bg-surface-warm` | Soft peach surface tint |
| `bg-surface-highlight` | Soft honey surface tint |
| `bg-surface-positive` | Soft sage surface tint |
| `border-border`, `outline-focus` | Espresso borders and keyboard-focus outlines |

For example, an accent action can use `bg-accent text-accent-foreground focus-visible:outline-focus`. Native CSS can reference `var(--palette-cream)` when necessary, as the global body background does. Tailwind opacity modifiers such as `border-border/20` are suitable for decorative separators; do not assume a faded border is sufficient to identify a control or keyboard focus.

Use semantic roles in new or reviewed UI instead of hex literals, arbitrary color values or named Tailwind hues. The stock Tailwind palette is retained while existing project and task components await review; their slate, indigo and priority colors are not yet migrated. The body and shared shell consume the new palette. Shell gradients and shadows derive from the same centralized palette variables; no separate color values are defined in the components.

### Base workspace shell

The server-rendered AppShell supplies the skip link, navigation and verified owner controls. Below 64rem the mobile menu contains sign-out and language controls; the session indicator is not interactive. Preserve Escape, outside dismissal, focus return and reduced-motion behavior. See [product requirements](product.md#owner-account-disclosure-and-sign-in-landing).

### Sidebar illustration

`SidebarIllustration` is a small Client Component for motion preferences and the pause/play control; its placement and control styling live in `sidebar-illustration.module.css`, while `VideoIllustration` owns native video playback. `AppShell` remains a Server Component. The drawer has two vertical flex groups: brand/navigation at the top and the illustration followed by the native language form at the bottom, separated by automatic space. The form remains available inside the mobile disclosure and on short desktop layouts where the illustration is omitted. Desktop bottom padding is 1rem, and the control stays inside the artwork's bounds. Its overflow remains scrollable so short or zoomed layouts can still reach the navigation.

`assets/sidebar-illustration/` preserves the original eight-pose style reference (`sidebar-working-v1.webp`), the typing and drinking source sheets (`typing-v2.webp`, `drinking-v2.webp`) and the earlier reduced typing sheet (`typing-v3.webp`). The original reference was generated from the sibling portfolio portraits and edited to remove visible chocolate and add steam. These source images are not served as public runtime assets. Original personal photographs are not copied into this application.

The current `VideoIllustration` Client Component uses two native HTML video elements for typing and occasional drinking. Both are silent, inline WebM/VP9 clips with alpha transparency, interpolated offline from the preserved source drawings: typing at 48fps and drinking at 30fps. The old canvas player and its frame-clock tests were removed when the owner requested conversion to video. The underlying generated drawings remain available as references.

Separate clips let typing loop natively while the player schedules drinking at randomized intervals, then resumes typing. A single combined looping video would fix the drinking frequency; preserving randomized timing in one file would require segment playback and seeks between timestamps. The trade-off is two preloaded assets and explicit handoff logic. This choice supports independent timing and editing; it does not itself eliminate source-frame artifacts or guarantee seamless transitions.

Typing uses the video's native `loop` rather than seeking the visible clip from an `ended` handler. `requestVideoFrameCallback` detects completed cycles, with `timeupdate` as a fallback. The first drink is requested after a randomized 6–10 seconds of completed typing playback, rounded up to the next cycle; subsequent intervals are 15–30 seconds. `lib/animation/video-sequence.ts` uses the encoded duration if the browser reports an unknown duration. Handoffs hold the outgoing frame while the hidden target seeks to zero, and show the target only once its first frame is decoded and seeking has finished. Drinking completion returns to typing.

`public/illustrations/` contains only the active assets: `typing-v6.webm` (224×224, 3s, 48fps, 144 frames, 49,382 bytes), `drinking-v5.webm` (224×224, 4.066s, 30fps, 122 frames, 173,879 bytes) and `idle-v2.webp` (224×224, 12,770 bytes): 236,031 bytes total. Both videos are VP9 with alpha and no audio. The previous drinking clip is retained only as an ignored local comparison, not a public asset. File size and frame count alone do not establish browser CPU, battery or visual performance.

The typing revision removes the duplicated resting tail. Its 30-pose forward/return cycle is sampled at 10fps, repeated three times before motion interpolation, and trimmed to the middle three-second cycle. This provides real neighbouring poses across the wrap instead of cloning the final frame. The shared resting drawing anchors the head, torso, laptop and desk. The complete moving hand replaces the resting hand opaquely; feathering stays outside its silhouette. An explicit screen-edge/keyboard exclusion keeps those surfaces fixed, and a separate spatial mask admits steam movement. This is spatial compositing, without temporal crossfades. The drinking video retains the full reach, sip and return gesture. Source-pose inconsistencies and estimated-flow artifacts still require visual review.

A spatial alpha mask feathers the video's perimeter without a temporal crossfade or a rectangular backdrop. The portrait is capped at 15rem and remains at the bottom of the drawer. The pause/play control keeps its 44px target and focus outline with an unfilled appearance.

The drinking adjustment removes 18 identical middle poses from the original 83-pose, 16fps color/alpha input sequence, retaining three identical sip poses instead of 21. The reach/lift/return timing and shared resting endpoints are unchanged. Offline conversion merges the alpha planes, applies `select='not(between(n,32,49))',setpts=N/(16*TB)`, adds 0.1875s of cloned lookahead for interpolation, interpolates to 30fps with the motion-compensated settings below, and trims to 122 output frames. The interpolation lookahead is not retained as a long resting tail. Encoding retains the existing VP9/alpha settings. The ignored local recipe is `build/video-tools/adjust-drinking.mjs`; it takes the verified FFmpeg executable and original drinking-input directory as arguments, and checks that the removed poses are identical and the endpoints match before encoding. Original sheets and PNG inputs are preserved. No runtime interpolation, new dependency, playback timer or React frame updates were introduced; typing cadence, pause controls, reduced-motion behavior and visibility handling are unchanged.

The scene is decorative (`aria-hidden`); its control has translated labels and an instance-unique target ID. Videos use `muted`, `playsInline`, a shared poster and native playback events. Playback pauses when manually stopped, offscreen or in a hidden tab. Reduced-motion preferences suppress automatic motion, but the visible play button allows explicit opt-in; the previous reduced-motion rule hid that control. A rejected autoplay attempt also leaves the button available. Asset errors retain the transparent poster. The server initially renders no decorative media. `SidebarIllustration` subscribes to a media query and mounts the player only at 64rem width and 42rem height or above; shrinking below either threshold unmounts it. Initial mobile loads therefore have no poster or video elements to request. Desktop preloads both clips once mounted; resizing from desktop does not undo completed downloads. CSS uses the same thresholds as a visual safeguard. No runtime dependency or video service was added.

The generation brief for the original eight-pose reference was a cozy hand-painted adult cartoon of the owner in a sage sweatshirt at a wooden desk, with a cream laptop and honey mug, using the existing palette. Its four-by-two sequence is typing, alternate typing, reaching for the mug, raising it, sipping, continuing the sip, lowering it and returning to typing. Its final edit prompt was:

> Edit this existing transparent EIGHT-frame animation sprite sheet. Make ONE focused correction throughout ALL EIGHT frames: the honey-colored ceramic mug must be perfectly clean and plain, without chocolate, dark liquid, foam, dark lip, drips, stains, or anything visible inside it. Use the same warm honey exterior on the clean simple thin rim, viewed at a shallow angle so the contents are not visible. Indicate a hot drink ONLY with two delicate wisps of warm cream/light peach steam floating naturally upwards from the mug, slightly varying between frames but staying inside each frame. Steam should be subtle, soft, legible against a peach sidebar, and not obscure his face. IMPORTANT preserve the exact same canvas size and FOUR-column by TWO-row sprite layout, identical frame bounds and alignment, transparent background, all eight original poses in exactly the same order, the man's recognizable face, hair, beard, clothing, hands, laptop, chair and desk. Do not repaint or reposition the scene. Preserve the existing cozy hand-painted cartoon style and color palette. No captions, grid lines, gutters, logos, checkerboard or background. Genuine alpha transparency.

This remains a visual prototype. Generated intermediate drawings can vary in alignment and anatomy; a higher configured frame rate is not proof of natural motion or a guarantee of exact character fidelity. Resemblance, pacing and edge appearance need visual acceptance. Keep future image revisions versioned rather than overwriting the selected asset. This work does not adopt shadcn or change navigation, authentication or data access.

The conversion used a checksum-verified portable FFmpeg 9.0.2 build from the Windows provider linked by ffmpeg.org. Its downloaded archives and extracted binaries were removed after conversion. The 228 original color/alpha PNG inputs remain locally in `build/video-input/typing/` and `build/video-input/drinking/`; these directories are ignored by Git, while the compact source sheets above can be versioned. The shared anchor remains in `build/animation-review/` and encoding recipes in `build/video-tools/`. Only redundant repeated-cycle inputs and diagnostic stills were removed. Color PNGs were flattened against the existing peach palette to avoid hidden-RGB fringes, merged with their original grayscale alpha planes and converted to `yuva444p`. FFmpeg's `minterpolate=fps=48:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:me=umh:mb_size=8:search_param=32:vsbmc=1:scd=none` generated motion-compensated intermediate frames; the output was encoded with `libvpx-vp9`, `yuva420p`, CRF 28 and no audio. This is estimated motion, not new generative-video footage, and it can introduce warping around hands or faces. Visual acceptance remains necessary. The loop keeps its pause mechanism in line with [WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html).

## Typography

`app/layout.tsx` is the only font-loading entry point. It imports `Dancing_Script` and `Handlee` from `next/font/google`, creates one instance of each at module scope and attaches their generated variable classes to `<html>`. Both select the Latin subset for preloading and use `display: "swap"`. Dancing Script is variable (400–700); Handlee loads only its available 400 weight. Next.js retrieves the font assets during development/build and serves them locally at runtime; no stylesheet import, browser-side Google Fonts link or font package is added.

| Variable / utility | Responsibility |
| --- | --- |
| `--font-dancing-script` | Generated `next/font` family for Dancing Script; do not redefine it |
| `--font-handlee` | Generated `next/font` family for Handlee; do not redefine it |
| `--font-heading` / `font-heading` | Semantic heading family mapped to Dancing Script with a cursive fallback |
| `--font-sans` / `font-sans` | Default UI/body family mapped to Handlee with a cursive fallback; retains Tailwind's primary-font convention |

`app/globals.css` defines the mappings in `@theme inline`. Typography defaults live in `@layer base`, so Tailwind utilities can override a role deliberately without specificity workarounds. The body uses Handlee at normal weight and line-height 1.6. Headings `h1`–`h6` use Dancing Script at weight 600 and line-height 1.3; `h1` uses weight 700. Font synthesis is disabled to avoid inventing bold or italic faces for Handlee.

| Role | Size convention | Weight |
| --- | --- | --- |
| Main title (`h1`) | `text-3xl` by default; existing responsive `text-4xl`–`text-6xl` variants remain available | Dancing Script 700 |
| Sidebar application title | `font-heading text-3xl font-semibold`; keep the brand label separate from page-heading semantics | Dancing Script 600 |
| Section and column heading (`h2`, `h3`) | `text-2xl` | Dancing Script 600 |
| Other heading (`h4`–`h6`) | `text-xl` by default | Dancing Script 600 |
| Task title | `font-sans text-lg font-normal`, regardless of its heading tag | Handlee 400 |
| Body, task description and controls | `text-base` | Handlee 400 |
| Secondary text, form labels, task metadata and column counts | `text-sm`; avoid `text-xs` for the handwritten interface | Handlee 400 |

For future components:

- Inherit Handlee for text, links, buttons, navigation and form controls. Native form controls inherit the font through Tailwind's existing preflight; no extra font import is needed.
- Use semantic headings for titles, sections and columns. Use `font-heading` only when a visual heading role cannot be represented by an appropriate heading element.
- Keep task titles in Handlee using `font-sans font-normal`; an `h4` must not turn task content into display script accidentally.
- Use the existing Tailwind size, weight and line-height tokens. Do not repeat font-family names in components or add inline family styles, new loaders, font packages, CSS `@import` or external font links.
- Reserve `font-semibold`/`font-bold` for Dancing Script headings. Handlee has no 500/600/700 or italic face. Existing non-heading weight utilities were normalized to `font-normal`; heading tracking was loosened to the font's natural spacing.
- Review long text, 200% zoom, mobile wrapping and English/Spanish/Catalan accents in a browser. Do not assume build or HTTP success establishes visual legibility.

The global typography defaults also apply to the retained project routes/components in the combined working tree. Their data access, interaction behavior, colors and layout geometry are unchanged by this integration; home remains intentionally empty.

## Interface internationalization

The displayed application name is sourced from `Common.appName` in `messages/en.json`. It is shared unchanged by all locales through the existing English fallback. Use that key for branding and metadata; localized messages interpolate it as `{appName}`. The legacy npm name, local Supabase project/container identifiers and `portfolio-kanban-locale` cookie are retained to preserve the existing local setup and saved preferences. Historical validation entries and ADRs retain the product name used at the time.

The owner selected `next-intl` with English (`en`) as the default, Spanish (`es`) and Catalan (`ca`). Paths such as `/projects/[slug]` and `/admin/login` stay unchanged; no `[locale]` route segment or localization proxy is used.

- `messages/en.json` is the source catalog; `messages/es.json` and `messages/ca.json` hold translations.
- Catalogs use two levels: a namespace containing string messages. `i18n/messages.ts` merges missing translations from English, allowing progressive translation.
- `i18n/locales.ts` defines the supported locale allowlist and English default.
- `i18n/request.ts` reads the preference per request and configures messages and UTC.
- `i18n/types.d.ts` checks locale and message keys through TypeScript augmentation.
- `next.config.ts` registers the plugin; the root layout provides messages to client components and sets the HTML language.

Use `getTranslations` in async Server Components and `useTranslations` in synchronous or client components. Keep new UI text, metadata, accessible labels and user-facing errors in the catalogs. ICU messages handle task-count plurals. Authentication actions return stable error codes; the client translates them in the current locale.

The owner requested restoring the native language form beneath the sidebar illustration on 2026-11-14. `LanguageSwitcher` remains a Server Component. Following the owner's request for a cozier appearance, it uses one cream capsule containing three native submit buttons for EN/ES/CA. Each button sends its own `name="locale"` and value, with no separate Apply step. The active choice has a honey fill and `aria-pressed="true"`; each option has its full language name from the catalogs and a matching `lang` attribute. The buttons stack on the compact rail and retain a 44px minimum height and visible focus outlines. Submission works without JavaScript: the action validates the locale, writes `portfolio-kanban-locale` and revalidates the root layout. Its preference lasts one year and uses `Path=/`, `SameSite=Lax`, `HttpOnly` and `Secure` in production. Reading a page does not create that preference cookie. Invalid or missing values use English, without browser-language detection. Authentication cookies and authorization are independent of this preference. The HTTP suite checks cookie-based rendering, one shared selector, absence of account controls for anonymous visitors, native form submission and rejection of unsupported locales.

The existing interface has translations in all three languages. Project names, descriptions, columns and task content remain owner-authored data and are not automatically translated. Date-only values retain their calendar day through UTC while their display follows the chosen locale.

Cookie-based language selection means a URL alone does not select a language. Language-specific URLs and related SEO behavior would require a separate routing decision. The selector's visual treatment remains provisional. A [data-protection and cookie review](ideas.md#data-protection-and-cookie-compliance-review) is pending before publication; no legal conclusion has been established.

See [ADR 0003](adr/0003-interface-internationalization.md) for the decision and alternatives.

## Routes and data access

Overview (/) and the Projects catalog (/projects) share the root layout. The board uses /projects/[slug]. Public reads are anonymous; React.cache shares the public project lookup between the page and metadata within a request, never between sessions.

### Navigation prefetching

In production builds, the sidebar lets Next.js prefetch the full Overview and Projects routes when their links are in view, skipping the current route. These two frequent destinations have a bounded cost.

A project card starts with prefetching disabled. Focus or a non-touch pointer entering the link enables full prefetching for that card while Next.js considers it in view. This limits speculative board queries as the catalog grows. Touch scrolling alone does not opt in. Hidden projects in the public catalog still have no board link.

Opening a task requests its comment count. Opening the Comments tab loads the thread. Archive pages and editing forms load on demand. No additional application cache or dependency is required.

Prefetching trades extra requests, database reads and browser memory for lower click latency. A quick tap can arrive before data is ready. Prefetched data can also age before use. Check freshness after publication, task, language and session changes. See [navigation timing](validation.md#navigation-timing) for the performance budget and its limits.

### Request scope and access

Server Components use `getRenderAdminClient` to share a verified Supabase client within one React render. Managed reads require that same client via `requireRenderAdminClient`. The client is returned only after Auth verifies the user and `is_admin` succeeds. Never persist this result across requests. The proxy, Server Actions and Route Handlers verify access independently. Database permissions and RLS still apply to every query.

Project 404s use the root not-found renderer to work around an empty initial HTML response from the segment-level boundary. For project-detail GET and HEAD requests, Proxy checks the slug and queries only the project ID: first anonymously, then through the existing administrator check if an authenticated session could see a private project. A confirmed miss is marked for a relative internal rewrite to an unmatched path, so Next.js returns HTTP 404 with the shared layout and localized project message at the original URL. The marker selects presentation only; Proxy strips an incoming marker on project requests. Page, action and database authorization remain in place. If visibility cannot be determined, the request proceeds to the existing page rather than reporting a false 404; without Supabase configuration, valid slugs retain the unavailable view. This adds an ID lookup on ordinary project navigations but avoids changing dependencies, status codes or access rules. Reassess the workaround when upgrading Next.js and keep the initial-HTML regression tests.

Overview metrics, the catalog and board columns stream through `Suspense`. The board waits for the publication check before streaming to preserve the 404 response for unavailable projects. The initial comment history, archive and dynamically imported forms use the same loading treatment. Pagination keeps existing entries visible.

Skeletons reserve space immediately. The shapes appear after 150 ms and are hidden from assistive technology. A separate localized status announces loading. Reduced motion removes the fade.

The owner selected a shared application layout without a public/private route group: `app/layout.tsx` now supplies the sidebar shell for all pages, including sign-in. The home and project routes live directly under `app/`, and `app/error.tsx` handles page errors within that layout. URLs remain unchanged. `app/admin/layout.tsx` retains only its metadata and search-indexing restrictions; `/admin` remains an authorization-checked compatibility route that redirects the owner to Overview; anonymous visitors still go to `/admin/login`.

Overview activity and metrics report unavailable rather than zero if their data cannot be loaded. The shared shell retains its existing administrator check. Retained data views report unavailable configuration rather than treating it as an empty response. An actual empty response from Supabase produces the appropriate empty-project, empty-column or empty-task state in those views. Query errors show a generic message and allow another attempt.

### Local HTTP tests

After starting local Supabase, building and serving the application, run in another terminal:

```sh
npm run test:public
```

The command requires Docker and the `supabase_db_portfolio-kanban` container. It accepts only an HTTP server on `localhost` or `127.0.0.1`, defaulting to port 3000. Set `KANBAN_TEST_URL` to use a different local HTTP origin.

The command runs `tests/public-http.test.mjs`, `tests/i18n-http.test.mjs` and `tests/project-content-http.ts`. The project-content suite additionally requires the existing local administrator and explicitly skips when none is registered, including the disposable CI database. It never creates users; a populated local run is required to exercise owner actions and image upload. The tests create only temporary projects, columns and tasks in the local database and delete their own specific UUIDs during cleanup. They do not create users or change administrator authorization. They check ordering, drafts, 404 responses, empty states, text escaping, dates, priorities, unpublishing, all three locales, invalid-sign-in feedback and the shared language selector. Cookie-based locale rendering and native language-form submission are tested. They preserve the owner's existing local account. The phase 2 SQL suite instead requires an empty test instance.

## Environment variables

Copy `.env.example` to `.env.local` and configure only:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | The project's HTTPS origin; HTTP is accepted only for `localhost`, `127.0.0.1` or `[::1]` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | An `sb_publishable_...` key from the same project |

Do not add `sb_secret_...` keys, `service_role` keys, legacy JWT keys, passwords or tokens. This application requires the new publishable keys. There is no administrator environment variable: authorization is resolved in the database.

`.env.local`, other environment files and local Supabase state are ignored by Git; `.env.example` contains variable names without values. Do not publish complete `supabase status` output, which includes privileged local-tool credentials.

## Local Supabase

Configuration is already versioned in `supabase/config.toml`; do not run `supabase init --force`. From the repository root, with Docker running:

```sh
npx supabase@2.122.0 start
npx supabase@2.122.0 migration up --local
npx supabase@2.122.0 db lint --local
```

`start` applies migrations when initializing an instance. `migration up --local` applies pending migrations without deleting existing data. A database reset is not required. Keep applied migrations as history; introduce confirmed schema and policy changes through new versioned migrations.

After the owner confirms a schema or security change and its plan, non-destructive local migrations and tests with identifiable temporary data may run. Creating users, deleting existing data, resetting the database and destructive operations require specific authorization. Cleanup may delete only that test run's fixtures. See [AGENTS.md](../AGENTS.md).

Only in an empty local test instance, without real users or application data, run:

```sh
npx supabase@2.122.0 test db --local
```

The SQL suite's fixtures are rolled back, but its assumptions still require an empty test instance. Do not run it with `--linked` or against the owner's populated local database. Inspect the suite and obtain any required authorization for user fixtures before executing it.

Configuration keeps `auth.enable_signup = false` and anonymous sign-ins disabled. With CLI 2.122.0, `auth.email.enable_signup = true` keeps the Email provider available to existing accounts; the global setting still blocks public registration. Disabling the provider setting also causes `email_provider_disabled` during sign-in.

Local analytics is disabled. On Windows, Vector attempted to connect to Docker's TCP API on port 2375 and restarted repeatedly. Analytics is not needed for PostgreSQL, Auth or RLS; the TCP API was not enabled as a workaround.

Use `npx supabase@2.122.0 status` locally to find the URL, publishable key and Studio address, taking care not to disclose privileged output. Configure `.env.local` with the two public values only. Configured addresses are:

- API: `http://127.0.0.1:54321`.
- PostgreSQL: port `54322`.
- Studio: `http://127.0.0.1:54323`.

To stop services while retaining data: `npx supabase@2.122.0 stop`.

## Create and authorize the administrator

After applying the two initial migrations, manually create the owner's user through Authentication → Users in Studio or the correct project's Dashboard. Set an email and a secure password, and confirm the email using the administrative options. The application does not register, invite or automatically create users.

Copy that user's UUID and execute as the database owner, replacing the placeholder:

```sql
INSERT INTO private.administrator (singleton, user_id)
VALUES (TRUE, 'USER_UUID'::UUID)
ON CONFLICT (singleton) DO UPDATE SET user_id = excluded.user_id;
```

The foreign key requires the user to exist. `ON CONFLICT` can replace the administrator. To revoke authorization:

```sql
DELETE FROM private.administrator WHERE singleton = TRUE;
```

These operations affect RLS immediately, even when the user retains a valid JWT. Changes to existing administrator authorization require explicit confirmation. Keep the `private` schema outside the schemas exposed by the Data API.

Restart the application after completing `.env.local`. Open `/admin/login` to sign in with email and password. Successful owner sign-in returns to Overview (`/`); an already-authorized visitor to the login page also returns there. On desktop, use the account icon outside the sidebar to open the sign-out disclosure. On mobile, open the main navigation menu to sign out; the sphere in its top bar only indicates an active administrator session. Successful sign-out returns to the public Overview. A direct request to `/admin` checks authorization and redirects an authorized owner to Overview. The owner's local account has already been created and authorized manually; a future remote project will require its own account and authorization. Phase 2's temporary test users were removed.

The owner edits projects and tasks in the shared catalog and board. The proxy handles session refresh, while each managed read and write verifies authorization independently. See the [session verification steps](validation.md#session-renewal).

## Remote project

The production Supabase project is `project-garden` (Free, Ireland).
Its initial 11 migrations were applied and verified against the remote
history. No local app data was copied. Before linking any other remote
project or applying further migrations, explicitly confirm the destination
and migrations and inspect any existing tables or data.

In Authentication, disable **Allow new users to sign up** and anonymous sign-ins, retain the Email provider and email confirmation, and set Site URL to the application origin. Password sign-in needs neither an OAuth callback nor magic links. `config.toml` configures the local environment and does not automatically change the remote Dashboard.

Only after connection and remote changes have been approved:

```sh
npx supabase@2.122.0 login
npx supabase@2.122.0 link --project-ref PROJECT_REF
npx supabase@2.122.0 db push --dry-run
npx supabase@2.122.0 db push
```

Review the dry run before the final command, which applies migrations. Never publish database passwords or CLI tokens. Create and authorize the owner as described above. Verify permissions, sign-in, session renewal and sign-out in that environment, and review Supabase Auth rate limits before publishing the application.

## Production release through GitHub Actions

The production workflow is disabled until the repository Actions variable
`PRODUCTION_RELEASE_ENABLED` is exactly `true`. Once enabled on `main`, it
requires successful **push** runs of both CI and Security for the same current
`main` commit. PR, merge-group, scheduled and manual validation runs do not
qualify. A failed or stale candidate cannot start a deployment. If a release
was already submitted to Vercel when `main` advanced, it may finish before
the next eligible release.

Before enabling it, confirm the dedicated Supabase project and the Vercel
team/project. Configure Vercel for this repository, Next.js, Node.js 24.x,
and a production branch of `main`. Disable Vercel's independent Git-triggered
deployments before linking/importing if that operation would deploy code;
do not use an import path that publishes immediately. The checked-in
`vercel.json` also disables Git-triggered deployments; GitHub Actions uses an
explicit Vercel API deployment for the validated SHA. Do not add a separate
Vercel deploy hook or point preview deployments at production Supabase.
The `project-garden` Hobby project is already linked to the repository,
with `main` as its production branch, automatic Git deployments disabled,
and Node.js 24.x functions in Dublin. The repository variable was enabled at the December 13 review.
Check it before planning a release. A failed migration-history request
blocks deployment and does not establish whether migrations are pending.

Configure GitHub Actions as follows. Restrict both environments to the
protected `main` branch only; do not put production secrets at repository or
organization scope.

| Location | Name | Purpose |
| --- | --- | --- |
| Repository Actions variable | `SUPABASE_PROJECT_REF` | Production Supabase project reference, not a credential |
| `production` variable | `VERCEL_PROJECT_ID` | Production Vercel project ID |
| `production` variable | `VERCEL_PROJECT_NAME` | Production Vercel project name |
| `production` variable | `VERCEL_TEAM_ID` | Vercel scope ID |
| `production` secret | `VERCEL_TOKEN` | Token scoped to the intended Vercel team |
| `production` secret | `SUPABASE_HISTORY_TOKEN` | Supabase Management API token for migration-history reads; restrict to database read and the production project when available |
| `production` secret | `SUPABASE_PUBLISHABLE_KEY` | Production project publishable key; passed to Vercel, intentionally public in browser code, never stored in Git |
| `production-migrations` secret | `SUPABASE_ACCESS_TOKEN` | Separate token for the Supabase CLI to link the approved project |
| `production-migrations` secret | `SUPABASE_DB_PASSWORD` | Production database password used by the CLI |

Use environment secrets via the GitHub settings UI or secure CLI input, never
source files, workflow inputs, command-line values or logs. The application
build on Vercel receives only the two public Supabase values; it does not
receive deployment credentials or migration secrets. Restrict and rotate
provider tokens; verify their effective permissions before enabling. If using
a personal token for the history endpoint, verify its access: the workflow
only uses GET but cannot make a broad token read-only. The owner chose to
reuse one project-scoped PAT for both Supabase token secrets, so the
automatic deployment job also has the token's CLI linking permissions,
including read access to privileged API keys. Rotate both secret entries
when the PAT expires. The database password remains migration-only.

To verify a rotation without deploying, select **Production release → Run
workflow → check-migrations** on the current protected `main` commit. The
usual release eligibility checks still apply. This operation only reads the
[Supabase migration history](https://supabase.com/docs/reference/api/v1-list-migration-history)
and compares it with the checkout. It skips both the migration job and
the Vercel step. Do not retry a deployment as a credential test.

- Store the raw [Management API PAT](https://supabase.com/docs/reference/api/introduction)
  without a Bearer prefix in the GitHub environment secret. Application
  keys are not management credentials.
- HTTP 401 means authentication failed. Check expiry and revocation. When
  replacing the shared PAT, update `SUPABASE_HISTORY_TOKEN` in `production`
  and `SUPABASE_ACCESS_TOKEN` in `production-migrations` together.
- For HTTP 403, verify the project and the `database_migrations_read`
  permission. A successful read does not prove that the migration CLI can
  link or write. Never expand permissions just to retry the read.
- A pending or divergent result means the read succeeded but deployment
  remains blocked. Review the migration history before taking further action.

For the first release, provision Supabase, configure Auth, review and apply
the migrations and authorize the owner as described above. Only then enable
the workflow and use **Production release → Run workflow → deploy** on
`main` (both push workflows must already be green). Set the definitive
HTTPS origin in Supabase Auth. Verify public reads, draft/hidden detail and
image access, owner sign-in/session renewal/sign-out and image uploads over
HTTPS. Vercel's standard 4.5 MB function-body limit is below the application's
8 MiB source-file allowance; large uploads may be rejected before reaching
the app. The upload policy is unchanged by this release workflow.

For future schema changes, the automatic job compares production's recorded
migration versions with the checkout and blocks on pending or divergent
history or read failures. Review the migration SQL and a dry run against the
confirmed target before authorizing writes. Select **apply-migrations-and-deploy**
manually on `main`; configure required reviewers for
`production-migrations` when a reviewer is available. The explicit dispatch
is the approval boundary in a single-owner setup without a separate
reviewer. The job dry-runs again before applying pending migrations and
rechecks that the commit is still eligible. It does not seed, reset, repair,
or run the local fixture suites against production. If a write fails,
inspect the database history before retrying; Vercel rollback does not roll
back database changes. Prefer schema changes compatible with the currently
deployed application so a failed or delayed Vercel build leaves it usable.

## Types and current code organization

`lib/supabase/database.types.ts` currently reflects the migration contract manually. To generate types from a validated local database:

```sh
npx supabase@2.122.0 gen types typescript --local --schema public
```

Review the generated output and diff before replacing the existing types. SQL uses uppercase keywords and types; schemas, tables, columns and functions use lowercase `snake_case`. TypeScript remains strict, with Server Components by default. Client components are limited to interactions, browser APIs and error recovery.

Current organization:

- `app/`: home, project and sign-in routes under a shared root layout, without a public/private route group.
- `components/`: React presentation grouped by responsibility, as described below.
- `lib/supabase/`: clients and database types.
- `lib/auth/`: authentication and authorization.
- `lib/projects/`, `lib/columns/`, `lib/tasks/`: domain queries and utilities.
- `supabase/`: configuration, migrations and SQL tests.
- `tests/`: application and public HTTP tests.
- `i18n/` and `messages/`: interface locale configuration, selection action, types and translation catalogs.

Generated Next.js and TypeScript files are ignored by Git. This inventory describes the preserved implementation; it does not authorize new layers or settle future structure choices.

### Shared application contracts

Keep form field names and query flags next to their owning feature when a
producer and a consumer must agree on their spelling. Reuse Zod schema keys
where the fields match; keep browser-facing names separate from unrelated SQL
identifiers. Keep typed Supabase table, column and RPC names inline when an
alias would not add meaning. Validate RPC results at the boundary when the
generated database type is broader than the application's result set.

### Components and UI tooling

The UI components are custom React components styled with Tailwind and the shared CSS color/font roles. The project does not install or generate shadcn/ui, Radix primitives or a separate component system. Its future adoption remains an owner decision; it is not needed to style the current pages.

### Authentication and query limits

- **Auth cookie transport:** `lib/supabase/cookie-options.ts` supplies the same `cookieOptions` to the server and proxy clients. `Secure` is enabled when `NODE_ENV` is `production`, including production builds served locally. Use `npm run dev` for local HTTP authentication; use HTTPS for production authentication. Supabase SSR's existing `SameSite=Lax`, root path and browser-readable cookie defaults are preserved.
- **Supabase transport configuration:** `getSupabaseConfig` requires HTTPS, with HTTP allowed only for the explicit loopback hosts `localhost`, `127.0.0.1` and `[::1]`. LAN and remote HTTP origins are rejected. Origin-only validation and publishable-key restrictions remain in force. This does not prove TLS configuration or the identity of a remote deployment.

- **Inline administration follow-up:** the confirmed project increment extends session refresh to `/`, `/admin/:path*`, `/projects/:path*` and `/project-images/:path*`, with separate authorization for owner queries/actions and session-independent public reads. Overview counts remain public even for a signed-in administrator.
- **Response limits:** local Data API responses are capped at 1,000 rows. Active public and owner boards are unpaginated and can be incomplete above the cap. Writes do not enforce a task-count limit. Both catalogs read up to 100 projects per request, ordered by position and ID, until the listing is complete. The archive uses cursor pagination. Overview KPIs use exact server counts.
- **Project 404:** the original segment-level rendering issue is recorded in [Validation](validation.md#project-404-rendering-limitation); the current routing workaround is described above.

The proxy persists refreshed cookies before AppShell reads the session. See the [session verification steps](validation.md#session-renewal).

## Strict typing and runtime validation

Use the existing pinned Zod dependency for new runtime input validation and infer input/output types from schemas rather than maintaining duplicate form contracts. Treat external input as `unknown` until validated or narrowed. Do not use `any`, `as any`, `z.any()` or error suppressions to bypass the typing policy. Existing authentication validation is unchanged by the project-input work.

TypeScript enables `strict` and `noUncheckedIndexedAccess`. ESLint uses TypeScript project information for `.ts`/`.tsx` files and rejects explicit `any` plus unsafe assignments, arguments, calls, property access and returns. Type-aware linting adds a TypeScript analysis step; run `npm run lint` as well as `npm run typecheck`, since they check different properties. Generated files and third-party dependency declarations remain outside the application lint scope. The dependency decision is recorded in ADR 0001.

## Rich text and images

Sharp 0.35.5 is a server-only dependency approved on 2026-11-14. Browser Canvas and delivery transformations do not replace authoritative input checks. Native libvips adds platform-specific binaries and processing overhead. The original Windows x64 measurement with Next.js 16.4.3 was 20,877,131 bytes uncompressed for sharp and @img/sharp-win32-x64 combined, not the full dependency closure or deployment size. Sharp is not shipped to the browser. Production artifact size, CPU and peak memory were not measured.

Tiptap React, PM and StarterKit are direct dependencies pinned together at 3.35.2. Update them together because React and StarterKit require matching versions of Core and PM. No Tiptap hosted service, collaboration package, shadcn/ui adoption or separate backend is introduced. The custom image node stores only an asset UUID and required alternative text; external HTML image sources are not imported. The editor extension schema and the Zod persistence schema are tested together. Recursive list types are explicit only at the recursive boundary; document, leaf, mark and form types are inferred from Zod.

Project Server Actions validate input, authorization and ready asset ownership. Updates compare updated_at to reject stale changes. Creation and editing use explicit saves. Public metadata uses plain text, never authored HTML.

Image delivery uses GET /project-images/:id and private, no-store responses. Normal requests use an anonymous client even when administrator cookies are present. Explicit preview=1 requests verify the administrator with a writable server client. Storage RLS independently checks publication, ready state and saved document references. Its SELECT policies allow download operations and administrator removal only, denying listing, signed URLs and transformation paths. A compatible storage.allow_only_operation helper is required; the migration fails closed when it is missing. The bucket permits WebP only, with a 2 MiB limit.

POST /project-images runs in Node, requires a same-origin Origin header
and administrator session, bounds actual streamed body bytes to 8 MiB plus
64 KiB multipart overhead, and validates a single file and project UUID.
Input images are JPEG/PNG/WebP up to 8 MiB and 25 million pixels. Signature,
declared MIME and decoded format must agree; animation is rejected. Sharp
applies orientation, resizes without enlargement to fit 4,096 by 4,096,
encodes WebP at quality 82/effort 4 with a ten-second processing timeout,
and strips metadata. Output is capped at 2 MiB. These conservative upload
parameters are implementation defaults within the approved image scope.

The pending asset belongs to an existing project; only after successful
Storage upload is it marked ready. Compensation removes only the exact
asset created by that request, object first. Failed cleanup preserves the
pending row. Successful unsaved uploads and removed document nodes retain
private stored files. There is no automatic orphan cleanup or existing-file
delete UI.

ProjectForm owns one ProjectImageStaging store for both rich-text fields.
The store holds original File values, UUIDs, blob previews and known
uploaded IDs, capped at 32 MiB of file bytes (8 MiB each). Preview URLs
are revoked when insertion fails or the form unmounts. Undo retains files
within that budget. The editor extension only resolves local URLs while
rendering; documents serialize UUID references, never blob URLs.

prepareCreationImages validates the complete submission before writing,
removes unresolved local image nodes from draft snapshots and uploads
active files sequentially through the shared uploadProjectImage client.
saveProjectDraft authorizes/validates every call, forces private state,
checks owned ready assets and returns a Zod-validated identity. Initial
creation uses the form's stable UUID; a repeated insert only returns an
untouched private draft, never bypassing subsequent edits. Later writes
use updated_at and cannot change a published project through this action.
Successful references are saved privately before normal saveProject
applies requested visibility and redirects. Failed uploads attempt to
persist successful references; retry reuses known asset IDs. A transport
failure can leave an unreferenced private upload; cleanup remains pending.

readImageForm sets the original multipart Content-Type on Response,
rather than Blob.type: Blob lowercasing otherwise corrupts case-sensitive
WebKit boundaries. Existing byte, pixel and normalization limits remain.

The shared editor and renderer live in `components/editor/`. Project, task and comment forms load on demand with `next/dynamic` so reading a board does not download Tiptap. Keep the read-only renderer independent of the editor extensions.

`useEditorField` tracks each field’s valid serialized value, upload and selected file input. Projects retain independent description and objectives selections; submitting focuses the first pending file. `TaskForm` owns task fields and reports readiness to the board dialog. Tasks and comments block submission until insertion or discard. Comments additionally require nonempty content and guard Ctrl+Enter and Command+Enter.

### Focused database and HTTP checks

The original pgTAP suite still requires its own empty disposable database and user-creation authorization. Do not run it against the populated owner instance. The new standalone rollback-only test in tests/project-content-db.sql uses unique fixture UUIDs and the existing administrator, without creating users or changing administrator permissions. It does not upload binary data. On this local instance it can be run with:

```powershell
Get-Content -Raw tests/project-content-db.sql | docker exec -i supabase_db_portfolio-kanban psql -U postgres -d postgres -v ON_ERROR_STOP=1
```

npm run test:public now includes the typed tests/project-content-http.ts test, sequentially with the existing HTTP tests because they share fixture population checks. It requires a local Next.js server, local Supabase, an existing administrator and the public URL/publishable key in the environment or ignored .env.local. KANBAN_TEST_URL defaults to http://127.0.0.1:3000. The new test rejects non-loopback targets. It uses a short-lived token for the existing local administrator signed with the local Auth container's key, held only in process memory. It never logs/persists the token or key, creates users or changes administrator authorization. It uploads unique WebP/PNG fixtures, exercises the real upload route and project Server Actions, and removes only that run's objects, assets and projects in order. The typed integration suite requires a production build for its Server Action manifest. Public/private delivery, signed-URL denial, hiding and preservation of user/data counts are asserted. This is HTTP verification, not browser interaction or visual acceptance.

## Image persistence browser tests

Run `npm run test:images` against a running local production build and the
existing local Supabase instance, configured as for `test:public` with
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and
`KANBAN_TEST_URL` (default `http://127.0.0.1:3000`). Both origins must be
HTTP loopback URLs. Docker and the existing authorized administrator are
required. No users are created. Run integration suites sequentially and
avoid editing application data while their preservation checks run.

The suite uses an installed Chromium browser through inherited CDP pipes,
with an isolated temporary profile and generated PNG fixture. It opens no
remote-debugging TCP port and does not read DevToolsActivePort to construct a
network destination. Static assertion expressions use Runtime.evaluate;
parameterized functions use Runtime.callFunctionOn with arguments transmitted
separately from function source. Selectors, interface messages, URLs and other
test values must never be interpolated into executable JavaScript. Pointer
helpers wait until their target is enabled, stable across animation frames and
reachable before dispatching trusted input events. On Windows it
defaults to Edge at `C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`.
For another installation, set `KANBAN_TEST_BROWSER` to the absolute executable
path. It does not download a browser or add a dependency. Browser protocol
responses are validated with Zod. Shared local authentication/environment
helpers also serve the existing project HTTP suite.

The tests drive actual file inputs, Server Actions, image HTTP routes and
Supabase Storage. They verify native file-picker cancellation, resource
release on explicit dismissal, staged creation in both fields, private
upload progress, persisted image decoding after reload, editing with a new
image, anonymous published viewing, returning to private visibility, and a
failed-upload retry without duplicate assets. The tests remove only their
UUID-named project/asset/Storage fixtures, stop their own browser, and check
that existing project/asset/column/task/user/administrator counts match.

The shared `Dialog` ignores bubbling file-input `cancel` events. Only a cancel
originating at the dialog is treated as dialog dismissal; explicit Close/X
and Escape keep their existing busy guards. Selecting an unchanged file or
cancelling its picker must preserve the open form and staged images.

## Task management

The task dialog requests an exact visible comment count when the detail
opens and refreshes it after posting or deleting. When the Comments tab
first opens, the dialog fetches `/task-comments/[taskId]` with 20 comments
per page and an option to load earlier entries. The
regular view uses the public Supabase client even when an administrator
cookie is present. The managed and archive views request a verified
owner preview. Comment actions use the existing rich-text validation and
image workflow with a comment-specific upload scope. Switching tabs
preserves the current draft while the dialog is open. The composer
keeps a selected image pending until the owner inserts or clears it.

Run `node --test tests/task-comments-browser.ts` against the configured local
app and Supabase instance with an existing administrator. The test uses
a temporary project containing a task, comments and an image. Run
`tests/task-comments-db.sql` with local `psql` to verify RLS, the mutation
RPC and image access with rolled-back fixtures.

Project creation initializes five hidden starter tasks in the To do column in
its database transaction. The versioned migration extends the project insert
trigger. Later saves, draft retries and publication do not seed again. Starter
rows are marked with `tasks.is_system = TRUE` directly by the project insert
trigger. The task mutation RPC rejects edits and archival for those rows and
continues to support moving and reordering. Manual and pre-existing tasks have
`is_system = FALSE` by default. Their origin is never inferred from content.
Starter task descriptions use the editor's rich-text document format with headings
and lists. The plain-text field mirrors the document for existing readers.
The description migration applies to new inserts and preserves existing tasks.

The shared board uses the four fixed stage keys `todo`, `in_progress`,
`review` and `done`. A project insert initializes its columns in the same
transaction. The migration updates recognized legacy stages in place and
keeps each column and task UUID. It aborts on unknown or duplicate mappings,
so those boards can be reviewed before retrying. Existing tasks in a legacy
Done column retain an unknown actual completion date. New transitions use
the UTC calendar date. Leaving Done clears it.

The owner dialog reuses the project rich-text editor and image upload for the
optional task description. The detail dialog renders the document with the
shared renderer. Existing plain descriptions remain readable and seed the
editor. Rich descriptions use the same document and image limits, with the
existing 10,000-character task text limit.

The image upload accepts a task UUID scoped to its project. New task forms
reserve that UUID when opened so images can be uploaded and previewed before
saving. Successful uploads use the existing private bucket and carry the
task scope in their asset row. The task mutation refuses references to
unready images or images scoped to other tasks or projects. Public downloads
require a ready, referenced image, an active visible task and a visible,
published project. Owner previews authorize separately. Unreferenced uploads
stay private and follow the pending file cleanup policy.

Activating a card opens the task detail dialog, with read-only content for
visitors and separate edit, reorder and archive controls for the owner.
Selector moves append to the destination. The whole card can be dragged
with a mouse or after a 350 ms hold on touch screens. Dragging uses an
insertion marker and scrolls near the vertical edges of the list and the
horizontal edges of the board. Archiving preserves the row and excludes it
from both boards. The owner can open Archived tasks from the board header.
The modal lists the latest archives first, shows the archive date in UTC
and expands each task to its read-only detail with owner image previews.
Opening the dialog starts a private, non-cacheable GET to
`/task-archive/[projectId]`. Each page verifies the owner independently
and reads up to 21 archived rows for that project. The extra row indicates
whether another page follows the 20 returned tasks. The cursor preserves
the database timestamp precision (`before`, descending) and breaks ties
by UUID (`afterId`, ascending). Closing the dialog aborts pending requests.

Cancelled projects expose their saved reason from the status in the detail
header and from a separate action in the catalog. The catalog batches a read
of the reasons and follows the same visibility rules as the individual
project pages. Public cards for hidden projects have no reason action.
The catalog action opens a dialog and keeps the current URL.

Select explicit project fields. Direct reads of `cancellation_reason` fail for both API roles, including the owner. Use `project_cancellation_reasons` with project IDs. Detail reads match `updated_at` so concurrent changes cannot mix versions. Apply the migration and corresponding query changes together in any future authorized rollout.

For owner review over local HTTP, use the development server and sign in at
`/admin/login` on the same hostname used for the board. Browser cookies for
`localhost` and `127.0.0.1` are separate. The visitor board supports opening
task details. Creating and dragging tasks require an owner session.

All task writes go through the owner-checked `mutate_task` RPC. It serializes
each board's writes, checks task versions and applies ordering in one
transaction. Direct column and task writes are denied to application roles.
Public reads use the anonymous client and require a visible, published
project and a visible, active task.

Task tags use `tasks.tags` and are persisted in the same transaction as
creation or editing. Apply the task tags migration before running the new
application build against Supabase. An omitted RPC tag argument keeps the
current value on edit, and an empty array clears it. Moving and archiving
preserve tags. See the [task tag decision](adr/0005-task-tags.md).

Run `node --test tests/task-browser.ts` against a local production server and
Supabase with the existing local administrator configured. The test uses an
isolated Chromium profile and removes only its own project fixture. The
populated-database-safe `tests/project-management-db.sql` also covers task
authorization and lifecycle, rolling back its fixtures.
