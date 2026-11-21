import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  Link,
  Outlet,
  useLocation,
  useNavigate,
  useOutletContext,
} from "react-router-dom";
import { Search } from "lucide-react";
import api from "@/services/api";
import PaginationControls from "@/components/ui/PaginationControls";
import PageStatistics from "@/components/ui/PageStatistics";
import "@/features/users/pages/UserModals.css";
import "./Periodicite.css";
import { useLanguage } from "@/i18n/LanguageProvider";

type Frequency =
  | "journaliere"
  | "hebdomadaire"
  | "mensuelle"
  | "trimestrielle"
  | "semestrielle"
  | "annuelle"
  | "ponctuelle"
  | "personnalisee";

interface PeriodiciteRecord {
  id: number;
  code: string;
  libelle: string;
  frequence: Frequency;
  jour_echeance: number | null;
  mois_echeance: number | null;
  delai_echeance_jours: number;
  date_debut: string | null;
  date_fin: string | null;
  description: string | null;
  is_active: boolean;
}

const frequencyLabels: Record<Frequency, string> = {
  journaliere: "Journalière",
  hebdomadaire: "Hebdomadaire",
  mensuelle: "Mensuelle",
  trimestrielle: "Trimestrielle",
  semestrielle: "Semestrielle",
  annuelle: "Annuelle",
  ponctuelle: "Ponctuelle",
  personnalisee: "Personnalisée",
};

function extractPeriodicites(data: unknown, t: (message: string) => string): PeriodiciteRecord[] {
  if (Array.isArray(data)) return data as PeriodiciteRecord[];
  if (data && typeof data === "object") {
    const response = data as Record<string, unknown>;
    if (Array.isArray(response.data)) {
      return response.data as PeriodiciteRecord[];
    }
    if (Array.isArray(response.periodicites)) {
      return response.periodicites as PeriodiciteRecord[];
    }
  }
  throw new Error(t("Le format de la liste des périodicités est invalide."));
}

export default function Periodicite() {
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const outletContext = useOutletContext<{ permissions?: string[] }>();
  const hasLoaded = useRef(false);
  const [periodicites, setPeriodicites] = useState<PeriodiciteRecord[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [hasMorePages, setHasMorePages] = useState(false);

  const loadPeriodicites = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data } = await api.get<unknown>("/api/periodicites", { params: { page } });
      setPeriodicites(extractPeriodicites(data, t));
      setHasMorePages(
        !!data &&
          typeof data === "object" &&
          "next_page_url" in data &&
          (data as { next_page_url: string | null }).next_page_url !== null,
      );
    } catch (caughtError: unknown) {
      setError(
        axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ??
              t("Impossible de charger les périodicités.")
          : caughtError instanceof Error
            ? caughtError.message
            : t("Impossible de charger les périodicités."),
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    const isListRoute =
      location.pathname.replace(/\/+$/, "") === "/periodicites";
    if (!hasLoaded.current || isListRoute) {
      hasLoaded.current = true;
      void loadPeriodicites();
    }
  }, [loadPeriodicites, location.pathname]);

  const filteredPeriodicites = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fr");
    if (!query) return periodicites;
    return periodicites.filter((periodicite) =>
      [
        periodicite.code,
        periodicite.libelle,
        frequencyLabels[periodicite.frequence] ? t(frequencyLabels[periodicite.frequence]) : periodicite.frequence,
      ]
        .join(" ")
        .toLocaleLowerCase("fr")
        .includes(query),
    );
  }, [periodicites, search]);

  return (
    <>
      <section className="periodicite-list-page">
        <header className="periodicite-list-header">
          <div>
            <h1>{t("Périodicités")}</h1>
            <p>
              
              {t("Gérez les fréquences et les échéances utilisées par les taxes.")}
            </p>
          </div>
          <Link className="periodicite-create-button" to="/periodicites/create">
            
            {t("Ajouter une périodicité")}
          </Link>
        </header>

        {error && <p className="form-error" role="alert">{error}</p>}

        {!error && loading ? (
          <p className="periodicite-list-status" role="status">
            
            {t("Chargement des périodicités...")}
          </p>
        ) : !error && (
          <>
            <PageStatistics items={[
              { label: "Périodicités affichées", value: filteredPeriodicites.length },
              { label: "Actives", value: filteredPeriodicites.filter((item) => item.is_active).length },
              { label: "Inactives", value: filteredPeriodicites.filter((item) => !item.is_active).length },
              { label: "Personnalisées", value: filteredPeriodicites.filter((item) => item.frequence === "personnalisee").length },
            ]} />
            <div className="periodicite-list-toolbar">
              <label className="periodicite-search">
                <Search size={17} aria-hidden="true" />
                <input
                  aria-label={t("Rechercher une périodicité")}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder={t("Rechercher par code, libellé ou fréquence...")}
                  value={search}
                />
              </label>
              <p aria-live="polite">
                {filteredPeriodicites.length}  {t("résultat")}
                {filteredPeriodicites.length > 1 ? "s" : ""}
                {search && ` sur ${periodicites.length}`}
              </p>
            </div>

            {filteredPeriodicites.length === 0 ? (
              <p className="periodicite-list-empty">
                {periodicites.length === 0
                  ? t("Aucune périodicité n’est enregistrée pour le moment.")
                  : t("Aucune périodicité ne correspond à cette recherche.")}
              </p>
            ) : (
              <div className="periodicite-table-container">
                <table>
                  <thead>
                    <tr>
                      <th>{t("Code")}</th>
                      <th>{t("Libellé")}</th>
                      <th>{t("Fréquence")}</th>
                      <th>{t("Échéance")}</th>
                      <th>{t("Délai supplémentaire")}</th>
                      <th>{t("Statut")}</th>
                      <th>{t("Actions")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPeriodicites.map((periodicite) => (
                      <tr key={periodicite.id}>
                        <td>{periodicite.code}</td>
                        <td>{periodicite.libelle}</td>
                        <td>
                          {frequencyLabels[periodicite.frequence]
                            ? t(frequencyLabels[periodicite.frequence])
                            : periodicite.frequence}
                        </td>
                        <td>
                          {periodicite.jour_echeance
                            ? `Jour ${periodicite.jour_echeance}`
                            : periodicite.frequence === "personnalisee"
                              ? t("Personnalisée")
                              : t("Selon la période")}
                        </td>
                        <td>{periodicite.delai_echeance_jours} {t("jours")}</td>
                        <td>
                          <span
                            className={`periodicite-status ${
                              periodicite.is_active ? "is-active" : "is-inactive"
                            }`}
                          >
                            {periodicite.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td>
                          <div className="periodicite-row-actions">
                            <Link to={`/periodicites/${periodicite.id}`}>
                              
                              {t("Détail")}
                            </Link>
                            <button
                              type="button"
                              onClick={() =>
                                navigate(`/periodicites/${periodicite.id}/edit`)
                              }
                            >
                              
                              {t("Modifier")}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
