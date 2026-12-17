"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import type { KanbanColumn } from "../../lib/columns/queries";
import { archivePageSchema, type ArchivePage } from "../../lib/tasks/archive";
import { Dialog } from "../shared/dialog";
import { Skeleton, TextSkeleton } from "../shared/skeleton";
import { TaskDetail } from "./task-detail";

type ArchiveProps = { projectId: string; columns: KanbanColumn[] };

export function ArchivedTasks({ projectId, columns }: ArchiveProps) {
  const t = useTranslations("TaskManagement");
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        ref={trigger}
        type="button"
        data-open-archive=""
        aria-haspopup="dialog"
        aria-controls={id}
        aria-expanded={open}
        className="project-secondary-action"
        onClick={() => setOpen(true)}
      >
        {t("archivedTasks")}
      </button>
      <Dialog
        id={id}
        title={t("archivedTasks")}
        closeLabel={t("close")}
        open={open}
        triggerRef={trigger}
        onClose={() => setOpen(false)}
      >
        {open && (
          <ArchiveList
            key={projectId}
            projectId={projectId}
            columns={columns}
          />
        )}
      </Dialog>
    </>
  );
}

function ArchiveList({ projectId, columns }: ArchiveProps) {
  const t = useTranslations("TaskManagement");
  const common = useTranslations("Common");
  const [{ tasks, next }, setPage] = useState<ArchivePage>({
    tasks: [],
    next: null,
  });
  const [status, setStatus] = useState<
    "initial" | "loading" | "ready" | "error"
  >("initial");
  const loading = status === "initial" || status === "loading";
  const more = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const focusIndex = useRef<number | null>(null);

  useEffect(() => {
    if (!loading) return;
    const controller = new AbortController();
    const url = new URL(`/task-archive/${projectId}`, window.location.origin);
    if (next) {
      url.searchParams.set("before", next.archived_at);
      url.searchParams.set("afterId", next.id);
    }
    async function load() {
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error("Unable to load archived tasks.");
        const body: unknown = await response.json();
        const page = archivePageSchema.parse(body);
        if (controller.signal.aborted) return;
        if (document.activeElement === more.current)
          focusIndex.current = tasks.length;
        setPage({ tasks: [...tasks, ...page.tasks], next: page.next });
        setStatus("ready");
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }
    void load();
    return () => controller.abort();
  }, [projectId, loading, next, tasks]);

  useEffect(() => {
    if (focusIndex.current !== null) {
      list.current?.children[focusIndex.current]
        ?.querySelector("summary")
        ?.focus();
      focusIndex.current = null;
    }
    const button = more.current;
    if (!button || status !== "ready" || !next || !window.IntersectionObserver)
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setStatus("loading");
      },
      {
        root: button.closest(".project-dialog-body"),
        rootMargin: "0px 0px 200px",
      },
    );
    observer.observe(button);
    return () => observer.disconnect();
  }, [status, next]);

  return (
    <div className="space-y-4">
      <ul ref={list} className="space-y-2">
        {tasks.map((task) => (
          <ArchiveItem key={task.id} task={task} columns={columns} />
        ))}
      </ul>
      {loading && !tasks.length ? (
        <Skeleton label={t("archiveLoading")} className="space-y-2">
          <TextSkeleton compact />
          <TextSkeleton compact />
          <TextSkeleton compact />
        </Skeleton>
      ) : (
        <p role="status" className="text-sm">
          {loading && t("archiveLoading")}
          {status === "error" && t("archiveUnavailable")}
          {status === "ready" && !next && t(tasks.length ? "archiveEnd" : "archiveEmpty")}
        </p>
      )}
      {(next || status === "error" || status === "loading") && (
        <button
          ref={more}
          type="button"
          className="project-secondary-action"
          aria-disabled={status === "loading"}
          onClick={() => {
            if (status !== "loading") setStatus("loading");
          }}
        >
          {status === "error" ? common("retry") : t("archiveMore")}
        </button>
      )}
    </div>
  );
}

function ArchiveItem({
  task,
  columns,
}: {
  task: ArchivePage["tasks"][number];
  columns: KanbanColumn[];
}) {
  const t = useTranslations("TaskManagement");
  const format = useFormatter();
  // Keep the selected tab after the first expansion.
  const [expanded, setExpanded] = useState<boolean>();
  return (
    <li>
      <details
        className="rounded-2xl border border-border/20 bg-surface-warm/40"
        onToggle={(event) => setExpanded(event.currentTarget.open)}
      >
        <summary className="min-h-11 cursor-pointer rounded-2xl px-4 py-3 focus-visible:outline-2 focus-visible:outline-focus">
          <span className="wrap-anywhere">{task.title}</span>
          {task.archived_at && (
            <span className="mt-1 block text-sm text-foreground/80">
              {t("archivedOn")}{" "}
              <time dateTime={task.archived_at}>
                {format.dateTime(new Date(task.archived_at), {
                  dateStyle: "medium",
                  timeZone: "UTC",
                })}
              </time>
            </span>
          )}
        </summary>
        {expanded !== undefined && (
          <div className="min-w-0 space-y-4 border-t border-border/15 px-4 py-3">
            <TaskDetail
              task={task}
              stage={columns.find(({ id }) => id === task.column_id)?.stage}
              preview
              expanded={expanded}
            />
          </div>
        )}
      </details>
    </li>
  );
}
