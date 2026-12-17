# Product requirements and open decisions

These requirements record the owner's product direction. They describe the intended product, not features already implemented or authorization to implement them all. Each task needs its own confirmed scope under [AGENTS.md](../AGENTS.md).

## Purpose and audience

The owner selected Project Garden as the application's name. It is a brand name shared by all interface languages, with a single source in `Common.appName` in the English message catalog; other locales inherit it through the existing English fallback. The sidebar presents it as a visual title in Dancing Script at 30px and weight 600.

Visitors should be able to understand the state of the owner's projects, explore their tasks and find supporting project information. The minimum experience is a conventional Kanban showing current progress. How to present changes over time remains undecided.

Project Garden will be the first project featured in the projects section of the owner's personal website. Repository instructions, documentation and code use English to reach an international audience, including recruiters. The interface supports English (default), Spanish and Catalan from this initial stage, with progressive translation through `next-intl` message catalogs.

Language preference is stored in a cookie while URLs remain unchanged. Without a valid preference, English is used regardless of browser-language headers. Localizing project or task content is outside this interface-only scope.

## Confirmed requirements

### Projects and public information

- Provide a project listing; more than one project may be active at a time.
- Each project has its own independent board and tasks.
- Initial supporting information includes a description, objectives and a repository link.
- The owner can create, read, update, publish, unpublish and hide projects. Projects cannot be deleted; cancellation preserves the project and requires a reason. A cancelled project exposes its reason through the status on its detail page and through a separate action in the catalog, subject to existing project visibility. Reactivation retains the reason for the owner. Public API access to the reason requires a published, visible, cancelled project.
- Lifecycle states are Active / in development, Maintenance, Completed and Cancelled. New and existing projects start as Active / in development when the status field is introduced.
- Visitors can see published projects in the listing. A published hidden project remains listed with a plain-text description excerpt and a decorative cover. Its card is static, and its detail URL and board are unavailable to visitors. The administrator retains access. Unpublished projects remain private regardless of the hidden flag.

Project information opens from the board header. The owner can edit it in the same dialog. Creating and editing projects uses explicit saves, not autosave. The first top-level description image supplies the optional cover.

The owner selected a substantial visual rich-text editor for description and objectives, including image support. Tiptap, strict Zod-validated JSONB documents, Supabase Storage in a private bucket and controlled image delivery through Next.js are confirmed (ADRs 0001 and 0002). Optional description/objectives/repository values may be empty even when publishing. The repository is an optional HTTPS URL, without embedded credentials, at most 2,048 characters and not restricted to a provider. Supporting information follows project publication.

### Administration

- A single owner manages the application.
- The owner edits through the same board visitors use, with administration controls available after authorized sign-in.
- The application uses a shared layout for the project pages and sign-in, without separate public/private route groups. `/admin/login` is the intended administrative entry point; management belongs in the shared interface.
- Authorization is enforced by the server and database, independently of which controls are shown.
- The owner selected Overview as the landing page after sign-in and sign-out. The legacy `/admin` route checks authorization and redirects an authorized owner to Overview; anonymous visitors are redirected to sign-in.

### Columns

- Column CRUD is excluded from the initial product scope. This supersedes the earlier reusable-definition and propagation requirements.
- Every project uses the predefined To do, In progress, In review and Done columns in that order. The task-management migration initializes the set for new and existing projects while preserving existing column and task IDs.

### Tasks

- Support creating, reading, editing, archiving and individually hiding tasks. Archiving removes a task from the board and preserves its data. The owner can open a read-only archive from the same project, ordered most recently archived first.
- A task belongs directly to one project. The owner can select its state in the edit dialog, drag the card to a specific position in or across columns, or press Alt + Up or Alt + Down on the focused card to reorder it within its column.
- Task content includes a title and an optional rich-text description with images. The form and detail dialog reuse the project editor and renderer. Existing plain-text descriptions are readable and editable.
- A task can have up to five owner-authored tags of up to 30 characters each. Tags preserve their casing and order, trim surrounding whitespace and must be unique within the task regardless of case. The card shows the first two tags and the number remaining. The detail and the owner-only archive show all tags. Tags follow task and project visibility and remain in the language in which the owner wrote them.
- Priority and an expected completion date are optional.
- Entering Done records the actual completion date automatically. Leaving Done clears it. The date is read-only.
- A hidden task inside a public project is visible only to the administrator. Task images follow the visibility of the referencing task and its project.
- The task detail separates Description and Comments into tabs. The Comments tab shows the total visible to the viewer. The administrator can write a rich-text comment below the chronological history, submit with Ctrl+Enter or Command+Enter, and edit or delete saved comments from their icon controls. The editor places formatting above the text and expands the attachment control on demand. Each comment defaults to private and has its own visibility switch. Visitors can read a public comment and see its referenced images while both the task and project are public. The owner can read comments on archived tasks.
- Successful task changes update the board without a confirmation banner. Failures remain visible.

