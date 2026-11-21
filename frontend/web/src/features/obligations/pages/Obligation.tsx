import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  Link,
  Outlet,
  useLocation,
  useNavigate,
  useOutletContext,
} from "react-router-dom";
import {
  Banknote,
  ChevronDown,
  ChevronUp,
  Plus,
  Search,
  UserRound,
  Zap,
} from "lucide-react";
import api from "@/services/api";
import ContributorPaymentModal from "@/features/payments/components/ContributorPaymentModal";
import PageStatistics from "@/components/ui/PageStatistics";
import "@/features/users/pages/UserModals.css";
import "./Obligation.css";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface ObligationRecord {
  id: number;
  taxe: { id: number; libelle: string; code?: string | null; partiel?: boolean } | null;
  contribuable: {
    id: number;
    nom: string;
    prenom: string | null;
    contribuable?: {
      reference?: string | null;
      telephone?: string | null;
    } | null;
  } | null;
  date_echeance: string | null;
  periode_debut: string | null;
  periode_fin: string | null;
  montant_du: number | string | null;
  montant_paye: number | string | null;
  montant_exonere?: number | string | null;
  paiements_en_attente?: number | string | null;
  statut: string | null;
  is_active?: boolean;
}

interface ObligationGroup {
  key: string;
  contribuable: ObligationRecord["contribuable"];
  obligations: ObligationRecord[];
}

function extractObligations(data: unknown, t: (message: string) => string): ObligationRecord[] {
  if (Array.isArray(data)) return data as ObligationRecord[];
  if (data && typeof data === "object") {
    const response = data as Record<string, unknown>;
    if (Array.isArray(response.data)) return response.data as ObligationRecord[];
    if (Array.isArray(response.obligations)) return response.obligations as ObligationRecord[];
  }
  throw new Error(t("Le format de la liste des obligations est invalide."));
}

function formatDate(value: string | null | undefined, locale: string): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(locale, { dateStyle: "short" }).format(date);
}

function formatAmount(value: number | string | null | undefined, locale: string): string {
  if (value == null || value === "") return "—";
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `${new Intl.NumberFormat(locale).format(amount)} Ar`
    : `${value} Ar`;
}

