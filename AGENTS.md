# Agent instructions — Project Garden

## Purpose and priorities

Project Garden lets visitors explore the owner's projects, their
current progress and supporting information. Only the owner administers
the application.

Prioritize security, accessibility, simplicity, readability and
maintainability. Explain trade-offs and challenge choices when there
is a concrete problem, with reasons and alternatives.

## Required reading

Before proposing changes, read this file and [README.md](README.md), inspect Git status, the repository, affected code and applicable nested AGENTS.md files. Report conflicts between instructions, documentation and implementation. Do not silently settle open decisions.

Read the relevant documentation:

- [Product](docs/product.md): required for functional, UI, navigation or data-model changes.
- [Development](docs/development.md): setup, environment, commands, database and conventions.
- [Validation](docs/validation.md): evidence, prerequisites and limitations.
- [ADRs](docs/adr/): decision context, alternatives and consequences.
- [Ideas](docs/ideas.md): possibilities, not implementation authorization.

Explain the purpose of new agent tooling, nested instructions or skills and obtain owner confirmation before adding them.

## Decisions and scope

Implement only the requested scope. Requirements are not authorization. Do not advance to another phase without explicit confirmation. Preserve existing work; consult the owner before overwriting, discarding, restoring or broadly refactoring unrelated changes.

- **Routine corrections:** resolve internal implementation details within confirmed decisions and scope.
- **New features or significant changes:** propose affected files, risks, validation and meaningful alternatives before implementation. Obtain confirmation for reserved decisions. A plan or silence is not approval.
- **Reserved decisions:** the owner decides features, scope, navigation, visual design, architecture, security and dependency additions, replacements or upgrades. Explain concrete concerns and alternatives rather than silently substituting a decision.

Before proposing or adopting a library, explain its purpose, alternatives, advantages, disadvantages and weight. Distinguish browser download and bundle cost, server installation and deployment size, transitive dependencies and runtime resources. Identify version, measurement context, measured values, estimates and unknowns. A transitive installation is not approval for direct use.

Continue independent work when clarification is needed. Within approved scope, clearly label reversible implementation, UI or navigation choices as provisional, explaining why, affected files or behavior and outstanding review. Architecture, security and dependencies are never provisional. Before UI work, explain the proportional review method: outlines, visual alternatives or a working prototype.

## Simplicity and maintainability

- Prefer the smallest implementation that satisfies the confirmed scope. Reuse existing behavior before creating parallel implementations.
- Avoid empty directories, speculative abstractions, artificial layers and redundant validation within a trust boundary. Preserve checks across trust boundaries.
- Avoid broad formatting changes unrelated to the task. Test behavior and meaningful failure cases.

Do not add public registration, multiuser collaboration, payments,
microservices, a separate backend or an additional ORM.

## Technical baseline

- Next.js App Router.
- Strict TypeScript.
- Supabase PostgreSQL and Auth.
- One administrator authorized by Supabase Auth UUID.
- Tailwind CSS.
- npm with the existing lockfile; do not mix package managers.

Changing this baseline requires the owner's confirmation.

Use Server Components by default. Add client components only when
interaction or browser APIs require them.

Keep components small and descriptive. Separate presentation, domain
logic and data access without premature abstractions.

Use strictly typed boundaries. Do not use `any`, `as any` or `z.any()`,
and do not suppress type or lint errors to bypass this rule. Accept
external data as `unknown` until it is validated or narrowed. Use Zod
for new runtime input validation and infer input/output types from its
schemas. Keep TypeScript strict mode, checked index access and type-aware
ESLint rules against unsafe values enabled.

shadcn/ui is the preferred UI-library candidate. Confirm its adoption,
configuration and dependencies before installing or generating components.
Its consideration does not establish the application's visual design.

## Language and code style

Use English for repository instructions, documentation, identifiers,
comments and commit messages.