The owner chose the warm gradient design from the visual proposals. The board takes the remaining viewport height below the project header, and task lists scroll vertically within their columns. Very short windows allow document scrolling to keep controls reachable. The owner's Add task action sits directly below the cards and scrolls with the column. Activating a card opens the task detail. Visitors can read visible tasks, and the owner can edit or archive from the dialog. The detail groups status, priority, dates and visibility above the description. On touch screens, swiping scrolls and holding the card initiates dragging.

The columns retain their own gradients and sit directly on the page background without a shared card.

Below the 83rem viewport breakpoint, the board stacks columns as independent disclosures. The first column with visible tasks opens initially, or the first column if all are empty. The page scrolls as a whole, and the owner can drag between open columns or use the task's status selector to move to a closed column. At wider widths all columns are visible side by side and their lists scroll independently. The owner accepted the current board layout, including the compact layout and task controls, on 2026-11-21.

The owner accepts the current 1,000-task read limit for the active public and owner boards. Their unpaginated queries can return incomplete lists above the Data API cap. This does not prevent creating more tasks. Revisit pagination if a project approaches that volume.

The owner-only archive loads 20 tasks when opened and automatically loads the next page near the bottom of the dialog. A Load more button supports keyboard navigation and browsers without automatic detection. Failed requests preserve existing results and offer a retry. Reopening starts with the latest tasks.

### Progress and evolution

