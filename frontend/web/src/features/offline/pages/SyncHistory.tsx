import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function SyncHistory() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Historique des contrôles synchronisés")} endpoint="/api/sync/history" mode="list" basePath="/sync/history" collectionKey="data" />;
}
