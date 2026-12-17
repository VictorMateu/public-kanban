import { useTranslations } from "next-intl";

export function EditorLoading() {
  const t = useTranslations("Editor");
  return <p role="status">{t("loading")}</p>;
}
