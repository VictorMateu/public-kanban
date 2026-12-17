import { useEffect, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import type { KanbanColumn } from "../../lib/columns/queries";
import {
  plainTextDocument,
  RICH_TEXT_LIMITS,
  type RichTextDocument,
  type RichTextInline,
} from "../../lib/projects/rich-text";
import type { Task } from "../../lib/tasks/queries";
import {
  TASK_DESCRIPTION_LIMIT,
  taskPrioritySchema,
  taskTagsSchema,
  type TaskMutation,
} from "../../lib/tasks/schemas";
import { RichTextEditor } from "../editor/rich-text-editor";
import { useEditorField } from "../editor/use-editor-field";
import selectStyles from "../shared/select.module.css";
import { TaskDateField } from "./task-date-field";
import { TaskTagsField } from "./task-tags-field";

export type TaskEditor = { id: string; columnId: string; task?: Task };

const fieldClass =
  "min-h-11 w-full min-w-0 rounded-xl border border-border/30 bg-surface px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
const taskFormFields = {
  columnId: "columnId",
  title: "title",
  priority: "priority",
  dueDate: "due_date",
  hidden: "hidden",
  tags: "tags",
  tagDraft: "tagDraft",
} as const;

function initialDescription(task?: Task): RichTextDocument {
  if (task?.description_content) return task.description_content;
  const legacy = task?.description ?? null;
  const content = (legacy ?? "")
    .split(/\r\n?|\n/u)
    .flatMap<RichTextInline>((line, index) => [
      ...(index ? [{ type: "hardBreak" } as const] : []),
      ...(line ? [{ type: "text", text: line } as const] : []),
    ]);
  // Leave room for the document and paragraph nodes when importing legacy text.
  if (content.length > RICH_TEXT_LIMITS.nodes - 2)
    return plainTextDocument(legacy);
  return { type: "doc", content: [{ type: "paragraph", content }] };
}

export function TaskForm({
  formId,
  projectId,
  editor,
  columns,
  pending,
  onSave,
  onInvalid,
  onReadyChange,
  onBusyChange,
}: {
  formId: string;
  projectId: string;
  editor: TaskEditor;
  columns: KanbanColumn[];
  pending: boolean;
  onSave: (
    mutation: Extract<TaskMutation, { operation: "create" | "edit" }>,
  ) => void;
  onInvalid: () => void;
  onReadyChange: (ready: boolean) => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const t = useTranslations("TaskManagement");
  const taskText = useTranslations("Task");
  const projectForm = useTranslations("ProjectForm");
  const boardText = useTranslations("Board");
  const task = editor.task;
  const description = useEditorField({ onBusyChange });

  useEffect(() => {
    onReadyChange(description.ready);
  }, [description.ready, onReadyChange]);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      pending ||
      task?.is_system ||
      !description.ready ||
      description.value === null
    )
      return;
    const fields = new FormData(event.currentTarget);
    const values = {
      projectId,
      taskId: editor.id,
      columnId: String(fields.get(taskFormFields.columnId)),
      title: String(fields.get(taskFormFields.title)),
      description: "",
      descriptionContent: description.value,
      priority: fields.get(taskFormFields.priority),
      due_date: String(fields.get(taskFormFields.dueDate)),
      hidden: fields.has(taskFormFields.hidden),
    };
    const priority =
      values.priority === ""
        ? ("" as const)
        : taskPrioritySchema.safeParse(values.priority).data;
    const tagDraft = String(fields.get(taskFormFields.tagDraft) ?? "").trim();
    const tags = taskTagsSchema.safeParse([
      ...fields.getAll(taskFormFields.tags),
      ...(tagDraft ? [tagDraft] : []),
    ]);
    if (priority === undefined || !tags.success) {
      onInvalid();
      return;
    }
    const details = { ...values, priority, tags: tags.data };
    onSave(
      task
        ? { ...details, operation: "edit", version: task.updated_at }
        : { ...details, operation: "create" },
    );
  }

  return (
    <form id={formId} onSubmit={save} className="space-y-4">
      <fieldset disabled={pending} className="grid min-w-0 gap-4">
        <label className="grid gap-1">
          {t("title")}
          <input
            className={fieldClass}
            name={taskFormFields.title}
            required
            defaultValue={task?.title}
          />
        </label>
        <RichTextEditor
          label={t("description")}
          projectId={projectId}
          taskId={editor.id}
          initial={initialDescription(task)}
          maxTextLength={TASK_DESCRIPTION_LIMIT}
          disabled={pending}
          {...description.editorProps}
        />
        {description.selection && !description.uploading && (
          <p role="status">{projectForm("pendingImages")}</p>
        )}
        <TaskTagsField
          name={taskFormFields.tags}
          draftName={taskFormFields.tagDraft}
          initialTags={task?.tags ?? []}
          fieldClass={fieldClass}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="grid gap-1">
            {t("stage")}
            <select
              className={`${fieldClass} ${selectStyles.select}`}
              name={taskFormFields.columnId}
              required
              defaultValue={editor.columnId}
            >
              {columns.map((column) => (
                <option key={column.id} value={column.id}>
                  {boardText(column.stage)}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1">
            {taskText("priority")}
            <select
              className={`${fieldClass} ${selectStyles.select}`}
              name={taskFormFields.priority}
              defaultValue={task?.priority ?? ""}
            >
              <option value="">{t("noPriority")}</option>
              {taskPrioritySchema.options.map((priority) => (
                <option key={priority} value={priority}>
                  {taskText(priority)}
                </option>
              ))}
            </select>
          </label>
          <TaskDateField
            name={taskFormFields.dueDate}
            fieldClass={fieldClass}
            initialDate={task?.due_date}
          />
        </div>
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-2xl border border-border/20 bg-surface-warm/40 px-4 py-2 has-[:disabled]:cursor-default">
          <span>{t("hideTask")}</span>
          <input
            type="checkbox"
            role="switch"
            className="sr-only"
            name={taskFormFields.hidden}
            defaultChecked={task?.is_hidden}
          />
          <span aria-hidden="true" className="project-visibility-switch">
            <span className="project-visibility-thumb" />
          </span>
        </label>
      </fieldset>
    </form>
  );
}
