import type { ProjectSummary } from "./schemas.ts";

export type CatalogCursor = Pick<ProjectSummary, "position" | "id">;

// Each public page also bounds the number of cover IDs in one PostgREST URL.
const pageSize = 100;

export async function readCatalog<T extends CatalogCursor>(
  readPage: (after: CatalogCursor | undefined, limit: number) => Promise<T[]>,
): Promise<T[]> {
  const projects: T[] = [];
  for (;;) {
    const page = await readPage(projects.at(-1), pageSize);
    projects.push(...page);
    if (page.length < pageSize) return projects;
  }
}
