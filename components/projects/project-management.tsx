"use client";

import { useId, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { plainTextDocument } from "../../lib/projects/rich-text";
import type { ProjectFormStatus } from "./project-form";
import { EditorLoading } from "../editor/editor-loading";
import { Dialog } from "../shared/dialog";

const ProjectForm = dynamic(() => import("./project-form").then((module) => module.ProjectForm), { loading: EditorLoading });

export function ProjectManagement({ className = "mt-6 w-full", triggerClassName = "" }: {
  className?: string; triggerClassName?: string;
}) {
  const t = useTranslations("ProjectForm");
  const [formStatus, setFormStatus] = useState<ProjectFormStatus>({ busy: false, pending: false, canSubmit: false });
  const busy = formStatus.busy;
  const [open, setOpen] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);

  return <div className={`flex justify-end text-left ${className}`}>
    <button ref={trigger} type="button" aria-haspopup="dialog" aria-expanded={open} aria-controls={id} onClick={() => setOpen(true)}
      className={`project-primary-action ${triggerClassName}`}>
      {t("newProject")}
    </button>
    <Dialog id={id} title={t("create")} closeLabel={t("closeForm")} open={open} busy={busy} triggerRef={trigger}
      onClose={() => setOpen(false)} onAfterClose={() => setFormStatus({ busy: false, pending: false, canSubmit: false })}
      actions={<button type="submit" form={id + "-form"} disabled={!formStatus.canSubmit} className="project-primary-action">{t(formStatus.pending ? "saving" : "create")}</button>}>
      <ProjectForm formId={id + "-form"} onStatusChange={setFormStatus} project={null} description={plainTextDocument(null)} objectives={plainTextDocument(null)} />
    </Dialog>
  </div>;
}
