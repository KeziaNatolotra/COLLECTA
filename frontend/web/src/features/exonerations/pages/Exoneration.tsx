import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { useOutletContext } from "react-router-dom";
import api from "@/services/api";
import Loading from "@/components/ui/Loading";
import Modal from "@/components/ui/Modal";
import PaginationControls from "@/components/ui/PaginationControls";
import PageStatistics from "@/components/ui/PageStatistics";
import { confirmAction, notify } from "@/services/alerts";
import "@/features/users/pages/UserModals.css";
import "./Exoneration.css";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface ObligationItem {
  id: number;
  date_echeance: string;
  montant_du: string | number;
  montant_paye: string | number;
  montant_exonere: string | number;
  reste_a_payer?: string;
  statut: string;
  taxe?: { libelle: string };
}

interface ExonerationItem {
  id: number;
  obligation_id: number;
  motif: string;
  document_available: boolean;
  montant_exonere: string;
  date_demande: string;
  statut: "en_attente" | "approuvee" | "rejetee";
  date_decision: string | null;
  date_inscription_comptable: string | null;
  demandeur?: { nom: string; prenom?: string | null };
  obligation?: {
    taxe?: { libelle: string };
    contribuable?: {
      nom: string;
      prenom?: string | null;
      contribuable?: { raison_sociale?: string | null };
    };
  };
}

interface EcritureComptable {
  id: number;
  obligation_id: number;
  montant: string;
  libelle: string;
  date_ecriture: string;
  obligation?: {
    taxe?: { libelle: string };
    contribuable?: {
      nom: string;
      prenom?: string | null;
      contribuable?: { raison_sociale?: string | null };
    };
  };
  comptable?: { nom: string; prenom?: string | null };
}

interface ExonerationResponse {
  exonerations: ExonerationItem[];
  exonerations_pagination?: {
    current_page: number;
    has_more_pages: boolean;
  } | null;
  ecritures_comptables: EcritureComptable[];
  ecritures_pagination?: {
    current_page: number;
    has_more_pages: boolean;
  } | null;
  obligations_ouvertes: ObligationItem[];
}

interface PageContext {
  user?: { role: string };
}

const statusLabels: Record<ExonerationItem["statut"], string> = {
  en_attente: "En attente",
  approuvee: "Approuvée",
  rejetee: "Refusée",
};

function remainingAmount(obligation: ObligationItem): number {
  return Number(
    obligation.reste_a_payer ??
      Number(obligation.montant_du) -
        Number(obligation.montant_paye) -
        Number(obligation.montant_exonere ?? 0),
  );
}

function taxpayerName(item: ExonerationItem | EcritureComptable): string {
  const user = item.obligation?.contribuable;
  return (
    user?.contribuable?.raison_sociale ||
    `${user?.nom ?? ""} ${user?.prenom ?? ""}`.trim() ||
    "Contribuable"
  );
}

