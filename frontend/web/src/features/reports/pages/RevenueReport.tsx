import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function RevenueReport() {
  const { t } = useLanguage();
  return <ResourcePage title={t("Obligations fiscales (paiements hors périmètre)")} endpoint="/api/reports/obligations" mode="list" basePath="/rapports/recettes" collectionKey="data" exportUrl="/api/reports/obligations/export" />;
}
