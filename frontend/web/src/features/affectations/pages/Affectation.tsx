import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { Link, Outlet, useLocation, useNavigate, useOutletContext } from "react-router-dom";
import { ChevronDown, ChevronUp, Search, UserRound } from "lucide-react";
import api from "@/services/api";
import PaginationControls from "@/components/ui/PaginationControls";
import PageStatistics from "@/components/ui/PageStatistics";
import "@/features/users/pages/UserModals.css";
import "./Affectation.css";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface AffectationRecord {
  id: number;
  taxe: {
    id: number;
    libelle: string;
    periodicite?: { id: number; libelle: string } | null;
  } | null;
  periodicite: { id: number; libelle: string } | null;
  contribuable: {
    id: number;
    nom: string;
    prenom: string | null;
    contribuable?: {
      reference?: string | null;
      emplacement?: string | null;
    } | null;
  } | null;
  date_debut: string | null;
  date_fin: string | null;
  nombre_jours: number | null;
  prix_reference: number | string | null;
  contribuable_type: { id: number; nom: string } | null;
  zone_reference: { id: number; nom: string } | null;
  marche_reference: { id: number; nom: string } | null;
  fokontany_reference: { id: number; nom: string } | null;
  is_active: boolean;
  observations: string | null;
}

interface AffectationGroup {
  key: string;
  contribuable: AffectationRecord["contribuable"];
  affectations: AffectationRecord[];
}

const GROUPS_PER_PAGE = 12;

function extractAffectations(data: unknown, t: (message: string) => string): AffectationRecord[] {
  if (Array.isArray(data)) return data as AffectationRecord[];
  if (data && typeof data === "object") {
    const response = data as Record<string, unknown>;
    if (Array.isArray(response.data)) return response.data as AffectationRecord[];
    if (Array.isArray(response.affectations)) return response.affectations as AffectationRecord[];
  }
  throw new Error(t("Le format de la liste des affectations est invalide."));
}