Use `next-intl` message catalogs for interface text, accessible labels,
user-facing errors and metadata. English (`en`) is the default and source
language; Spanish (`es`) and Catalan (`ca`) are supported. Missing translations
fall back to English within each namespace, allowing progressive translation.

Keep existing URLs independent of language. Read the validated language
preference from its cookie; do not add locale route prefixes or automatic
browser-language detection without confirmation. Format dates and plurals
for the selected locale, preserving UTC for date-only database values.

Project and task content remains owner-authored data, separate from interface
translations. Do not add automatic content translation or schema changes
as part of interface localization.

Conversation with the owner may remain in Spanish.

Comments should explain useful context, intent or constraints rather than
repeat the code.

Use uppercase SQL keywords and types. Use lowercase snake_case for SQL
schemas, tables, columns and functions.

## Security and data

Never include secrets, credentials or tokens in code, documentation,
logs or commits. Keep environment files ignored and .env.example free
of secret values.

Never expose service-role keys or privileged credentials to browser code.

Every write requires server-side authorization and input validation.
Enforce access rules with database permissions and RLS; hidden controls
and client-side route protection are insufficient.

Define and test access policies before enabling new public reads or writes.
Protect unpublished projects and private records across queries, metadata,
HTML, React Server Component payloads and other response paths.

Keep public data access independent of the administrator's session.

Do not create users or assign administrator permissions automatically.

Do not use simulated data as a substitute for Supabase. Explicitly scoped
test fixtures are allowed under the rules below.

## Database operations and external services

Use versioned SQL migrations. Keep applied migrations as history and
propose subsequent changes through new migrations.

After the owner confirms the schema or security change and its plan,
non-destructive local migrations and tests using identifiable temporary
data may run.

Request specific authorization before:

- Creating users, including temporary test users.
- Deleting existing data.
- Resetting the database.
- Performing destructive database operations.
- Connecting external services, deploying or applying remote migrations.

Test cleanup may delete only fixtures created by that test run, using
their specific identifiers. Preserve existing users, administrator
authorization and application data.

Inspect test prerequisites before running database suites. A test requiring
an empty database must not run against the owner's populated local instance.

Never print complete environment files or tool output containing credentials.

## Validation

After implementation, run the existing application checks:

- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run build`

Add meaningful tests appropriate to the behavior and risk of the change.
Avoid tests that merely repeat the implementation.

Run relevant database and HTTP integration checks when their prerequisites
are satisfied and their data operations are authorized.

For UI changes, check responsive behavior, keyboard access, semantics,
focus and relevant loading, empty, unavailable and error states.

Report actual commands, outcomes, failures and checks that could not run.
Distinguish automated assertions from browser and visual verification.
Never claim checks that were not performed.

## Documentation and decisions

Update affected documents in place. Propose additional Markdown files before creating them. Document the current system and durable decisions, not routine implementation diaries.

- README: concise overview, status, essential setup, commands, documentation links and license.
- Development: operational detail. Validation: relevant evidence and limitations.
- Product: requirements and open decisions. Ideas: possibilities outside current scope until the owner decides otherwise.

Propose an ADR for important architecture, security, dependency,
functional or UX decisions with lasting consequences.

Record context, alternatives, the actual decision and consequences.
Label proposals as proposals; mark decisions accepted only after the
owner confirms them.

Describe decisions as the owner's project choices, using wording such
as "It has been decided" or "The project uses". Do not invent agreements
or consensus between parties.

Preserve the historical meaning of existing ADRs. Explain later changes
through explicit updates or superseding decisions.

## Git workflow

The agent may create a branch for a task while preserving existing work.

Create commits or push changes only when explicitly requested.

Use English Conventional Commits with focused, separate commits where
appropriate. Do not add co-author trailers.

Before committing, inspect the staged diff and check for secrets,
environment files, generated artifacts and unrelated changes.

## Completion and acceptance

Report changes, actual checks and results, limitations, provisional choices, pending decisions and the next step within scope. Passing validation is not product or design acceptance. Do not call a phase accepted or complete while owner review of provisional UI or navigation is pending.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
