import { useEffect, useState } from "react";
import axios from "axios";
import { ArrowLeft, Clock3, Globe2, UserRound } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import api from "@/services/api";
import Loading from "@/components/ui/Loading";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";
import { auditActionLabel, formatAuditDate, type AuditEntry } from "../audit";
import "./Audit.css";

function AuditValues({
  title,
  values,
  emptyLabel,
}: {
  title: string;
  values: Record<string, unknown> | null;
  emptyLabel: string;
}) {
  return (
    <section className="audit-values-card">
      <h2>{title}</h2>
      {values && Object.keys(values).length > 0 ? (
        <pre>{JSON.stringify(values, null, 2)}</pre>
      ) : (
        <p>{emptyLabel}</p>
      )}
    </section>
  );
}

export default function AuditDetail() {
  const { t, language } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const [entry, setEntry] = useState<AuditEntry | null>(null);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const locale = localeForLanguage(language);
  const loading = loadedId !== id;

  useEffect(() => {
    if (!id) return;

    let active = true;
    api.get<AuditEntry>(`/api/audit/${encodeURIComponent(id)}`)
      .then(({ data }) => {
        if (active) {
          setEntry(data);
          setError("");
          setLoadedId(id);
        }
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        setEntry(null);
        setError(
          axios.isAxiosError(caughtError)
            ? caughtError.response?.data?.message ?? t("Impossible de charger le détail de l’audit.")
            : t("Impossible de charger le détail de l’audit."),
        );
        setLoadedId(id);
      });

    return () => {
      active = false;
    };
  }, [id, t]);

  if (!id) return <p className="form-error" role="alert">{t("Identifiant d’audit manquant.")}</p>;
  if (loading) return <Loading label={t("Chargement du détail de l’audit…")} />;

  return (
    <section className="audit-page">
      <header className="audit-heading audit-heading-detail">
        <div className="audit-heading-icon"><Clock3 size={23} /></div>
        <div className="audit-heading-copy">
          <Link className="audit-back-link" to="/audit"><ArrowLeft size={16} /> {t("Retour au journal")}</Link>
          <span className="audit-eyebrow">{t("Détail de l’événement")}</span>
          <h1>{entry ? t(auditActionLabel(entry.action)) : t("Événement introuvable")}</h1>
          {entry && <p>#{entry.id} · {formatAuditDate(entry.created_at, locale)}</p>}
        </div>
      </header>

      {error && <p className="form-error" role="alert">{error}</p>}
      {entry && (
        <>
          <section className="audit-detail-grid">
            <article className="audit-detail-card">
              <span className="audit-detail-icon"><UserRound size={18} /></span>
              <div><span>{t("Utilisateur")}</span><strong>
                {entry.actor
                  ? `${entry.actor.prenom ?? ""} ${entry.actor.nom}`.trim() || entry.actor.email
                  : t("Utilisateur supprimé")}
              </strong>{entry.actor?.email && <small>{entry.actor.email}</small>}</div>
            </article>
            <article className="audit-detail-card">
              <span className="audit-detail-icon"><Globe2 size={18} /></span>
              <div><span>{t("Adresse IP")}</span><strong>{entry.ip_address ?? "—"}</strong></div>
            </article>
          </section>

          <section className="audit-panel audit-record-panel">
            <h2>{t("Informations de l’événement")}</h2>
            <dl className="audit-metadata">
              <div><dt>{t("Action")}</dt><dd>{entry.action}</dd></div>
              <div><dt>{t("Élément concerné")}</dt><dd>
                {entry.subject_type ? entry.subject_type.split("\\").pop() : t("Non précisé")}
                {entry.subject_id != null && ` #${entry.subject_id}`}
              </dd></div>
              <div><dt>{t("Date de création")}</dt><dd>{formatAuditDate(entry.created_at, locale)}</dd></div>
              <div><dt>{t("Dernière mise à jour")}</dt><dd>{formatAuditDate(entry.updated_at, locale)}</dd></div>
              <div className="audit-metadata-description"><dt>{t("Description")}</dt><dd>{entry.description || "—"}</dd></div>
            </dl>
          </section>

          <div className="audit-values-grid">
            <AuditValues title={t("Valeurs précédentes")} values={entry.old_values} emptyLabel={t("Aucune valeur précédente.")} />
            <AuditValues title={t("Nouvelles valeurs")} values={entry.new_values} emptyLabel={t("Aucune nouvelle valeur.")} />
          </div>
        </>
      )}
    </section>
  );
}
