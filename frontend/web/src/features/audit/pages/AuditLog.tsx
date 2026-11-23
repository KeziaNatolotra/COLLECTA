import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Activity, ArrowUpRight, Clock3, Search, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import api from "@/services/api";
import Loading from "@/components/ui/Loading";
import PaginationControls from "@/components/ui/PaginationControls";
import { extractApiPage } from "@/services/pagination";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";
import { actorName, auditActionLabel, formatAuditDate, type AuditEntry } from "../audit";
import "./Audit.css";

export default function AuditLog() {
  const { t, language } = useLanguage();
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [page, setPage] = useState(1);
  const [hasMorePages, setHasMorePages] = useState(false);
  const [search, setSearch] = useState("");
  const [loadedPage, setLoadedPage] = useState<number | null>(null);
  const [error, setError] = useState("");
  const loading = loadedPage !== page;

  useEffect(() => {
    let active = true;

    api.get("/api/audit", { params: { page } })
      .then(({ data }) => {
        if (!active) return;
        const result = extractApiPage<AuditEntry>(data);
        setEntries(result.items);
        setHasMorePages(result.pagination.hasMorePages);
        setError("");
        setLoadedPage(page);
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        setEntries([]);
        setHasMorePages(false);
        setError(
          axios.isAxiosError(caughtError)
            ? caughtError.response?.data?.message ?? t("Impossible de charger le journal d’audit.")
            : t("Impossible de charger le journal d’audit."),
        );
        setLoadedPage(page);
      });

    return () => {
      active = false;
    };
  }, [page, t]);

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLocaleLowerCase(language === "fr" ? "fr" : "mg");
    if (!query) return entries;

    return entries.filter((entry) => [
      entry.action,
      entry.description,
      entry.subject_type,
      entry.subject_id,
      entry.actor?.nom,
      entry.actor?.prenom,
      entry.actor?.email,
      entry.ip_address,
    ].some((value) => String(value ?? "").toLocaleLowerCase().includes(query)));
  }, [entries, language, search]);

  const locale = localeForLanguage(language);

  return (
    <section className="audit-page">
      <header className="audit-heading">
        <div className="audit-heading-icon"><ShieldCheck size={23} /></div>
        <div className="audit-heading-copy">
          <span className="audit-eyebrow">{t("Sécurité et traçabilité")}</span>
          <h1>{t("Journal d’audit")}</h1>
          <p>{t("Consultez les actions enregistrées et leur contexte.")}</p>
        </div>
      </header>

      <section className="audit-summary" aria-label={t("Résumé du journal d’audit")}>
        <article className="audit-summary-card">
          <span className="audit-summary-icon"><Activity size={18} /></span>
          <div><strong>{entries.length}</strong><span>{t("Événements affichés")}</span></div>
        </article>
        <article className="audit-summary-card">
          <span className="audit-summary-icon is-muted"><Clock3 size={18} /></span>
          <div><strong>{t("Page")} {page}</strong><span>{t("Historique paginé")}</span></div>
        </article>
      </section>

      <section className="audit-panel">
        <div className="audit-panel-heading">
          <div>
            <h2>{t("Activité récente")}</h2>
            <p>{t("Les entrées sont présentées de la plus récente à la plus ancienne.")}</p>
          </div>
          <label className="audit-search">
            <Search size={17} aria-hidden="true" />
            <span className="audit-visually-hidden">{t("Rechercher dans cette page")}</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("Rechercher dans cette page")}
            />
          </label>
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}
        {loading ? (
          <Loading label={t("Chargement du journal d’audit…")} />
        ) : error ? null : filteredEntries.length === 0 ? (
          <p className="audit-empty" role="status">
            {entries.length === 0 ? t("Aucune activité enregistrée.") : t("Aucun résultat pour cette recherche.")}
          </p>
        ) : (
          <div className="audit-table-wrap">
            <table className="audit-table">
              <thead>
                <tr>
                  <th>{t("Action")}</th>
                  <th>{t("Utilisateur")}</th>
                  <th>{t("Élément concerné")}</th>
                  <th>{t("Adresse IP")}</th>
                  <th>{t("Date")}</th>
                  <th><span className="audit-visually-hidden">{t("Détail")}</span></th>
                </tr>
              </thead>
              <tbody>
                {filteredEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      <span className="audit-action">{t(auditActionLabel(entry.action))}</span>
                      {entry.description && <span className="audit-description">{entry.description}</span>}
                    </td>
                    <td>
                      <strong className="audit-actor-name">{actorName(entry.actor, t("Utilisateur supprimé"))}</strong>
                      {entry.actor?.email && <span className="audit-secondary">{entry.actor.email}</span>}
                    </td>
                    <td>
                      {entry.subject_type ? entry.subject_type.split("\\").pop() : t("Non précisé")}
                      {entry.subject_id != null && <span className="audit-secondary">#{entry.subject_id}</span>}
                    </td>
                    <td>{entry.ip_address ?? "—"}</td>
                    <td className="audit-date">{formatAuditDate(entry.created_at, locale)}</td>
                    <td>
                      <Link className="audit-detail-link" to={`/audit/${entry.id}`} aria-label={`${t("Voir le détail")} #${entry.id}`}>
                        <ArrowUpRight size={17} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && entries.length > 0 && (
          <div className="audit-pagination">
            <span>{t("Résultats affichés")} : {filteredEntries.length} / {entries.length}</span>
            <PaginationControls
              page={page}
              hasNextPage={hasMorePages}
              onPageChange={(nextPage) => {
                setError("");
                setPage(nextPage);
              }}
            />
          </div>
        )}
      </section>
    </section>
  );
}
