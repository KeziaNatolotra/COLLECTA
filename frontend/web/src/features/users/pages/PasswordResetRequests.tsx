import { useEffect, useState } from "react";
import axios from "axios";
import { Check, KeyRound, X } from "lucide-react";
import api from "@/services/api";
import Loading from "@/components/ui/Loading";
import PaginationControls from "@/components/ui/PaginationControls";
import { extractApiPage } from "@/services/pagination";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";
import "./PasswordResetRequests.css";

interface PasswordResetRequest {
  id: number;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  reviewed_at: string | null;
  user: {
    nom: string;
    prenom: string | null;
    email: string;
  };
  reviewer: {
    nom: string;
    prenom: string | null;
  } | null;
}

export default function PasswordResetRequests() {
  const { t, language } = useLanguage();
  const [requests, setRequests] = useState<PasswordResetRequest[]>([]);
  const [page, setPage] = useState(1);
  const [hasMorePages, setHasMorePages] = useState(false);
  const [loadedPage, setLoadedPage] = useState<number | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const loading = loadedPage !== page;
  const locale = localeForLanguage(language);

  useEffect(() => {
    let active = true;

    api.get("/api/password-reset-requests", { params: { page } })
      .then(({ data }) => {
        if (!active) return;
        const result = extractApiPage<PasswordResetRequest>(data);
        setRequests(result.items);
        setHasMorePages(result.pagination.hasMorePages);
        setError("");
        setLoadedPage(page);
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        setRequests([]);
        setHasMorePages(false);
        setError(
          axios.isAxiosError(caughtError)
            ? caughtError.response?.data?.message ?? t("Impossible de charger les demandes de réinitialisation.")
            : t("Impossible de charger les demandes de réinitialisation."),
        );
        setLoadedPage(page);
      });

    return () => {
      active = false;
    };
  }, [page, reloadToken, t]);

  const review = async (request: PasswordResetRequest, action: "approve" | "reject") => {
    const confirmation = action === "approve"
      ? t("Approuver cette demande et envoyer le lien de réinitialisation ?")
      : t("Refuser cette demande de réinitialisation ?");

    if (!window.confirm(confirmation)) return;

    setBusyId(request.id);
    setMessage("");
    setError("");

    try {
      const { data } = await api.post(
        `/api/password-reset-requests/${request.id}/${action}`,
      );
      setMessage(data.message ?? t("La demande a été traitée."));
      setReloadToken((current) => current + 1);
    } catch (caughtError) {
      setError(
        axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ?? t("La demande n'a pas pu être traitée.")
          : t("La demande n'a pas pu être traitée."),
      );
    } finally {
      setBusyId(null);
    }
  };

  const formatDate = (value: string | null) => {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString(locale);
  };

  const userName = (request: PasswordResetRequest) =>
    [request.user.prenom, request.user.nom].filter(Boolean).join(" ") || request.user.email;

  return (
    <section className="password-reset-requests-page">
      <header className="password-reset-requests-heading">
        <span className="password-reset-requests-icon"><KeyRound size={22} /></span>
        <div>
          <span className="password-reset-requests-eyebrow">{t("Administration")}</span>
          <h1>{t("Demandes de réinitialisation")}</h1>
          <p>{t("Examinez les demandes avant d’envoyer un lien de réinitialisation.")}</p>
        </div>
      </header>

      <section className="password-reset-requests-panel">
        <h2>{t("Demandes de mot de passe")}</h2>
        {message && <p className="password-reset-requests-message" role="status">{message}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}

        {loading ? (
          <Loading label={t("Chargement des demandes de réinitialisation…")} />
        ) : error ? null : requests.length === 0 ? (
          <p className="password-reset-requests-empty" role="status">
            {t("Aucune demande de réinitialisation.")}
          </p>
        ) : (
          <div className="password-reset-requests-table-wrap">
            <table className="password-reset-requests-table">
              <thead>
                <tr>
                  <th>{t("Utilisateur")}</th>
                  <th>{t("Date de la demande")}</th>
                  <th>{t("État")}</th>
                  <th>{t("Traitée par")}</th>
                  <th>{t("Date de traitement")}</th>
                  <th>{t("Actions")}</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr key={request.id} id={`request-${request.id}`}>
                    <td>
                      <strong>{userName(request)}</strong>
                      <span className="password-reset-requests-secondary">{request.user.email}</span>
                    </td>
                    <td>{formatDate(request.created_at)}</td>
                    <td>
                      <span className={`password-reset-requests-status is-${request.status}`}>
                        {t(request.status === "pending"
                          ? "En attente"
                          : request.status === "approved" ? "Approuvée" : "Refusée")}
                      </span>
                    </td>
                    <td>
                      {request.reviewer
                        ? [request.reviewer.prenom, request.reviewer.nom].filter(Boolean).join(" ")
                        : "—"}
                    </td>
                    <td>{formatDate(request.reviewed_at)}</td>
                    <td>
                      {request.status === "pending" ? (
                        <div className="password-reset-requests-actions">
                          <button
                            type="button"
                            className="password-reset-requests-approve"
                            disabled={busyId !== null}
                            onClick={() => review(request, "approve")}
                          >
                            <Check size={15} aria-hidden="true" />
                            {t("Valider")}
                          </button>
                          <button
                            type="button"
                            className="password-reset-requests-reject"
                            disabled={busyId !== null}
                            onClick={() => review(request, "reject")}
                          >
                            <X size={15} aria-hidden="true" />
                            {t("Refuser")}
                          </button>
                        </div>
                      ) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && requests.length > 0 && (
          <div className="password-reset-requests-pagination">
            <span>{t("Page")} {page}</span>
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
