import ResourcePage from "@/components/resource/ResourcePage";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function RevenueStateReport() {
  const { t } = useLanguage();

  return (
    <ResourcePage
      title={t("État des recettes")}
      endpoint="/api/reports/revenues"
      mode="list"
      basePath="/rapports/etat-recettes"
      collectionKey="data"
      exportUrl="/api/reports/revenues/export"
    />
  );
}
