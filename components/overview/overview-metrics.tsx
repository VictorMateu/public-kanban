import { getFormatter, getTranslations } from "next-intl/server";
import type { OverviewSummary } from "../../lib/overview/queries";
import styles from "./overview.module.css";

type MetricsProps = { entity: "projects"; counts: OverviewSummary["projects"] | undefined }
  | { entity: "tasks"; counts: OverviewSummary["tasks"] | undefined };

export async function OverviewMetrics(props: MetricsProps) {
  const [t, format] = await Promise.all([getTranslations("Overview"), getFormatter()]);
  const { entity, counts } = props;
  const compact = entity === "tasks";
  const metrics = compact
    ? [["taskTotal", counts?.total], ["taskOpen", counts?.open], ["taskCompleted", counts?.completed]] as const
    : [["projectTotal", counts?.total], ["projectOpen", counts?.open], ["projectCompleted", counts?.completed], ["projectCanceled", counts?.canceled]] as const;
  const headingId = `overview-${entity}`;

  return (
    <section aria-labelledby={headingId} className={compact ? `${styles.taskPanel} min-w-0 rounded-3xl border border-border/15 bg-surface/90 shadow-panel` : undefined}>
      <h2 id={headingId} className={styles.sectionTitle}>{t(entity)}</h2>
      {!compact && <p className="text-sm text-foreground/75">{t("publicBoardScope")}</p>}
      <dl className={compact ? styles.taskMetrics : styles.projectMetrics}>
        {metrics.map(([label, value], index) => (
          <div key={label} className={compact
            ? `${styles.taskMetric} flex min-w-0 flex-col`
            : `${styles.projectMetric} flex min-w-0 flex-col rounded-2xl border border-border/10 shadow-panel ${index === 0 ? "bg-surface-highlight" : index === 2 ? "bg-surface-positive" : "bg-surface/90"}`}
          >
            <dt className="text-base text-foreground/80">
              {t(label)}
              {!compact && (
                <svg className={styles.botanical} aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {label === "projectTotal" && <path d="M8 23h32v6H8zM11 29l4 14h18l4-14M24 23C24 10 16 7 6 8q2 13 17 11M24 22Q22 5 41 4q-1 14-17 13" />}
                  {label === "projectOpen" && <path d="M7 42q15-8 34 0M24 38Q21 12 41 6q2 20-16 19M23 32Q4 32 5 15q18 1 18 17" />}
                  {label === "projectCompleted" && <><path d="M24 27v17q1-12 15-12-2 10-15 10M24 39Q10 38 9 29q13-1 15 10M18 10a6 6 0 1 1 12 0 6 6 0 1 1 4 11 6 6 0 1 1-10 6 6 6 0 1 1-10-6 6 6 0 1 1 4-11Z" /><circle cx="24" cy="17" r="5" /></>}
                  {label === "projectCanceled" && <path d="M6 43Q14 29 32 19M12 35Q5 13 40 6q4 33-28 29M21 27l1-9m-5 13 12-1" />}
                </svg>
              )}
            </dt>
            <dd className={`${styles.metricValue} tabular-nums`}>
              {value === undefined ? <>
                <span aria-hidden="true">&mdash;</span>
                <span className="sr-only">{t("unavailableValue")}</span>
              </> : format.number(value)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
