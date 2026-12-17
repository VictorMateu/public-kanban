import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { EmptyState } from "../shared/empty-state";
import { Skeleton } from "../shared/skeleton";
import { ProjectCard } from "./project-card";
import { listCancellationReasons, listManagedProjects, listPublishedProjects } from "../../lib/projects/queries";
import { getRenderAdminClient } from "../../lib/auth/render";
import { ProjectManagement } from "./project-management";
import { isSupabaseConfigured } from "../../lib/supabase/env";

const catalogGrid = "grid grid-cols-[repeat(auto-fill,minmax(min(100%,18.75rem),1fr))] gap-5";

function CatalogSkeleton({ label }: { label: string }) {
  return (
    <Skeleton label={label} className={catalogGrid}>
      {[0, 1, 2].map(index => (
        <div key={index} className="overflow-hidden rounded-2xl border border-border/15 bg-surface shadow-panel">
          <div className="aspect-video bg-surface-warm" />
          <div className="space-y-4 p-5">
            <div className="h-6 w-2/3 rounded-full bg-pine/15" />
            <div className="h-6 w-1/3 rounded-full bg-accent/30" />
            <div className="h-3 rounded-full bg-foreground/10" />
            <div className="h-3 w-3/4 rounded-full bg-foreground/10" />
          </div>
        </div>
      ))}
    </Skeleton>
  );
}

async function Projects({ administrator }: { administrator: boolean }) {
  const t = await getTranslations("Home");
  if (!isSupabaseConfigured()) {
    return <EmptyState title={t("unavailableTitle")} description={t("unavailableDescription")} />;
  }
  const projects = administrator ? await listManagedProjects() : await listPublishedProjects();
  if (!projects.length) {
    return <EmptyState title={t(administrator ? "managedEmptyTitle" : "emptyTitle")} description={t(administrator ? "managedEmptyDescription" : "emptyDescription")} />;
  }
  const cancelledIds = projects.filter((project) => project.status === "cancelled" && (administrator || !project.is_hidden)).map(({ id }) => id);
  const reasons = await listCancellationReasons(cancelledIds, administrator);
  return (
    <ul aria-label={t(administrator ? "managedProjects" : "publishedProjects")} className={catalogGrid}>
      {projects.map((project, index) => <li key={project.id} className="min-w-0"><ProjectCard project={project} showVisibility={administrator} cancellationReason={reasons.get(project.id)} coverVariant={index % 3} /></li>)}
    </ul>
  );
}

export async function ProjectList() {
  const t = await getTranslations("Home");
  const administrator = Boolean(await getRenderAdminClient());
  return (
    <main id="main-content" className="mx-auto w-full max-w-7xl flex-1 @container px-5 pt-7 pb-12 sm:px-10 sm:pt-10">
      <header className="garden-banner flex flex-col items-start gap-4">
        <div>
          <h1 className="text-4xl text-balance sm:text-5xl">{t("projects")}</h1>
          <p className="mt-2 max-w-2xl text-lg leading-relaxed text-pretty text-foreground/90">{t("introduction")}</p>
        </div>
        {administrator && <ProjectManagement className="lg:shrink-0" triggerClassName="w-full lg:w-auto" />}
      </header>
      <section aria-labelledby="projects-heading" className="mt-6 sm:mt-8">
        <h2 id="projects-heading" className="sr-only">{t(administrator ? "managedProjects" : "publishedProjects")}</h2>
        <Suspense fallback={<CatalogSkeleton label={t("loading")} />}>
          <Projects administrator={administrator} />
        </Suspense>
      </section>
    </main>
  );
}
