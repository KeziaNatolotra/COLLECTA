import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { Link, Outlet, useLocation, useOutletContext } from "react-router-dom";
import { Search } from "lucide-react";
import api from "@/services/api";
import type { Taxe } from "@/types/Taxe";
import PaginationControls from "@/components/ui/PaginationControls";
import PageStatistics from "@/components/ui/PageStatistics";
import "@/features/users/pages/UserModals.css";
import "./Taxe.css";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

function extractTaxes(data: unknown, t: (message: string) => string): Taxe[] {
  if (Array.isArray(data)) return data as Taxe[];
  if (!data || typeof data !== "object") {
    throw new Error(t("Le format de la liste des taxes est invalide."));
  }

  const response = data as Record<string, unknown>;
  if (Array.isArray(response.data)) return response.data as Taxe[];
  if (Array.isArray(response.taxes)) return response.taxes as Taxe[];

  throw new Error(t("Le format de la liste des taxes est invalide."));
}

function displayAmount(taxe: Taxe, t: (message: string) => string, locale: string): string {
  if (taxe.montant != null && taxe.montant !== "") {
    const numericAmount = Number(taxe.montant);
    return `${Number.isFinite(numericAmount)
      ? new Intl.NumberFormat(locale).format(numericAmount)
      : taxe.montant} Ar`;
  }

  const parameters = taxe.parametres_calcul ??
    (taxe.base_calcul ? [taxe.base_calcul] : []);
  if (taxe.type_montant === "regle" && parameters.includes("pourcentage")) {
    return `${taxe.tarif_unitaire ?? "—"} % ${t("de la base imposable")}`;
  }
  const parameterLabels: Record<string, string> = {
    surface: "surface",
    quantite: "quantité",
    nombre_unites: "nombre d’unités",
    jour_stand: "nombre de jours",
    nombre_jours: "nombre de jours",
    nombre_nuitees: "nombre de nuitées",
    base_imposable: "base imposable",
  };
  if (taxe.type_montant === "regle" && parameters.includes("tranche")) {
    return `${t("Tarif par tranche")} (${parameterLabels[taxe.base_calcul ?? ""] ? t(parameterLabels[taxe.base_calcul ?? ""]) : t("mesure")})`;
  }

  const amount =
    taxe.type_montant === "fixe" ? taxe.montant_fixe : taxe.tarif_unitaire;
  if (amount == null || amount === "") {
    return taxe.type_montant === "regle" && taxe.regle_calcul
      ? taxe.regle_calcul
      : "—";
  }

  const numericAmount = Number(amount);
  const formattedAmount = Number.isFinite(numericAmount)
    ? new Intl.NumberFormat(locale).format(numericAmount)
    : String(amount);

  if (taxe.type_montant !== "regle") return `${formattedAmount} Ar`;

  const parameterUnits: Record<string, string> = {
    surface: "m²",
    quantite: "quantité",
    nombre_unites: "unité",
    jour_stand: "jour",
    nombre_jours: "jour",
    nombre_nuitees: "nuitée",
  };
  const unit = parameters.length > 0
    ? ` / ${parameters.map((parameter) => {
      const label = parameterUnits[parameter] ?? parameterLabels[parameter];
      return label ? t(label) : parameter;
    }).join(" × ")}`
    : "";

  return `${formattedAmount} Ar${unit}`;
}

export default function Taxe() {
  const { t, language } = useLanguage();
  const location = useLocation();
  const outletContext = useOutletContext<{ permissions?: string[] }>();
  const hasLoadedTaxes = useRef(false);
  const [taxes, setTaxes] = useState<Taxe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [hasMorePages, setHasMorePages] = useState(false);

  const loadTaxes = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data } = await api.get<unknown>("/api/taxes", { params: { page } });
      setTaxes(extractTaxes(data, t));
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
              t("Impossible de charger les taxes et redevances.")
          : caughtError instanceof Error
            ? caughtError.message
            : t("Impossible de charger les taxes et redevances."),
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    if (
      !hasLoadedTaxes.current ||
      location.pathname.replace(/\/+$/, "") === "/taxes"
    ) {
      hasLoadedTaxes.current = true;
      void loadTaxes();
    }
  }, [loadTaxes, location.pathname]);

  const filteredTaxes = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fr");
    const collator = new Intl.Collator("fr", {
      sensitivity: "base",
    });

    return taxes
      .filter((taxe) =>
        !query ||
        [taxe.code, taxe.libelle, taxe.nature]
          .join(" ")
          .toLocaleLowerCase("fr")
          .includes(query),
      )
      .sort((first, second) =>
        collator.compare(first.libelle, second.libelle) ||
        first.id - second.id,
      );
  }, [search, taxes]);

  return (
    <section className="taxe-list-page">
      <header className="page-header">
        <div>
          <h1>{t("Taxes et redevances")}</h1>
          <p>{t("Consultez les taxes et redevances enregistrées dans la commune.")}</p>
        </div>
        <Link className="btn-primary" to="/taxes/create">
          
          {t("Ajouter")}
        </Link>
      </header>

      {error && <p className="form-error" role="alert">{error}</p>}

      {!error && loading ? (
        <p role="status">{t("Chargement des taxes et redevances…")}</p>
      ) : !error && (
        <>
          <PageStatistics items={[
            { label: "Éléments affichés", value: filteredTaxes.length },
            { label: "Taxes", value: filteredTaxes.filter((taxe) => taxe.nature !== "redevance").length },
            { label: "Redevances", value: filteredTaxes.filter((taxe) => taxe.nature === "redevance").length },
            { label: "Actives", value: filteredTaxes.filter((taxe) => taxe.is_active).length },
            { label: "Inactives", value: filteredTaxes.filter((taxe) => !taxe.is_active).length },
          ]} />
          <div className="taxe-list-toolbar">
            <label className="taxe-list-search">
              <Search size={17} aria-hidden="true" />
              <input
                aria-label={t("Rechercher une taxe ou une redevance")}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder={t("Rechercher…")}
                value={search}
              />
            </label>
            <p aria-live="polite">
              {filteredTaxes.length}  {t("élément")}{filteredTaxes.length > 1 ? "s" : ""}
              {search && ` sur ${taxes.length}`}
            </p>
          </div>

          {filteredTaxes.length === 0 ? (
            <p className="taxe-list-empty">
              {taxes.length === 0
                ? t("Aucune taxe ou redevance n’est enregistrée pour le moment.")
                : t("Aucun élément ne correspond à cette recherche.")}
            </p>
          ) : (
            <div className="table-container taxe-list-table">
              <table>
                <thead>
                  <tr>
                    <th>{t("Code")}</th>
                    <th>{t("Libellé")}</th>
                    <th>{t("Nature")}</th>
                    <th>{t("Montant")}</th>
                    <th>{t("Périodicité")}</th>
                    <th>{t("Statut")}</th>
                    <th>{t("Actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTaxes.map((taxe) => (
                    <tr key={taxe.id}>
                      <td>{taxe.code}</td>
                      <td>{taxe.libelle}</td>
                      <td>{taxe.nature === "redevance" ? t("Redevance") : t("Taxe")}</td>
                      <td>{displayAmount(taxe, t, localeForLanguage(language))}</td>
                      <td>{taxe.periodicite?.libelle ?? "—"}</td>
                      <td>{taxe.is_active ? "Actif" : "Inactif"}</td>
                      <td>
                        <Link className="taxe-detail-button" to={`/taxes/${taxe.id}`}>
                          
                          {t("Voir le détail")}
                        </Link>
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

      <Outlet context={outletContext} />
    </section>
  );
}
