import { z } from "zod";
import { richTextDocumentSchema } from "../projects/rich-text.ts";
import { taskPrioritySchema, taskTagsSchema } from "./schemas.ts";

export const archiveCursorSchema = z.strictObject({
  archived_at: z.iso.datetime({ offset: true }),
  id: z.uuid(),
});

const archivedTaskSchema = archiveCursorSchema.extend({
  column_id: z.uuid(),
  title: z.string(),
  description: z.string().nullable(),
  description_content: richTextDocumentSchema.nullable(),
  priority: taskPrioritySchema.nullable(),
  due_date: z.iso.date().nullable(),
  completed_on: z.iso.date().nullable(),
  is_hidden: z.boolean(),
  is_system: z.boolean(),
  tags: taskTagsSchema,
});

export const archivePageSchema = z.strictObject({
  tasks: z.array(archivedTaskSchema),
  next: archiveCursorSchema.nullable(),
});
export type ArchivePage = z.infer<typeof archivePageSchema>;
