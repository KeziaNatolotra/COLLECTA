import { Link } from "react-router-dom";
import { useLanguage } from "@/i18n/LanguageProvider";


const reports = [
  ["Recettes et obligations", "/rapports/recettes"],
  ["Contribuables", "/rapports/contribuables"],
  ["Obligations en retard", "/rapports/retards"],
  ["Contrôles terrain", "/rapports/controles"],
  ["Taxes", "/rapports/taxes"],
  ["Zones", "/rapports/zones"],
  ["Agents", "/rapports/agents"],
  ["Paiements et transactions", "/rapports/paiements"],
];

export default function Report() {
  const { t } = useLanguage();
  return (
    <section className="resource-page">
      <header className="page-header"><h2>{t("Rapports")}</h2></header>
      <ul>{reports.map(([label, path]) => <li key={path}><Link to={path}>{t(label)}</Link></li>)}</ul>
    </section>
  );
}