- A current-state Kanban is the minimum required experience.
- [Customizable columns](ideas.md#customizable-kanban-columns) and [history and development updates](ideas.md#history-and-development-updates) are possible future extensions, not requirements for the initial Kanban or approved implementation work.

### Starter tasks for new projects

New projects start with five English system tasks in To do. Each has a title
and a description covering the first milestone, architecture and its boundaries,
the technology stack, repository and local setup, or tests and continuous
integration. Each description has an objective, actionable steps, and criteria
for completion. The architecture task includes deciding between a modular
monolith and separate services. System tasks carry a badge, start hidden, and
can be moved or reordered. Their content and visibility are read-only, and they
cannot be archived. Existing tasks keep their regular task behavior because
the database previously stored no reliable record of how they were created.

### Image selection and saving

The owner accepted the creation-image staging proposal in ADR 0002.
Creation now accepts images in description and objectives before the
project exists. Files/previews remain local until Create, with 8 MiB per
file and a 32 MiB shared file budget across both fields. Files retained
for undo count against that session budget; decoded browser memory may
be greater. Closing before saving creates no project or asset.

Saving first creates a private draft, uploads referenced files one at a
time and saves successful references privately before applying requested
publication. A stable attempt ID prevents duplicate draft creation after
a lost initial response. If an upload fails, the form retains text, files,
the private draft and known successful asset IDs for retry on that same
project. It also saves successful image references to the draft where
possible. Closing after failure discards remaining local files but keeps
the draft and saved images; the UI explains this. Saving finishes on the
project route without automatically opening another modal.

When editing an existing project, inserted images upload immediately but references require an explicit save. A selected file is not an inserted image. Projects, tasks and comments must not silently submit with a pending selection. The owner can insert or clear it; Enter in the alternative-text field attempts insertion, not form submission. Cancelling the file picker must not close the dialog. Uploaded but unreferenced files stay private.

## Technical and quality boundaries

### Shared visual direction

The owner selected a cozy visual direction and the following shared palette. The supplied images are visual references; their sidebar, search, notifications, avatar, controls and workflow labels do not define application features or navigation.

| Palette color | Value | Intended use |
| --- | --- | --- |
| Cream | `#FAF4EE` | Main background |
| Peach | `#EBCDBB` | Secondary surfaces |
| Honey | `#E8B66D` | Accents and active treatments |
| Sage | `#DCE6D3` | Positive treatments |
| Espresso | `#49382F` | Main text and strong outlines |
| Soft peach | `#F5E4DA` | Warm column/surface tint |
| Soft honey | `#FBF9C9` | Highlighted column/surface tint |
| Soft sage | `#E8EFDF` | Positive column/surface tint |

These colors are centralized in CSS and exposed as semantic Tailwind utilities. The base layout now uses the palette for its canvas, sidebar and brand mark. The main area is currently transparent over the canvas. The reference column tints do not establish default columns, fixed task states or automatic mappings from column names to colors. Existing project and task component colors will be migrated as their UI is reviewed.

Rounded cards, soft shadows and pastel labels guide future proposals. The owner selected Dancing Script for main titles, section headings and Kanban column headings, and Handlee for body text, task titles/content, controls, navigation and other interface text. The current base-layout prototype uses provisional drawer rounding, shadow and sidebar proportions for review. Card styling, illustrations, animations and detailed screen composition remain pending their own design review. No component library or additional dependency is adopted.

### Typography

The two fonts are loaded once through `next/font/google` in the root layout and shared across routes. Dancing Script uses its variable 400–700 range, with 700 for main titles and 600 for section/column headings. Handlee provides only 400; body and control text must use that real weight rather than simulated bold or italic.

The default body size is 16px with a 1.6 line height. Section and column headings use 24px; task titles use Handlee at 18px. Existing main-title sizes remain responsive, starting at 30px. Secondary text may use 14px; task metadata and column counts no longer use 12px. CSS/Tailwind variables centralize font roles, while semantic heading elements apply the heading family by default. Task titles explicitly retain the body family even when marked up as headings.

### Shared layout

The full-viewport shell uses a desktop sidebar, a language selector and decorative artwork. Below 64rem, navigation collapses into an overlay with no decorative media. Respect reduced motion, avoid playing hidden clips, and keep navigation and sign-out accessible without relying on hover. Login and both not-found pages share the visual direction.

### First-version navigation and public KPIs

The owner selected two primary entries: **Overview** at `/` and **Projects** at `/projects`, with the logo also linking home. An explicit Overview entry makes the destination easier to discover than relying only on the logo. The logo-only alternative was considered. The selected navigation is implemented with translated labels, active-page indication and full labels inside the mobile disclosure; visual acceptance remains pending.

The Projects page reuses the preserved public listing and its anonymous Supabase queries. The Overview keeps its title, short introduction, personal-website link and activity area. It counts projects with a public board (published and not hidden): total, open (development or maintenance), completed and canceled. Published hidden projects remain in the catalog but are excluded from the summary; hidden is an access setting, not a lifecycle state.

The provisional Overview and Projects headers share a decorative glasshouse landscape. It moves below the text on narrow screens. Botanical drawings complement the project counts while the translated labels remain the source of each status. The visual prototype also explores a valley backdrop, pine navigation, framed project covers, illustrated empty states, paper-like board columns with a plant growing from seed to flower, and revised dialog and login surfaces. This presentation awaits owner review and does not supersede the previously accepted board design.

The task metrics count visible, non-archived tasks on those boards: total, open (To do, In progress or In review) and completed (Done). Tasks have no canceled state, and archiving does not imply cancellation, so neither gets a public KPI. The figures are the same for visitors and the administrator, use exact counts rather than capped lists, and distinguish an unavailable count from zero. The activity chart offers task/project and month/day selectors (tasks by month by default).

Activity includes the current UTC day or month and the preceding six days or five months. Creation uses `created_at`; task completion uses `completed_on`, which is cleared when a task leaves Done. It reflects current public visibility and recorded dates, not a permanent event history. Both entities retain creation and completion series. A zero project completion series means there are no currently completed projects with a public board. Otherwise, project completions by period are unavailable because the model does not record their dates. The chart never substitutes `updated_at` for a completion date.

### Owner account disclosure and sign-in landing

On 2026-11-14, the owner requested returning to Overview after sign-in and opening a small cozy disclosure from the existing administrator icon to sign out and inspect the public view. The desktop account control remains outside the sidebar at the upper right and is rendered only after server-side administrator verification. It opens on mouse hover or click and by keyboard. The owner subsequently rejected a separate mobile account dropdown: below the current 64rem navigation breakpoint, the session sphere belongs in the main top bar as a noninteractive indicator, and sign-out belongs inside the expanded main navigation panel below the language selector. Mobile has no external account row or avatar dropdown. Both responsive variants retain the same server-side administrator verification. The panel overlays the page and uses rounded cream surfaces, existing palette tokens and a short entrance animation with reduced-motion support. Escape, outside pointer actions and focus leaving close it. The sign-out action retains pending/error feedback, and both successful authentication transitions refresh the shared layout before returning to Overview. An authorized visit to the login page or legacy administration route also returns to Overview.

### Existing boundaries

- Keep Next.js App Router, strict TypeScript without `any`, Supabase PostgreSQL/Auth and one authorized administrator.
- Use Zod for new runtime input validation and infer types from its schemas.
- Use Tailwind CSS; shadcn/ui is the preferred candidate for component tooling, with adoption and configuration still requiring confirmation.
- Keep a single application without an independent backend or additional ORM.
- Do not add public registration, multiuser collaboration, payments or microservices.
- Notifications and realtime functionality are outside the current scope.
- Consider responsive layouts, keyboard interaction, accessibility and loading, empty, unavailable and error states.
- Test database access rules before exposing new public content or enabling writes.

## Implementation and acceptance status

| Area | Current state |
| --- | --- |
| Project foundation | Phase 1 complete |
| Supabase integration, Auth and initial RLS | Phase 2 validated locally; owner account manually authorized locally |
| Public project listing and read-only boards | Listing available at `/projects`; existing board routes preserved; Overview shows public project and task counts and activity |
| Administration | Shared views implement creation, reading, editing, publication, lifecycle, required cancellation reasons and listed-but-inaccessible hidden cards. Project DELETE is denied. The owner accepted the local project-management increment on 2026-11-20 |
| Project information | Description and objectives use optional rich-text JSONB; repository is optional HTTPS; editor, public rendering and private image upload/processing are implemented |
| Columns | Four predefined stages stored per project, with localized interface labels |
| Tasks | Shared-board creation, editing, movement, ordering, hiding and archiving implemented locally; the owner accepted the current visual presentation. The existing `due_date` stores the expected completion date. The actual completion date follows the Done transition |
| Language | English instructions and documentation; existing interface localized in English, Spanish and Catalan, with cookie selection and English fallback |
| Visual foundation | Cozy palette centralized in CSS; the Kanban presentation is accepted. The shared sidebar shell and other provisional treatments retain their separate review status |
| Hosting and remote services | [Initial remote setup recorded](validation.md#production-release-workflow-preparation); current deployment status not verified here |

The schema is an implementation baseline that can be revised through confirmed, versioned migrations. Its existing fields and constraints do not settle open product decisions.

Project 404 responses display the localized message in the initial HTML at the original URL. For visitors, nonexistent, draft and hidden projects share the same response. Owners retain access to their existing private projects.

### Responsive project catalog and covers

The owner requested a cozier, responsive project catalog with optional photo
covers. The listing uses the shared palette, a shorter header and a grid that
fits the available content width. Cards distinguish lifecycle from the owner's
publication and hidden labels, and show up to three lines of description. The
visitor and administrator have distinct empty states. For projects whose
cancellation reason the viewer can access, the cancelled status badge opens
the reason directly from the catalog.

The first image in the description supplies the cover and its alternative text.
The current catalog uses a top-aligned 16:9 crop. Three static decorative
illustrations alternate by position and fill the same space when there is no
image or loading fails. A hidden visitor card uses the decorative fallback,
remains non-interactive and shows a plain-text description excerpt when present.
The public listing API
returns up to 240 Unicode characters for any published project, including hidden
projects. Hidden slugs, full details, covers, columns and tasks remain protected.
Authorized administrators can open drafts and hidden projects and see their
covers through the existing private preview route. The cover selection, crop
and styling await owner visual review.

### Botanical shell comparison

The owner preferred the original shell to the matte limestone and clay trial.
The original background and menu colors are restored. The owner liked the
static olive-toned branch at the desktop canvas edge and requested a second
vine wrapping the sidebar. The provisional sidebar vine runs behind the
illustration, disappears below the navigation, and reappears beside the
brand title on the right, leaving the links clear. It is shown only at
desktop sizes that also show the sidebar illustration. Mobile has neither
branch. Layout, forms, board and decorative cover rotation are unchanged.

## Open decisions

- Review the provisional dialog title height limit (30% of the viewport), catalog covers, shell decoration and navigation separately from the accepted board and project-management flows.
- Define cleanup for unused image files. No automatic deletion is authorized.
- Confirm additional navigation, screen designs and any component-library adoption before implementation. See [future ideas](ideas.md) for out-of-scope work.
