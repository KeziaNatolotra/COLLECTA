import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import "./Report.css";


const reports = [
  { label: "Recettes et obligations", path: "/rapports/recettes" },
  { label: "État des recettes", path: "/rapports/etat-recettes" },
  { label: "Contribuables", path: "/rapports/contribuables" },
  { label: "Obligations en retard", path: "/rapports/retards" },
  { label: "Contrôles terrain", path: "/rapports/controles" },
  { label: "Taxes", path: "/rapports/taxes" },
  { label: "Zones", path: "/rapports/zones" },
  { label: "Agents", path: "/rapports/agents" },
  { label: "Paiements et transactions", path: "/rapports/paiements" },
];

export default function Report() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const currentYear = new Date().getFullYear();
  const [search, setSearch] = useState("");
  const [month, setMonth] = useState("");

  const filteredReports = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fr");
    if (!query) return reports;
    return reports.filter((report) =>
      t(report.label).toLocaleLowerCase("fr").includes(query),
    );
  }, [search, t]);

  const openReport = (path: string) => {
    const params = new URLSearchParams();
    if (month) {
      params.set("period", "month");
      params.set("date", `${currentYear}-${month.padStart(2, "0")}-01`);
    }
    navigate(params.size ? `${path}?${params.toString()}` : path);
  };

  return (
    <section className="reports-page">
      <header className="reports-header">
        <div>
          <p className="reports-eyebrow">{t("Centre d’analyse")}</p>
          <h2>{t("Rapports")}</h2>
        </div>
      </header>

      <div className="reports-stats" aria-label={t("Statistiques des rapports")}>
        <article className="reports-stat-card">
          <div>
            <span>{t("Types de rapports disponibles")}</span>
            <strong>{reports.length}</strong>
          </div>
        </article>
        <article className="reports-stat-card">
          <div>
            <span>{t("Année en cours")}</span>
            <strong>{currentYear}</strong>
          </div>
        </article>
      </div>

      <div className="reports-toolbar">
        <label className="reports-search">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("Rechercher un rapport")}
            aria-label={t("Rechercher un rapport")}
          />
        </label>
        <label className="reports-period">
          <span>{t("Période")}</span>
          <select value={month} onChange={(event) => setMonth(event.target.value)}>
            <option value="">{t("Toute l’année")}</option>
            {[
              "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
              "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
            ].map((label, index) => (
              <option key={label} value={String(index + 1)}>
                {t(label)} {currentYear}
              </option>
            ))}
          </select>
        </label>
      </div>

      {filteredReports.length === 0 ? (
        <p className="reports-empty">{t("Aucun rapport ne correspond à votre recherche.")}</p>
      ) : (
        <div className="reports-grid">
          {filteredReports.map((report) => (
            <button
              type="button"
              className="report-card"
              key={report.path}
              onClick={() => openReport(report.path)}
              aria-label={`${t("Consulter")} ${t(report.label)}`}
            >
              <span className="report-card-title">{t(report.label)}</span>
              <span className="report-card-action">
                {t("Consulter")}
                <ArrowRight size={16} aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
