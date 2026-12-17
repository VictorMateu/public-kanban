import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "../components/shared/skeleton";
import { OverviewActivity } from "../components/overview/overview-activity";
import { OverviewMetrics } from "../components/overview/overview-metrics";
import { getOverviewActivity, getOverviewSummary } from "../lib/overview/queries";
import styles from "../components/overview/overview.module.css";

function OverviewSkeleton({ label }: { label: string }) {
  return (
    <Skeleton label={label} className="flex flex-1 flex-col gap-[var(--overview-gap)]">
      <div>
        <div className="h-8 w-32 rounded-full bg-foreground/10" />
        <div className="mt-2 h-3 w-2/5 rounded-full bg-foreground/10" />
        <div className={styles.projectMetrics}>
          {[0, 1, 2, 3].map(index => (
            <div key={index} className="space-y-3 rounded-2xl bg-surface/90 p-4">
              <div className="h-4 w-1/2 rounded-full bg-pine/15" />
              <div className="h-9 w-9 rounded-xl bg-foreground/10" />
            </div>
          ))}
        </div>
      </div>
      <div className={styles.content}>
        <div className={`${styles.taskPanel} gap-4 rounded-3xl bg-surface/80`}>
          {[0, 1, 2].map(index => <div key={index} className="min-h-12 flex-1 rounded-xl bg-foreground/10" />)}
        </div>
        <div className={`${styles.activityPanel} min-h-64 gap-5 rounded-3xl bg-surface/80`}>
          <div className="h-7 w-2/5 rounded-full bg-pine/15" />
          <div className={`${styles.activityPlot} bg-foreground/5`} />
        </div>
      </div>
    </Skeleton>
  );
}

async function OverviewData() {
  const summaryQuery = getOverviewSummary();
  const [t, summary, activity] = await Promise.all([
    getTranslations("Overview"),
    summaryQuery,
    getOverviewActivity(summaryQuery),
  ]);
  return <>
    <OverviewMetrics entity="projects" counts={summary?.projects} />
    <div className={styles.content}>
      <OverviewMetrics entity="tasks" counts={summary?.tasks} />
      <OverviewActivity data={activity} />
    </div>
    {!summary && <p role="status" className="self-center rounded-2xl bg-surface px-4 py-1 text-center text-sm text-foreground">{t("metricsUnavailable")}</p>}
  </>;
}

export default async function Home() {
  const [t, common] = await Promise.all([getTranslations("Overview"), getTranslations("Common")]);
  return (
    <main
      id="main-content"
      aria-label={common("mainContent")}
      tabIndex={-1}
      className={`${styles.overview} mx-auto w-full flex-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus`}
    >
      <header className={`garden-banner ${styles.introduction}`}>
        <p className={`${styles.eyebrow} text-sm tracking-widest text-foreground/75 uppercase`}>{common("appName")}</p>
        <h1 className="text-balance">{t("title")}</h1>
        <p className={`${styles.description} text-pretty text-foreground/80`}>{t("description")}</p>
        <a href="https://victormateulopez.com" className={`${styles.website} inline-flex min-h-11 max-w-full items-center gap-2 rounded-full bg-accent px-5 transition-colors hover:bg-surface-highlight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus`}>
          {t("personalWebsite")}
          <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4 shrink-0"><path d="M7 17 17 7M7 7h10v10" /></svg>
        </a>
      </header>
      <Suspense fallback={<OverviewSkeleton label={t("loading")} />}>
        <OverviewData />
      </Suspense>
    </main>
  );
}