export default function Obligation() {
  const { t, language } = useLanguage();
  const locale = localeForLanguage(language);
  const location = useLocation();
  const navigate = useNavigate();
  const outletContext = useOutletContext<{
    permissions?: string[];
    user?: { id: number; role: string } | null;
  } | null>();
  const permissions = outletContext?.permissions ?? [];
  const isContributor = outletContext?.user?.role === "contribuables";
  const canView = permissions.includes("obligations.view");
  const canGenerate = permissions.includes("obligations.generate");
  const canInitiatePayment = permissions.includes("paiements.initiate");
  const hasLoaded = useRef(false);
  const [obligations, setObligations] = useState<ObligationRecord[]>([]);
  const [paymentObligation, setPaymentObligation] = useState<ObligationRecord | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set());

  const loadObligations = useCallback(async () => {
    if (!canView) return;

    setLoading(true);
    setError("");

    try {
      const { data } = await api.get<unknown>("/api/obligations");
      setObligations(extractObligations(data, t));
    } catch (caughtError: unknown) {
      setError(
        axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ?? t("Impossible de charger les obligations.")
          : caughtError instanceof Error
            ? caughtError.message
            : t("Impossible de charger les obligations."),
      );
    } finally {
      setLoading(false);
    }
  }, [canView]);

  useEffect(() => {
    if (!canView) {
      setLoading(false);
      return;
    }

    const isListRoute = location.pathname.replace(/\/+$/, "") === "/obligations";
    if (!hasLoaded.current || isListRoute) {
      hasLoaded.current = true;
      void loadObligations();
    }
  }, [canView, loadObligations, location.pathname]);

  const filteredObligations = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fr");
    if (!query) return obligations;

    return obligations.filter((obligation) => {
      const contribuableLabel = [
        obligation.contribuable?.prenom,
        obligation.contribuable?.nom,
        obligation.contribuable?.contribuable?.reference,
      ]
        .filter(Boolean)
        .join(" ");

      return [
        obligation.taxe?.libelle ?? "",
        obligation.taxe?.code ?? "",
        contribuableLabel,
        obligation.statut ?? "",
      ]
        .join(" ")
        .toLocaleLowerCase("fr")
        .includes(query);
    });
  }, [obligations, search]);

  const groupedObligations = useMemo(() => {
    const groups = new Map<string, ObligationGroup>();

    filteredObligations.forEach((obligation) => {
      const key = obligation.contribuable
        ? `contribuable-${obligation.contribuable.id}`
        : `obligation-${obligation.id}`;
      const group = groups.get(key);

      if (group) {
        group.obligations.push(obligation);
      } else {
        groups.set(key, {
          key,
          contribuable: obligation.contribuable,
          obligations: [obligation],
        });
      }
    });

    return Array.from(groups.values());
  }, [filteredObligations]);

  const toggleGroup = (key: string) => {
    setExpandedGroups((current) => {
      const next = new Set(current);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  return (
    <>
      <section className="obligation-list-page">
        <header className="page-header">
          <div>
            <h1>{t("Obligations")}</h1>
            <p>{t("Suivez les dettes et les échéances des contribuables.")}</p>
          </div>
          {canGenerate && (
            <div className="obligation-header-actions">
              <Link className="btn-secondary" to="/obligations/create">
                <Plus size={16} aria-hidden="true" />
                
                {t("Créer une obligation")}
              </Link>
              <button
                type="button"
                className="btn-primary"
                onClick={() => navigate("/obligations/generate")}
              >
                <Zap size={16} aria-hidden="true" />
                
                {t("Générer automatiquement")}
              </button>
            </div>
          )}
        </header>

        {!canView ? (
          <p className="form-error" role="alert">{t("Vous n’avez pas la permission de consulter les obligations.")}</p>
        ) : error ? (
          <p className="form-error" role="alert">{error}</p>
        ) : null}

        {canView && !error && loading ? (
          <p role="status">{t("Chargement des obligations…")}</p>
        ) : canView && !error && (
          <>
            <PageStatistics items={[
              { label: "Obligations affichées", value: filteredObligations.length },
              { label: "À régler", value: filteredObligations.filter((item) => ["a_payer", "en_retard", "partiellement_payee"].includes(item.statut ?? "")).length },
              { label: "En retard", value: filteredObligations.filter((item) => item.statut === "en_retard").length },
              { label: "Soldées", value: filteredObligations.filter((item) => ["payee", "soldee"].includes(item.statut ?? "")).length },
              {
                label: "Reste à payer",
                value: `${new Intl.NumberFormat(locale).format(filteredObligations.reduce((total, item) => total + Math.max(0, Number(item.montant_du ?? 0) - Number(item.montant_paye ?? 0) - Number(item.montant_exonere ?? 0)), 0))} Ar`,
              },
            ]} />
            <div className="obligation-list-toolbar">
              <label className="obligation-list-search">
                <Search size={17} aria-hidden="true" />
                <input
                  aria-label={t("Rechercher une obligation")}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t("Rechercher par taxe ou contribuable...")}
                  value={search}
                />
              </label>
              <p aria-live="polite">
                {filteredObligations.length}  {t("élément")}{filteredObligations.length > 1 ? "s" : ""}
                {search && ` sur ${obligations.length}`}
              </p>
            </div>

            {filteredObligations.length === 0 ? (
              <p className="obligation-list-empty">
                {obligations.length === 0
                  ? t("Aucune obligation n’est enregistrée pour le moment.")
                  : t("Aucune obligation ne correspond à cette recherche.")}
              </p>
            ) : (
              <div className="obligation-card-grid">
                {groupedObligations.map((group) => {
                  const isExpanded = expandedGroups.has(group.key);
                  const reference = group.contribuable?.contribuable?.reference;
                  const contributorName = group.contribuable
                    ? [group.contribuable.prenom, group.contribuable.nom]
                        .filter(Boolean)
                        .join(" ") || `Contribuable #${group.contribuable.id}`
                    : "Contribuable non renseigné";

                  return (
                    <article
                      className={`obligation-contributor-card${isExpanded ? " is-expanded" : ""}`}
                      key={group.key}
                    >
                      <header className="obligation-contributor-header">
                        <div className="obligation-contributor-identity">
                          <span className="obligation-contributor-icon" aria-hidden="true">
                            <UserRound size={22} />
                          </span>
                          <div>
                            <p className="obligation-contributor-reference">
                              
                              {t("Référence :")} {reference || t("Non renseignée")}
                            </p>
                            <h2>{contributorName}</h2>
                          </div>
                        </div>
                        <span className="obligation-contributor-count">
                          {group.obligations.length}  {t("obligation")}
                          {group.obligations.length > 1 ? "s" : ""}
                        </span>
                      </header>

                      {isExpanded && (
                        <ul className="obligation-card-list">
                          {group.obligations.map((obligation) => {
                            const remainingAmount = Math.max(
                              0,
                              Number(obligation.montant_du ?? 0) -
                                Number(obligation.montant_paye ?? 0) -
                                Number(obligation.montant_exonere ?? 0),
                            );
                            const availableAmount = Math.max(
                              0,
                              remainingAmount -
                                Number(obligation.paiements_en_attente ?? 0),
                            );
                            const hasPendingPayment =
                              Number(obligation.paiements_en_attente ?? 0) > 0;
                            const canPay =
                              isContributor &&
                              canInitiatePayment &&
                              (obligation.taxe?.partiel === true || !hasPendingPayment) &&
                              ["a_payer", "en_retard", "partiellement_payee"].includes(
                                obligation.statut ?? "",
                              ) &&
                              availableAmount > 0;
                            const statusClass =
                              obligation.statut === "payee" ||
                              obligation.statut === "soldee"
                                ? "status-active"
                                : obligation.statut === "annulee"
                                  ? "status-inactive"
                                  : "status-notice";
                            const period =
                              obligation.periode_debut || obligation.periode_fin
                                ? `${formatDate(obligation.periode_debut, locale)} → ${formatDate(obligation.periode_fin, locale)}`
                                : "—";

                            return (
                              <li className="obligation-card-item" key={obligation.id}>
                                <div className="obligation-card-item-content">
                                  <h3>{obligation.taxe?.libelle ?? t("Taxe non renseignée")}</h3>
                                  <p>{t("Échéance :")} {formatDate(obligation.date_echeance, locale)}</p>
                                  <p>{t("Période :")} {period}</p>
                                  <p>
                                    
                                    {t("Montant dû :")} {formatAmount(obligation.montant_du, locale)}
                                    {" · "}
                                    
                                    {t("Reste à payer :")} {formatAmount(remainingAmount, locale)}
                                  </p>
                                </div>
                                <div className="obligation-card-item-actions">
                                  <span className={`status-chip ${statusClass}`}>
                                    {obligation.statut ?? "—"}
                                  </span>
                                  <Link
                                    className="obligation-detail-button"
                                    to={`/obligations/${obligation.id}`}
                                  >
                                    
                                    {t("Voir le détail")}
                                  </Link>
                                  {canPay && (
                                    <button
                                      className="obligation-pay-button"
                                      onClick={() => setPaymentObligation(obligation)}
                                      type="button"
                                    >
                                      <Banknote size={14} aria-hidden="true" />
                                      {t("Payer")}
                                    </button>
                                  )}
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}

                      <footer className="obligation-contributor-footer">
                        <button
                          aria-expanded={isExpanded}
                          className="obligation-expand-button"
                          onClick={() => toggleGroup(group.key)}
                          type="button"
                        >
                          {isExpanded ? (
                            <>
                              
                              {t("Voir moins")} <ChevronUp size={16} aria-hidden="true" />
                            </>
                          ) : (
                            <>
                              
                              {t("Voir plus")} <ChevronDown size={16} aria-hidden="true" />
                            </>
                          )}
                        </button>
                      </footer>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>

      {paymentObligation && (
        <ContributorPaymentModal
          key={paymentObligation.id}
          obligation={paymentObligation}
          initialPhone={
            paymentObligation.contribuable?.contribuable?.telephone ?? ""
          }
          onClose={() => {
            setPaymentObligation(null);
            void loadObligations();
          }}
        />
      )}

      <Outlet context={{ permissions }} />
    </>
  );
}