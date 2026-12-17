# Project Garden

A public Kanban for exploring my projects, their progress and supporting information. Visitors can browse published content; only the owner can manage it. Project Garden will also be featured as a project on my personal website.

## Features

- Overview shows public project and task counts and activity in UTC.
- Visitors browse a project catalog and four-stage Kanban boards. Published hidden projects have a summary but no public detail page.
- The owner manages projects, tasks, tags, comments and images in the same views. Tasks support drag and drop, keyboard reordering and archiving.
- English, Spanish and Catalan share the same URLs. Language selection does not translate project content.

The owner accepted the local project-management increment and board presentation. Some visual treatments, image cleanup policy and production session renewal verification remain open. See [product status](docs/product.md#implementation-and-acceptance-status).

## Architecture

Next.js App Router renders pages on the server. Client Components handle interactions such as the Tiptap editor. Server Actions validate input with Zod and verify the owner. Supabase provides PostgreSQL, Auth and private Storage, with database permissions and row-level security. Public queries use an anonymous client even during an owner session.

## Stack and local development

Next.js 16.4.6, React 19.3.1, strict TypeScript without `any`, Zod input validation, Tailwind CSS 4.3.5 and Supabase PostgreSQL/Auth. Use Node.js 24.x and npm 11.x; Docker is required for local Supabase.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The Overview presentation works without Supabase; its metrics and activity report that data is unavailable. Follow the [development guide](docs/development.md) to configure local Supabase and the administrator for sign-in and project data; without configuration, those views report unavailable data and sign-in is disabled. Each worktree needs its own ignored `.env.local`; merging a branch does not copy local configuration.

| Command | Purpose |
| --- | --- |
| `npm run lint` | Check code without warnings |
| `npm run format -- <paths>` | Format selected files with Prettier |
| `npm run format:check -- <paths>` | Check formatting without writing files |
| `npm run typecheck` | Generate route types and check TypeScript |
| `npm test` | Run application tests |
| `npm run test:public` | Test public HTTP routes with local Next.js and Supabase running |
| `npm run test:images` | Test image persistence in an isolated local Chromium browser |
| `npm run build` | Build for production |
| `npm start` | Serve an existing production build |

## Documentation

- [Agent instructions and required reading](AGENTS.md)
- [Product requirements and open decisions](docs/product.md)
- [Future ideas and required maintenance follow-up](docs/ideas.md)
- [Development, configuration and database operations](docs/development.md)
- [CI security policy and GitHub activation](docs/development.md#continuous-integration-and-security)
- [Validation evidence and limitations](docs/validation.md)
- [ADR 0001: Next.js and Supabase](docs/adr/0001-nextjs-and-supabase.md)
- [ADR 0002: Single administrator and RLS](docs/adr/0002-single-administrator-and-rls.md)
- [ADR 0003: Interface internationalization](docs/adr/0003-interface-internationalization.md)
- [ADR 0004: Strict CI and security gates](docs/adr/0004-strict-ci-and-security.md)
- [ADR 0005: Task tags](docs/adr/0005-task-tags.md)

## License

[MIT](LICENSE). Copying, modification and redistribution, including commercial use, are permitted while retaining the copyright and license notices. The code is provided without warranty. Dependencies retain their own licenses.