export default function Exoneration() {
  const { t, language } = useLanguage();
  const { user } = useOutletContext<PageContext>();
  const role = user?.role ?? "";
  const isContributor = role === "contribuables";
  const isMunicipalManager = role === "responsable_commune";
  const isFinanceManager = role === "responsable_financière";

  const [data, setData] = useState<ExonerationResponse>({
    exonerations: [],
    ecritures_comptables: [],
    obligations_ouvertes: [],
  });
  const [selectedObligation, setSelectedObligation] = useState("");
  const [reason, setReason] = useState("");
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [previewDocumentUrl, setPreviewDocumentUrl] = useState<string | null>(null);
  const [requestError, setRequestError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);

  const load = async () => {
    try {
      const response = await api.get<ExonerationResponse>("/api/exonerations", {
        params: { page },
      });
      setData(response.data);
      setError("");
    } catch (caughtError: unknown) {
      setError(
        axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ??
              t("Impossible de charger les demandes d’exonération.")
          : t("Impossible de charger les demandes d’exonération."),
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    api.get<ExonerationResponse>("/api/exonerations", { params: { page } })
      .then(({ data: responseData }) => {
        if (active) {
          setData(responseData);
        }
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        setError(
          axios.isAxiosError(caughtError)
            ? caughtError.response?.data?.message ??
                t("Impossible de charger les demandes d’exonération.")
            : t("Impossible de charger les demandes d’exonération."),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page]);

  useEffect(() => () => {
    if (previewDocumentUrl) URL.revokeObjectURL(previewDocumentUrl);
  }, [previewDocumentUrl]);

  const submitRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setRequestError("");
    try {
      await api.post("/api/exonerations", {
        obligation_id: Number(selectedObligation),
        motif: reason.trim(),
      });
      setRequestModalOpen(false);
      setSelectedObligation("");
      setReason("");
      await load();
      void notify.success(t("Demande d’exonération envoyée"));
    } catch (caughtError: unknown) {
      setRequestError(
        axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ??
              "Impossible d’envoyer la demande d’exonération."
          : "Impossible d’envoyer la demande d’exonération.",
      );
    } finally {
      setSaving(false);
    }
  };

  const documentErrorMessage = (caughtError: unknown) =>
    axios.isAxiosError(caughtError)
      ? caughtError.response?.data?.message ?? "Impossible d’ouvrir le document PDF."
      : "Impossible d’ouvrir le document PDF.";

  const prepareDocument = async (item: ExonerationItem) => {
    await api.post(`/api/exonerations/${item.id}/document`, {});
    setData((current) => ({
      ...current,
      exonerations: current.exonerations.map((request) =>
        request.id === item.id ? { ...request, document_available: true } : request,
      ),
    }));
  };

  const previewDocument = async (item: ExonerationItem) => {
    try {
      await prepareDocument(item);
      const response = await api.get<Blob>(
        `/api/exonerations/${item.id}/document`,
        { responseType: "blob" },
      );
      setPreviewDocumentUrl(URL.createObjectURL(response.data));
    } catch (caughtError: unknown) {
      setError(documentErrorMessage(caughtError));
    }
  };

  const downloadDocument = async (item: ExonerationItem) => {
    try {
      await prepareDocument(item);
      const response = await api.get<Blob>(
        `/api/exonerations/${item.id}/document/download`,
        { responseType: "blob" },
      );
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `demande-exoneration-${item.id}.pdf`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (caughtError: unknown) {
      setError(documentErrorMessage(caughtError));
    }
  };

  const review = async (item: ExonerationItem, decision: "approve" | "reject") => {
    const verb = decision === "approve" ? "approuver" : "refuser";
    if (
      !(await confirmAction(
        `${decision === "approve" ? "Approuver" : "Refuser"} la demande ?`,
        `Confirmer que vous souhaitez ${verb} cette demande d’exonération ?`,
        decision === "approve" ? "Approuver" : "Refuser",
      ))
    ) return;
    setError("");
    try {
      await api.post(`/api/exonerations/${item.id}/${decision}`, {});
      await load();
      void notify.success(
        decision === "approve" ? t("Demande approuvée") : t("Demande refusée"),
      );
    } catch (caughtError: unknown) {
      setError(
        axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ?? `Impossible de ${verb} cette demande.`
          : `Impossible de ${verb} cette demande.`,
      );
    }
  };

  const register = async (item: ExonerationItem) => {
    setError("");
    try {
      await api.post(`/api/exonerations/${item.id}/register-in-ledger`, {});
      await load();
    } catch (caughtError: unknown) {
      setError(
        axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ??
              t("Impossible d’inscrire l’exonération dans le livre de comptes.")
          : t("Impossible d’inscrire l’exonération dans le livre de comptes."),
      );
    }
  };

  return (
    <section className="resource-page">
      <header className="page-header">
        <div>
          <h2>{t("Demandes d’exonération")}</h2>
          <p>
            
            {t("Toute exonération doit être motivée, approuvée par le responsable communal et inscrite par le responsable financier avant le recalcul du solde.")}
          </p>
        </div>
        {isContributor && (
          <button
            className="btn-primary"
            disabled={loading || data.obligations_ouvertes.length === 0}
            onClick={() => {
              setRequestError("");
              setRequestModalOpen(true);
            }}
            type="button"
          >
            
            {t("Demander une exonération")}
          </button>
        )}
      </header>

      {error && <p className="form-error" role="alert">{error}</p>}
      {isContributor && !loading && data.obligations_ouvertes.length === 0 && (
        <p role="status">{t("Aucune obligation ouverte ne permet de demander une exonération.")}</p>
      )}
      {loading ? (
        <Loading label={t("Chargement des exonérations...")} />
      ) : (
        <>
          <section>
            <h3>
              {isMunicipalManager
                ? t("Demandes d’exonération")
                : isFinanceManager
                  ? t("Suivi comptable des exonérations")
                  : t("Mes demandes d’exonération")}
            </h3>
            <PageStatistics items={[
              { label: "Demandes affichées", value: data.exonerations.length },
              { label: "En attente", value: data.exonerations.filter((item) => item.statut === "en_attente").length },
              { label: "Approuvées", value: data.exonerations.filter((item) => item.statut === "approuvee").length },
              { label: "Inscrites en comptabilité", value: data.exonerations.filter((item) => Boolean(item.date_inscription_comptable)).length },
            ]} />
            {data.exonerations.length === 0 ? (
              <p>{t("Aucune demande d’exonération.")}</p>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      {!isContributor && <th>{t("Contribuable")}</th>}
                      <th>{t("Obligation")}</th>
                      <th>{t("Montant demandé")}</th>
                      <th>{t("Motif")}</th>
                      <th>{t("Demande")}</th>
                      <th>{t("Document PDF")}</th>
                      <th>{t("Statut")}</th>
                      <th>{t("Inscription comptable")}</th>
                      {(isMunicipalManager || isFinanceManager) && <th>{t("Action")}</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {data.exonerations.map((item) => (
                      <tr key={item.id}>
                        {!isContributor && <td>{taxpayerName(item)}</td>}
                        <td>{item.obligation?.taxe?.libelle ?? `#${item.obligation_id}`}</td>
                        <td>{Number(item.montant_exonere).toLocaleString(localeForLanguage(language))} Ar</td>
                        <td>{item.motif}</td>
                        <td>{new Date(item.date_demande).toLocaleDateString(localeForLanguage(language))}</td>
                        <td>
                          <div className="modal-actions">
                            <button className="btn-secondary" type="button" onClick={() => void previewDocument(item)}>
                              {t("Visualiser")}
                            </button>
                            <button className="btn-secondary" type="button" onClick={() => void downloadDocument(item)}>
                              
                              {t("Télécharger PDF")}
                            </button>
                          </div>
                        </td>
                        <td>{t(statusLabels[item.statut])}</td>
                        <td>{t(item.date_inscription_comptable ? "Inscrite" : "En attente")}</td>
                        {(isMunicipalManager || isFinanceManager) && (
                          <td>
                            {isMunicipalManager && item.statut === "en_attente" && (
                              <div className="modal-actions">
                                <button className="btn-primary" type="button" onClick={() => void review(item, "approve")}>
                                  {t("Approuver")}
                                </button>
                                <button className="btn-secondary" type="button" onClick={() => void review(item, "reject")}>
                                  {t("Refuser")}
                                </button>
                              </div>
                            )}
                            {isFinanceManager &&
                              item.statut === "approuvee" &&
                              !item.date_inscription_comptable && (
                                <button className="btn-primary" type="button" onClick={() => void register(item)}>
                                  {t("Inscrire au livre")}
                                </button>
                              )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {(isFinanceManager || isContributor) && (
            <section>
              <h3>{t("Livre de comptes — exonérations inscrites")}</h3>
              <PageStatistics items={[
                { label: "Écritures affichées", value: data.ecritures_comptables.length },
                {
                  label: "Montant inscrit",
                  value: `${new Intl.NumberFormat(localeForLanguage(language)).format(data.ecritures_comptables.reduce((total, item) => total + Number(item.montant), 0))} Ar`,
                },
              ]} />
              {data.ecritures_comptables.length === 0 ? (
                <p>{t("Aucune écriture d’exonération inscrite.")}</p>
              ) : (
                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        {!isContributor && <th>{t("Contribuable")}</th>}
                        <th>{t("Obligation")}</th>
                        <th>{t("Écriture")}</th>
                        <th>{t("Montant")}</th>
                        <th>{t("Comptable")}</th>
                        <th>{t("Date")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.ecritures_comptables.map((entry) => (
                        <tr key={entry.id}>
                          {!isContributor && <td>{taxpayerName(entry)}</td>}
                          <td>{entry.obligation?.taxe?.libelle ?? `#${entry.obligation_id}`}</td>
                          <td>{entry.libelle}</td>
                          <td>{Number(entry.montant).toLocaleString(localeForLanguage(language))} Ar</td>
                          <td>{entry.comptable?.nom ?? "—"}</td>
                          <td>{new Date(entry.date_ecriture).toLocaleString(localeForLanguage(language))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
          {(data.exonerations_pagination || data.ecritures_pagination) && (
            <PaginationControls
              page={page}
              hasNextPage={
                Boolean(data.exonerations_pagination?.has_more_pages) ||
                Boolean(data.ecritures_pagination?.has_more_pages)
              }
              onPageChange={setPage}
            />
          )}
        </>
      )}
      {isContributor && (
        <Modal
          open={requestModalOpen}
          title={t("Soumettre une demande d’exonération")}
          className="user-modal-panel exoneration-request-modal"
          onClose={() => {
            if (!saving) setRequestModalOpen(false);
          }}
        >
          <div className="user-modal-content">
            <p className="user-modal-description">
              
              {t("Choisissez l’obligation concernée et décrivez en détail les raisons de votre demande.")}
            </p>
            {requestError && <p className="form-error" role="alert">{requestError}</p>}
            <form className="user-form" onSubmit={submitRequest}>
              <label htmlFor="exoneration-obligation">{t("Obligation concernée")}</label>
              <select
                id="exoneration-obligation"
                required
                value={selectedObligation}
                onChange={(event) => setSelectedObligation(event.target.value)}
              >
                <option value="">{t("Sélectionnez une obligation")}</option>
                {data.obligations_ouvertes.map((obligation) => (
                  <option key={obligation.id} value={obligation.id}>
                    {obligation.taxe?.libelle ?? `Obligation #${obligation.id}`}  {t("— reste à payer :")} {remainingAmount(obligation).toLocaleString(localeForLanguage(language))} Ar
                  </option>
                ))}
              </select>
              <label htmlFor="exoneration-reason">{t("Motif clair et justificatif")}</label>
              <textarea
                id="exoneration-reason"
                minLength={10}
                maxLength={3000}
                required
                rows={4}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder={t("Expliquez la raison valable justifiant l’exonération demandée.")}
              />
              <div className="user-modal-actions">
                <button
                  className="user-modal-button is-secondary"
                  disabled={saving}
                  onClick={() => setRequestModalOpen(false)}
                  type="button"
                >
                  
                  {t("Annuler")}
                </button>
                <button
                  className="user-modal-button is-primary"
                  disabled={saving || !data.obligations_ouvertes.length}
                  type="submit"
                >
                  {saving ? t("Envoi...") : t("Envoyer la demande")}
                </button>
              </div>
            </form>
          </div>
        </Modal>
      )}
      <Modal
        open={previewDocumentUrl !== null}
        title={t("Demande d’exonération PDF")}
        className="user-modal-panel exoneration-document-modal"
        onClose={() => setPreviewDocumentUrl(null)}
      >
        {previewDocumentUrl && (
          <iframe
            className="exoneration-document-preview"
            src={previewDocumentUrl}
            title={t("Aperçu de la demande d’exonération")}
          />
        )}
      </Modal>
    </section>
  );
}
