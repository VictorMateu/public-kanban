import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { getAdministrator } from "../auth/server";
import { requireRenderAdminClient } from "../auth/render";

import { createPublicSupabaseClient } from "../supabase/public";
import type { Database } from "../supabase/database.types";
import { readCatalog, type CatalogCursor } from "./catalog";
import { richTextDocumentSchema } from "./rich-text";
import { projectStatusSchema, publicProjectSummarySchema, projectSummarySchema, type ProjectStatus, type ProjectSummary } from "./schemas";

type ProjectRow = Database["public"]["Tables"]["projects"]["Row"];
export type Project = Omit<ProjectRow, "status"> & { status: ProjectStatus };
export type ListedProject = ProjectSummary & { cover: { assetId: string; alt: string } | null };
const projectFields = "id, slug, name, description, is_published, position, created_at, updated_at, description_content, objectives_content, repository_url, status, is_hidden";

async function readProject(client: SupabaseClient<Database>, project: Omit<ProjectRow, "cancellation_reason">, owner: boolean): Promise<Project> {
  const status = projectStatusSchema.parse(project.status);
  let reason = null;
  if (owner || status === "cancelled") {
    // Never populate an edit form with a reason from a different version.
    const { data, error } = await client.rpc("project_cancellation_reasons", { project_ids: [project.id] })
      .eq("updated_at", project.updated_at).single();
    if (error) throw new Error("Unable to read the project cancellation reason.", { cause: error });
    reason = data.cancellation_reason;
  }
  return { ...project, status, cancellation_reason: reason };
}

function descriptionCover(content: unknown): ListedProject["cover"] {
  if (content === null) return null;
  const document = richTextDocumentSchema.safeParse(content);
  return document.success ? document.data.content.find((node) => node.type === "image")?.attrs ?? null : null;
}

function afterProject({ position, id }: CatalogCursor) {
  return `position.gt.${position},and(position.eq.${position},id.gt.${id})`;
}

export async function listPublishedProjects(): Promise<ListedProject[]> {
  const client = createPublicSupabaseClient();
  return readCatalog(async (after, limit) => {
    const query = client.rpc("list_project_summaries").order("position").order("id").limit(limit);
    const { data, error } = await (after ? query.or(afterProject(after)) : query);
    if (error) throw new Error("Unable to query projects.", { cause: error });
    const summaries = publicProjectSummarySchema.array().parse(data);

    // Hidden cards and unavailable covers keep the RPC excerpt and decorative fallback.
    const visibleIds = summaries.filter((summary) => !summary.is_hidden).map((summary) => summary.id);
    const { data: rows } = visibleIds.length
      ? await client.from("projects").select("id, description, description_content")
        .eq("is_published", true).eq("is_hidden", false).in("id", visibleIds)
      : { data: [] };
    const descriptions = new Map(rows?.map((row) => [row.id, row]));
    return summaries.map((summary) => {
      const row = descriptions.get(summary.id);
      return {
        ...summary,
        description: row ? row.description : summary.description,
        cover: row ? descriptionCover(row.description_content) : null,
      };
    });
  });
}

export async function getPublishedProjectBySlug(slug: string): Promise<Project | null> {
  const client = createPublicSupabaseClient();
  const { data, error } = await client
    .from("projects").select(projectFields).eq("is_published", true).eq("is_hidden", false).eq("slug", slug).maybeSingle();
  if (error) throw new Error("Unable to query the project.", { cause: error });
  return data ? readProject(client, data, false) : null;
}

export async function findProjectRoute(slug: string, session?: SupabaseClient<Database>): Promise<"found" | "missing" | "unavailable"> {
  try {
    const published = await createPublicSupabaseClient().from("projects").select("id")
      .eq("is_published", true).eq("is_hidden", false).eq("slug", slug).maybeSingle();
    if (published.error) return "unavailable";
    if (published.data) return "found";
    if (!session || !await getAdministrator(session)) return "missing";

    const managed = await session.from("projects").select("id").eq("slug", slug).maybeSingle();
    if (managed.error) return "unavailable";
    return managed.data ? "found" : "missing";
  } catch {
    return "unavailable";
  }
}

export async function listManagedProjects(): Promise<ListedProject[]> {
  const client = await requireRenderAdminClient();
  return readCatalog(async (after, limit) => {
    const query = client.from("projects")
      .select("id, slug, name, description, status, is_hidden, is_published, position, description_content")
      .order("position").order("id").limit(limit);
    const { data, error } = await (after ? query.or(afterProject(after)) : query);
    if (error) throw new Error("Unable to query managed projects.", { cause: error });
    return data.map(({ description_content, ...summary }) => ({
      ...projectSummarySchema.parse(summary),
      cover: descriptionCover(description_content),
    }));
  });
}

export async function listCancellationReasons(projectIds: string[], administrator: boolean): Promise<Map<string, string>> {
  if (projectIds.length === 0) return new Map();
  const client = administrator ? await requireRenderAdminClient() : createPublicSupabaseClient();
  const reasons = new Map<string, string>();
  for (let offset = 0; offset < projectIds.length; offset += 100) {
    const { data, error } = await client.rpc("project_cancellation_reasons", { project_ids: projectIds.slice(offset, offset + 100) });
    if (error) throw new Error("Unable to query project cancellation reasons.", { cause: error });
    for (const row of data) if (row.cancellation_reason) reasons.set(row.id, row.cancellation_reason);
  }
  return reasons;
}

export async function getManagedProjectBySlug(slug: string): Promise<Project | null> {
  const client = await requireRenderAdminClient();
  const { data, error } = await client.from("projects").select(projectFields).eq("slug", slug).maybeSingle();
  if (error) throw new Error("Unable to query the managed project.", { cause: error });
  return data ? readProject(client, data, true) : null;
}
