import { useTranslations } from "next-intl";
import { Skeleton } from "../shared/skeleton";

export function EditorLoading() {
  const t = useTranslations("Editor");
  return (
    <Skeleton label={t("loading")} className="space-y-4 rounded-2xl border border-border/15 bg-surface p-4">
      <div className="h-10 w-2/3 rounded-xl bg-pine/10" />
      <div className="h-32 rounded-xl bg-foreground/5" />
    </Skeleton>
  );
}
