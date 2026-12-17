import { z } from "zod";
import { getAdministrator } from "../../../lib/auth/server";
import { createServerSupabaseClient } from "../../../lib/supabase/server";
import {
  archiveCursorSchema,
  archivePageSchema,
} from "../../../lib/tasks/archive";

const pageSize = 20;
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };

export async function GET(
  request: Request,
  { params }: { params: Promise<{ projectId: string }> },
) {
  const project = z.uuid().safeParse((await params).projectId);
  const search = new URL(request.url).searchParams;
  const cursor =
    search.has("before") || search.has("afterId")
      ? archiveCursorSchema.safeParse({
          archived_at: search.get("before"),
          id: search.get("afterId"),
        })
      : null;
  if (!project.success || cursor?.success === false)
    return new Response(null, { status: 400, headers });

  try {
    const client = await createServerSupabaseClient(true);
    if (!(await getAdministrator(client)))
      return new Response(null, { status: 404, headers });

    let query = client
      .from("tasks")
      .select(
        "id, archived_at, column_id, title, description, description_content, priority, due_date, completed_on, is_hidden, is_system, tags",
      )
      .eq("project_id", project.data)
      .not("archived_at", "is", null)
      .order("archived_at", { ascending: false })
      .order("id")
      .limit(pageSize + 1);
    if (cursor) {
      const { archived_at, id } = cursor.data;
      query = query.or(
        `archived_at.lt.${archived_at},and(archived_at.eq.${archived_at},id.gt.${id})`,
      );
    }
    const { data, error } = await query;
    if (error) return new Response(null, { status: 503, headers });
    const tasks = data.slice(0, pageSize);
    const last = tasks.at(-1);
    const page = archivePageSchema.parse({
      tasks,
      next:
        data.length > pageSize && last
          ? { archived_at: last.archived_at, id: last.id }
          : null,
    });
    return Response.json(page, { headers });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