export default function Affectation() {
  const { t, language } = useLanguage();
  const outletContext = useOutletContext<{ permissions?: string[] }>();
  const location = useLocation();
  const navigate = useNavigate();
  const hasLoaded = useRef(false);
  const [affectations, setAffectations] = useState<AffectationRecord[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(() => new Set());

  const loadAffectations = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data } = await api.get<unknown>("/api/affectations");
      setAffectations(extractAffectations(data, t));
    } catch (caughtError: unknown) {
      setError(
        axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ?? t("Impossible de charger les affectations.")
          : caughtError instanceof Error
            ? caughtError.message
            : t("Impossible de charger les affectations."),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const isListRoute = location.pathname.replace(/\/+$/, "") === "/affectations";
    if (!hasLoaded.current || isListRoute) {
      hasLoaded.current = true;
      void loadAffectations();
    }
  }, [loadAffectations, location.pathname]);

  const filteredAffectations = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fr");
    if (!query) return affectations;

    return affectations.filter((affectation) => {
      const contribuableLabel = [
        affectation.contribuable?.prenom,
        affectation.contribuable?.nom,
        affectation.contribuable?.contribuable?.reference,
      ]
        .filter(Boolean)
        .join(" ");

      return [
        affectation.taxe?.libelle ?? "",
        contribuableLabel,
        affectation.taxe?.periodicite?.libelle ?? affectation.periodicite?.libelle ?? "",
        affectation.contribuable_type?.nom ?? "",
        affectation.zone_reference?.nom ?? "",
        affectation.marche_reference?.nom ?? "",
        affectation.fokontany_reference?.nom ?? "",
        affectation.date_debut ?? "",
        affectation.date_fin ?? "",
      ]
        .join(" ")
        .toLocaleLowerCase("fr")
        .includes(query);
    });
  }, [affectations, search]);

  const groupedAffectations = useMemo(() => {
    const groups = new Map<string, AffectationGroup>();

    filteredAffectations.forEach((affectation) => {
      const key = affectation.contribuable
        ? `contribuable-${affectation.contribuable.id}`
        : "collective";
      const group = groups.get(key);

      if (group) {
        group.affectations.push(affectation);
      } else {
        groups.set(key, {
          key,
          contribuable: affectation.contribuable,
          affectations: [affectation],
        });
      }
    });

    return Array.from(groups.values());
  }, [filteredAffectations]);

  const visibleGroups = groupedAffectations.slice(
    (page - 1) * GROUPS_PER_PAGE,
    page * GROUPS_PER_PAGE,
  );
  const hasMorePages = page * GROUPS_PER_PAGE < groupedAffectations.length;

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
      <section className="affectation-list-page">
        <header className="page-header">
          <div>
            <h1>{t("Affectations")}</h1>
            <p>{t("Configurez les périodes et les contribuables concernés par chaque taxe.")}</p>
          </div>
          <button type="button" className="btn-primary" onClick={() => navigate("/affectations/create")}>
            
            {t("Ajouter")}
          </button>
        </header>

        {error && <p className="form-error" role="alert">{error}</p>}

        {!error && loading ? (
          <p role="status">{t("Chargement des affectations…")}</p>
        ) : !error && (
          <>
            <PageStatistics items={[
              { label: "Affectations affichées", value: filteredAffectations.length },
              { label: "Actives", value: filteredAffectations.filter((item) => item.is_active).length },
              { label: "Inactives", value: filteredAffectations.filter((item) => !item.is_active).length },
              { label: "Individuelles", value: filteredAffectations.filter((item) => item.contribuable !== null).length },
            ]} />
            <div className="affectation-list-toolbar">
              <label className="affectation-list-search">
                <Search size={17} aria-hidden="true" />
                <input
                  aria-label={t("Rechercher une affectation")}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder={t("Rechercher par taxe, contribuable...")}
                  value={search}
                />
              </label>
              <p aria-live="polite">
                {filteredAffectations.length}  {t("élément")}{filteredAffectations.length > 1 ? "s" : ""}
                {search && ` sur ${affectations.length}`}
              </p>
            </div>

            {filteredAffectations.length === 0 ? (
              <p className="affectation-list-empty">
                {affectations.length === 0
                  ? t("Aucune affectation n’est enregistrée pour le moment.")
                  : t("Aucune affectation ne correspond à cette recherche.")}
              </p>
            ) : (
              <div className="affectation-contributor-grid">
                {visibleGroups.map((group) => {
                  const isCollective = group.contribuable === null;
                  const reference = group.contribuable?.contribuable?.reference;
                  const contributorName = group.contribuable
                    ? [group.contribuable.prenom, group.contribuable.nom].filter(Boolean).join(" ") ||
                      `Contribuable #${group.contribuable.id}`
                    : "Affectations collectives";
                  const isExpanded = expandedGroups.has(group.key);
                  const displayedAffectations = isExpanded
                    ? group.affectations
                    : [];

                  return (
                    <article
                      className={`affectation-contributor-card${isExpanded ? " is-expanded" : ""}`}
                      key={group.key}
                    >
                      <header className="affectation-contributor-header">
                        <div className="affectation-contributor-identity">
                          <span className="affectation-contributor-icon" aria-hidden="true">
                            <UserRound size={22} />
                          </span>
                          <div>
                            <p className="affectation-contributor-reference">
                              {isCollective
                                ? t("Affectations sans contribuable individuel")
                                : `Référence : ${reference || "Non renseignée"}`}
                            </p>
                            <h2>{contributorName}</h2>
                          </div>
                        </div>
                        <span className="affectation-contributor-count">
                          {group.affectations.length} {t("affectation")}{group.affectations.length > 1 ? "s" : ""}
                        </span>
                      </header>

                      {displayedAffectations.length > 0 && (
                        <ul className="affectation-card-list">
                          {displayedAffectations.map((affectation) => {
                            const periodicite =
                              affectation.taxe?.periodicite?.libelle ??
                              affectation.periodicite?.libelle;
                            const targetLabels = [
                              affectation.contribuable_type?.nom,
                              affectation.zone_reference?.nom,
                              affectation.marche_reference?.nom,
                              affectation.fokontany_reference?.nom,
                            ].filter(Boolean);
                            const period = [
                              affectation.date_debut
                                ? new Intl.DateTimeFormat(localeForLanguage(language), { dateStyle: "short" }).format(
                                    new Date(affectation.date_debut),
                                  )
                                : null,
                              affectation.date_fin
                                ? new Intl.DateTimeFormat(localeForLanguage(language), { dateStyle: "short" }).format(
                                    new Date(affectation.date_fin),
                                  )
                                : null,
                            ]
                              .filter(Boolean)
                              .join(" → ");

                            return (
                              <li className="affectation-card-item" key={affectation.id}>
                                <div className="affectation-card-item-content">
                                  <h3>{affectation.taxe?.libelle ?? t("Taxe non renseignée")}</h3>
                                  <p>
                                    {[periodicite, period || null]
                                      .filter(Boolean)
                                      .join(" · ") || t("Période non renseignée")}
                                  </p>
                                  {isCollective && (
                                    <p>
                                      {targetLabels.length > 0
                                        ? targetLabels.join(" · ")
                                        : t("Tous les contribuables")}
                                    </p>
                                  )}
                                  <p>
                                    
                                    {t("Prix de référence :")}{" "}
                                    {affectation.prix_reference == null
                                      ? "—"
                                      : `${Number(affectation.prix_reference).toLocaleString(localeForLanguage(language))} Ar`}
                                  </p>
                                </div>
                                <div className="affectation-card-item-actions">
                                  <span className={`status-chip ${affectation.is_active ? "status-active" : "status-inactive"}`}>
                                    {affectation.is_active ? t("Actif") : t("Inactif")}
                                  </span>
                                  <Link
                                    className="affectation-detail-button"
                                    to={`/affectations/${affectation.id}`}
                                  >
                                    
                                    {t("Voir le détail")}
                                  </Link>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}

                      <footer className="affectation-contributor-footer">
                        <button
                          aria-expanded={isExpanded}
                          className="affectation-expand-button"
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
            <PaginationControls
              page={page}
              hasNextPage={hasMorePages}
              onPageChange={setPage}
            />
          </>
        )}
      </section>

      <Outlet context={outletContext} />
    </>
  );
}