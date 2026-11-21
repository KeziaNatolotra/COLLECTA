import "./PageStatistics.css";
import { useLanguage } from "@/i18n/LanguageProvider";

export interface PageStatistic {
  label: string;
  value: string | number;
}

interface PageStatisticsProps {
  items: PageStatistic[];
}

export default function PageStatistics({ items }: PageStatisticsProps) {
  const { t } = useLanguage();

  if (items.length === 0) return null;

  return (
    <section className="page-statistics" aria-label={t("Statistiques des éléments affichés")}>
      {items.map((item) => (
        <article className="page-statistics-card" key={item.label}>
          <span className="page-statistics-label">{t(item.label)}</span>
          <strong className="page-statistics-value">{item.value}</strong>
        </article>
      ))}
    </section>
  );
}
