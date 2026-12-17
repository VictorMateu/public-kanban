import { getTranslations } from "next-intl/server";
import { OverviewActivity } from "../components/overview/overview-activity";
import { OverviewMetrics } from "../components/overview/overview-metrics";
import { getOverviewActivity, getOverviewSummary } from "../lib/overview/queries";
import styles from "../components/overview/overview.module.css";

export default async function Home() {
  const summaryQuery = getOverviewSummary();
  const [t, common, summary, activity] = await Promise.all([
    getTranslations("Overview"),
    getTranslations("Common"),
    summaryQuery,
    getOverviewActivity(summaryQuery),
  ]);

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
      <OverviewMetrics entity="projects" counts={summary?.projects} />
      <div className={styles.content}>
        <OverviewMetrics entity="tasks" counts={summary?.tasks} />
        <OverviewActivity data={activity} />
      </div>
      {!summary && <p role="status" className="self-center rounded-2xl bg-surface px-4 py-1 text-center text-sm text-foreground">{t("metricsUnavailable")}</p>}
    </main>
  );
}
