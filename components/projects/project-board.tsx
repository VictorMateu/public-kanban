import { listManagedColumns, listPublishedColumns } from "../../lib/columns/queries";
import { listManagedTasks, listPublishedTasks } from "../../lib/tasks/queries";
import { boardStageSchema } from "../../lib/tasks/schemas";
import { PublicBoard } from "../tasks/public-board";
import { ManagedBoard } from "../tasks/managed-board";
import { Skeleton, TextSkeleton } from "../shared/skeleton";
import styles from "../tasks/task-board.module.css";

export function BoardSkeleton({ label }: { label: string }) {
  return (
    <Skeleton label={label} className={`${styles.columns} grid min-h-0 flex-1 gap-4`}>
      {boardStageSchema.options.map((stage, index) => (
        <div key={stage} data-stage={stage} className={`${styles.column} overflow-hidden rounded-3xl border`}>
          <div className={`${styles.columnHeader} p-5`}>
            <div className="h-5 w-1/2 rounded-full bg-foreground/15" />
          </div>
          <div className={index === 0 ? "p-3" : "hidden p-3 min-[83rem]:block"}>
            <TextSkeleton />
          </div>
        </div>
      ))}
    </Skeleton>
  );
}

export async function ProjectBoard({ projectId, administrator = false }: { projectId: string; administrator?: boolean }) {
  const [columns, tasks] = await Promise.all([
    administrator ? listManagedColumns(projectId) : listPublishedColumns(projectId),
    administrator ? listManagedTasks(projectId) : listPublishedTasks(projectId),
  ]);

  return administrator
    ? <ManagedBoard projectId={projectId} columns={columns} tasks={tasks} />
    : <PublicBoard columns={columns} tasks={tasks.map(({ id, column_id, title, description, description_content, priority, due_date, completed_on, is_hidden, is_system, tags }) => ({
        id, column_id, title, description, description_content, priority, due_date, completed_on, is_hidden, is_system, tags,
      }))} />;
}
