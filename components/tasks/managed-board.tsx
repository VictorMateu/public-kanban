"use client";

import { useEffect, useId, useRef, useState, useTransition, type KeyboardEvent } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { mutateTask } from "../../app/projects/task-actions";
import type { KanbanColumn } from "../../lib/columns/queries";
import type { Task } from "../../lib/tasks/queries";
import type { TaskMutation, TaskMutationResult } from "../../lib/tasks/schemas";
import { EditorLoading } from "../editor/editor-loading";
import { Dialog } from "../shared/dialog";
import { ArchivedTasks } from "./archived-tasks";
import { BoardColumns, type DropTarget } from "./board-columns";
import { TaskDetail } from "./task-detail";
import type { TaskEditor } from "./task-form";
import boardStyles from "./task-board.module.css";
import { useTaskDrag } from "./use-task-drag";

const TaskForm = dynamic(() => import("./task-form").then((module) => module.TaskForm), {
  loading: EditorLoading,
});

export function ManagedBoard({ projectId, columns, tasks, archived }: { projectId: string; columns: KanbanColumn[]; tasks: Task[]; archived: Task[] | null }) {
  const t = useTranslations("TaskManagement");
  const boardText = useTranslations("Board");
  const board = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const focusAfterMutation = useRef<string | null>(null);
  const [editor, setEditor] = useState<TaskEditor | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [error, setError] = useState<Exclude<TaskMutationResult, "ok"> | null>(null);
  const [formReady, setFormReady] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [commentBusy, setCommentBusy] = useState(false);
  const [pending, startTransition] = useTransition();
  const reorderHintId = useId();
  const task = editor?.task;
  const taskColumn = columns.find(({ id }) => id === task?.column_id);

  useEffect(() => {
    const taskId = focusAfterMutation.current;
    if (pending || !taskId) return;
    focusAfterMutation.current = null;
    const card = board.current?.querySelector<HTMLButtonElement>(`[data-open-task="${taskId}"]`);
    if (card?.getClientRects().length) {
      card.focus();
    } else {
      const toggle = card?.closest("[data-board-column]")?.querySelector<HTMLButtonElement>("[data-column-toggle]");
      (toggle ?? board.current?.querySelector<HTMLElement>("[data-task-scroll]"))?.focus();
    }
  }, [pending]);

  function submit(mutation: TaskMutation) {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      const outcome = await mutateTask(mutation).catch(() => "unavailable" as const);
      if (outcome !== "ok") {
        setError(outcome);
        if (mutation.operation === "move") focusAfterMutation.current = mutation.taskId;
      } else {
        setEditor(null);
        if (mutation.operation !== "create") focusAfterMutation.current = mutation.taskId;
      }
    });
  }

  function move(item: Task, target: DropTarget) {
    const following = tasks.filter((candidate) => candidate.column_id === item.column_id);
    const index = following.findIndex((candidate) => candidate.id === item.id);
    if (target.columnId === item.column_id && target.beforeId === (following[index + 1]?.id ?? null)) return;
    submit({ operation: "move", projectId, taskId: item.id, version: item.updated_at, ...target });
  }

  function reorderWithKeyboard(event: KeyboardEvent<HTMLButtonElement>, item: Task) {
    if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return;
    event.preventDefault();

    const columnTasks = tasks.filter(({ column_id }) => column_id === item.column_id);
    const index = columnTasks.findIndex(({ id }) => id === item.id);
    const offset = event.key === "ArrowUp" ? -1 : 1;
    if (event.repeat || index < 0 || !columnTasks[index + offset]) return;
    const before = columnTasks[index + (offset < 0 ? -1 : 2)];
    move(item, { columnId: item.column_id, beforeId: before?.id ?? null });
  }

  const drag = useTaskDrag(board, move);

  function open(button: HTMLButtonElement, columnId: string, item?: Task) {
    trigger.current = button;
    setError(null);
    setConfirmArchive(false);
    setShowDetail(Boolean(item));
    setFormReady(false);
    setEditor({ id: item?.id ?? crypto.randomUUID(), columnId, task: item });
  }

  const formId = "task-editor-form";
  return <div ref={board} className="flex min-h-0 flex-1 flex-col">
    {!editor && error && <p role="alert" className="mb-3 shrink-0 text-sm">{t(error)}</p>}
    <div className="mb-2 flex shrink-0 justify-end"><ArchivedTasks tasks={archived} columns={columns} /></div>
    <p id={reorderHintId} className="sr-only">{t("reorderHint")}</p>
    <BoardColumns columns={columns} tasks={tasks} dropTarget={drag.preview?.target} draggedTaskId={drag.preview?.task.id} renderAddTask={(column) => (
      <button type="button" data-new-task="" aria-haspopup="dialog" aria-label={t("addTaskInColumn", { column: boardText(column.stage) })}
        className={`${boardStyles.addTask} flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border px-2 py-1`}
        disabled={pending} onClick={(event) => open(event.currentTarget, column.id)}>
        <span aria-hidden="true" className="text-xl leading-none">+</span>{t("addTask")}
      </button>
    )} cardControl={(item) => ({
      disabled: pending,
      onKeyDown: (event) => reorderWithKeyboard(event, item),
      "aria-keyshortcuts": "Alt+ArrowUp Alt+ArrowDown",
      "aria-describedby": reorderHintId,
      onClick: (event) => {
        if (!drag.suppressesClick(event)) open(event.currentTarget, item.column_id, item);
      },
      onPointerDown: (event) => drag.startPointer(event, item),
      onTouchStart: (event) => drag.startTouch(event, item),
    })} />
    {drag.preview && <div aria-hidden="true" className="pointer-events-none fixed z-50 max-w-48 rounded-lg border border-focus bg-surface p-2 text-sm shadow-panel wrap-anywhere"
      style={{ left: Math.min(drag.preview.point.x + 12, window.innerWidth - 200), top: drag.preview.point.y + 12 }}>{drag.preview.task.title}</div>}

    <Dialog id="task-editor" open={editor !== null} busy={pending || uploading || commentBusy} triggerRef={trigger}
      title={confirmArchive ? t("archiveTask") : task?.title ?? t("newTask")}
      closeLabel={t("close")} onClose={() => setEditor(null)}
      leadingAction={task && !task.is_system && !confirmArchive && <button type="button" data-archive-task="" disabled={pending || uploading || commentBusy}
        className="project-secondary-action me-auto"
        onClick={() => { setError(null); setConfirmArchive(true); setFormReady(false); }}>{t("archiveTask")}</button>}
      actions={task?.is_system ? null : confirmArchive && task
        ? <button type="button" className="project-primary-action" disabled={pending} onClick={() => submit({
          operation: "archive", projectId, taskId: task.id, version: task.updated_at,
        })}>{t("archiveTask")}</button>
        : showDetail
          ? <button key="edit" type="button" data-edit-task="" className="project-primary-action" disabled={pending || commentBusy}
            onClick={() => { setShowDetail(false); document.getElementById("task-editor-heading")?.focus(); }}>{t("editTask")}</button>
          : <button key="save" type="submit" form={formId} className="project-primary-action" disabled={pending || uploading || !formReady}>{t(pending ? "saving" : "save")}</button>}>
      {confirmArchive ? <p>{t("archivePrompt", { title: task?.title ?? "" })}</p> : showDetail && task ? (
        <TaskDetail key={task.id} task={task} stage={taskColumn?.stage} preview
          management={{ projectId, onBusyChange: setCommentBusy }} />
      ) : editor && (
        <TaskForm
          key={editor.id}
          formId={formId}
          projectId={projectId}
          editor={editor}
          columns={columns}
          pending={pending}
          onSave={submit}
          onInvalid={() => setError("invalid")}
          onReadyChange={setFormReady}
          onBusyChange={setUploading}
        />
      )}
      {editor && error && <p role="alert" className="mt-3">{t(error)}</p>}
    </Dialog>
  </div>;
}
