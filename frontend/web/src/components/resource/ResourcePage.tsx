import { useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import { Link, useNavigate, useOutletContext, useParams, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import api from "@/services/api";
import { notify } from "@/services/alerts";
import PaginationControls from "@/components/ui/PaginationControls";
import PageStatistics, { type PageStatistic } from "@/components/ui/PageStatistics";
import { extractApiPage } from "@/services/pagination";
import "./ResourcePage.css";
import "./ReportFilters.css";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

export type ResourcePageMode = "list" | "create" | "detail" | "edit";

interface ResourcePageProps {
  title: string;
  endpoint: string | null;
  mode: ResourcePageMode;
  basePath: string;
  collectionKey?: string;
  exportUrl?: string;
  createPermission?: string;
  readOnly?: boolean;
}

type ResourceRecord = Record<string, unknown> & { id?: number | string };

const hiddenFields = new Set(["password", "password_confirmation", "remember_token", "token"]);
const tableFieldsByPath: Record<string, string[]> = {
  "/rapports/recettes": ["contribuable", "taxe", "periode_debut", "echeance", "montant_du", "statut", "created_at"],
  "/rapports/etat-recettes": ["libelle", "nature", "budget_previsionnel", "recettes_encaissees", "created_at"],
  "/rapports/taxes": ["code", "libelle", "nature", "montant_fixe", "budget_previsionnel", "recettes_encaissees", "created_at"],
  "/rapports/contribuables": ["reference", "nom", "categorie", "zone", "statut", "created_at"],
  "/rapports/retards": ["contribuable", "taxe", "echeance", "montant_du", "statut", "created_at"],
  "/rapports/controles": ["date", "agent", "contribuable", "statut", "observation", "created_at"],
  "/rapports/zones": ["zone", "contribuables", "created_at"],
  "/rapports/agents": ["agent", "email", "actif", "nombre_controles", "created_at"],
  "/rapports/paiements": ["date", "contribuable", "taxe", "montant", "statut", "numero_recu"],
  "/rapports/audit": ["date", "acteur", "action", "description"],
  "/users": ["id", "nom", "prenom", "email", "role", "is_active"],
  "/roles": ["id", "nom", "name", "description"],
  "/contribuable": ["id", "reference", "raison_sociale", "nom", "telephone", "statut"],
  "/contribuables-types": ["id", "nom", "libelle", "description"],
  "/taxes": ["id", "code", "nom", "montant", "statut"],
  "/periodicites": ["id", "nom", "libelle", "frequence", "statut"],
  "/affectations": ["id", "reference", "contribuable", "taxe", "statut"],
  "/obligations": ["id", "reference", "contribuable", "taxe", "montant_du", "statut"],
  "/exonerations": ["id", "reference", "contribuable", "motif", "statut"],
  "/paiements": ["id", "reference", "contribuable", "montant", "mode_paiement", "statut"],
  "/agents": ["id", "nom", "prenom", "email", "role", "is_active"],
  "/zones": ["id", "code", "nom", "type", "statut"],
  "/fokontany": ["id", "nom", "commune"],
  "/marches": ["id", "code", "nom", "zone", "statut"],
  "/emplacements": ["id", "code", "nom", "zone", "marche", "statut"],
  "/controles": ["id", "agent", "contribuable", "qr_code", "statut", "effectue_at", "observation"],
  "/audit": ["id", "action", "description", "created_at"],
  "/qr": ["id", "contribuable_id", "code", "is_active", "genere_at", "desactive_at"],
  "/permissions": ["id", "name", "display_name", "description"],
  "/recus": ["id", "numero", "reference", "paiement", "montant", "created_at"],
  "/sync/history": ["id", "reference", "statut", "created_at"],
};
const fallbackTableFields = [
  "id",
  "reference",
  "code",
  "nom",
  "libelle",
  "statut",
  "is_active",
];

function dateInputValue(): string {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

const fieldLabels: Record<string, string> = {
  created_at: "Créé le",
  updated_at: "Modifié le",
  genere_at: "Généré le",
  desactive_at: "Désactivé le",
  contribuable_id: "Contribuable",
  numero: "N° reçu",
  is_active: "Actif",
  nom: "Nom",
  prenom: "Prénom",
  email: "Adresse e-mail",
  telephone: "Téléphone",
  statut: "Statut",
  qr_code: "Code QR",
  reference: "Référence",
  code: "Code",
  libelle: "Libellé",
  role: "Rôle",
  name: "Nom",
  raison_sociale: "Raison sociale",
  mode_paiement: "Mode de paiement",
  date_controle: "Date du contrôle",
  effectue_at: "Date du contrôle",
  date: "Date",
  echeance: "Échéance",
  description: "Description",
  montant: "Montant",
  montant_du: "Montant dû",
  montant_paye: "Montant payé",
  reste_a_payer: "Reste à payer",
  date_debut: "Date de début",
  date_fin: "Date de fin",
  date_echeance: "Date d’échéance",
  zone_id: "Zone",
  periodicite_id: "Périodicité",
  budget_previsionnel: "Budget prévisionnel",
  recettes_encaissees: "Recettes encaissées",
  nature: "Nature",
};

const controlStatusLabels: Record<string, string> = {
  conforme: "Conforme",
  paiement_a_effectuer: "Paiement à effectuer",
  retard: "En retard",
  non_identifie: "Non identifié",
  anomalie: "Anomalie",
  a_suivre: "À suivre",
};

function formatLabel(key: string): string {
  return fieldLabels[key] ?? key.replaceAll("_", " ").replace(/^./, (letter) => letter.toLocaleUpperCase("fr"));
}

function formatValue(value: unknown, t: (message: string) => string): string {
  if (value == null || value === "") return "—";
  if (typeof value === "boolean") return t(value ? "Oui" : "Non");
  if (Array.isArray(value)) return value.map((item) => formatValue(item, t)).join(", ");
  if (typeof value === "object") {
    const nested = value as Record<string, unknown>;
    const identity = ["raison_sociale", "nom", "prenom", "reference", "code"]
      .filter((key) => nested[key] != null && nested[key] !== "")
      .map((key) => String(nested[key]));
    return identity.join(" ") || "—";
  }

  return String(value);
}

function formatEntryValue(
  key: string,
  value: unknown,
  t: (message: string) => string,
  language: "mg" | "fr",
): string {
  if (key === "statut" && typeof value === "string" && controlStatusLabels[value]) {
    return t(controlStatusLabels[value]);
  }

  if (
    typeof value === "string" &&
    (key === "date" || key === "echeance" || key.endsWith("_at") || key.startsWith("date_"))
  ) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat(localeForLanguage(language), {
        dateStyle: "medium",
      }).format(date);
    }
  }

  return formatValue(value, t);
}

function visibleEntries(record: ResourceRecord): [string, unknown][] {
  return Object.entries(record).filter(([key]) => !hiddenFields.has(key));
}

function tableEntries(record: ResourceRecord, basePath: string): [string, unknown][] {
  const preferredFields = tableFieldsByPath[basePath] ?? fallbackTableFields;
  return preferredFields
    .filter((key) => key in record && !hiddenFields.has(key))
    .slice(0, 7)
    .map((key) => [key, record[key]]);
}

function resourceStatistics(records: ResourceRecord[], language: "mg" | "fr"): PageStatistic[] {
  const statistics: PageStatistic[] = [
    { label: "Éléments affichés", value: records.length },
  ];
  const activeRecords = records.filter((item) => typeof item.is_active === "boolean");

  if (activeRecords.length > 0) {
    statistics.push(
      { label: "Actifs", value: activeRecords.filter((item) => item.is_active === true).length },
      { label: "Inactifs", value: activeRecords.filter((item) => item.is_active === false).length },
    );
  } else {
    const statusRecords = records.filter(
      (item): item is ResourceRecord & { statut: string } =>
        typeof item.statut === "string",
    );
    if (statusRecords.length > 0) {
      const pendingStatuses = new Set(["pending", "en_attente", "a_payer", "partiellement_payee"]);
      statistics.push(
        {
          label: "En attente",
          value: statusRecords.filter((item) =>
            pendingStatuses.has(item.statut.toLocaleLowerCase("fr")),
          ).length,
        },
        {
          label: "Autres statuts",
          value: statusRecords.filter((item) =>
            !pendingStatuses.has(item.statut.toLocaleLowerCase("fr")),
          ).length,
        },
      );
    }
  }

  const amountKeys = ["recettes_encaissees", "budget_previsionnel", "montant", "montant_du", "montant_paye", "montant_exonere"]
    .filter((key) => records.some((item) => item[key] !== null && item[key] !== undefined && item[key] !== ""))
    .slice(0, 2);
  for (const amountKey of amountKeys) {
    const amount = records.reduce((total, item) => {
      const value = Number(item[amountKey]);
      return Number.isFinite(value) ? total + value : total;
    }, 0);
    statistics.push({
      label: `${formatLabel(amountKey)} — total`,
      value: `${new Intl.NumberFormat(localeForLanguage(language)).format(amount)} Ar`,
    });
  }

  return statistics;
}

function extractRecord(data: unknown): ResourceRecord | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const response = data as Record<string, unknown>;
  const record = Object.values(response).find(
    (value) => value && typeof value === "object" && !Array.isArray(value),
  );
  return (record ?? response) as ResourceRecord;
}

type ReportPeriod = "all" | "day" | "month" | "year";

function ReportFilters({
  searchParams,
  t,
  onGenerate,
}: {
  searchParams: URLSearchParams;
  t: (message: string) => string;
  onGenerate: (period: ReportPeriod, date: string) => void;
}) {
  const month = searchParams.get("month");
  const year = searchParams.get("year");
  const period = searchParams.get("period");
  const [selectedPeriod, setSelectedPeriod] = useState<ReportPeriod>(() =>
    period === "day" || period === "month" || period === "year"
      ? period
      : month
        ? "month"
        : "all",
  );
  const [selectedDate, setSelectedDate] = useState(
    () => searchParams.get("date") ??
      (month && year ? `${year}-${month.padStart(2, "0")}-01` : dateInputValue()),
  );

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onGenerate(selectedPeriod, selectedDate);
  };

  return (
    <form className="report-filters" onSubmit={submit}>
      <label>
        <span>{t("Période")}</span>
        <select
          value={selectedPeriod}
          onChange={(event) => {
            const value = event.target.value;
            if (value === "all" || value === "day" || value === "month" || value === "year") {
              setSelectedPeriod(value);
            }
          }}
        >
          <option value="all">{t("Toutes les périodes")}</option>
          <option value="day">{t("Journalière")}</option>
          <option value="month">{t("Mensuelle")}</option>
          <option value="year">{t("Annuelle")}</option>
        </select>
      </label>
      <label>
        <span>{t("Date de référence")}</span>
        <input
          type="date"
          value={selectedDate}
          disabled={selectedPeriod === "all"}
          onChange={(event) => setSelectedDate(event.target.value)}
        />
      </label>
      <button className="btn-primary" type="submit">
        {t("Générer le rapport")}
      </button>
    </form>
  );
}

export default function ResourcePage({
  title,
  endpoint,
  mode,
  basePath,
  collectionKey,
  exportUrl,
  createPermission,
  readOnly = false,
}: ResourcePageProps) {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { id } = useParams<{ id: string }>();
  const outletContext = useOutletContext<{ permissions?: string[] }>();
  const canCreate = !readOnly && (
    !createPermission ||
    outletContext?.permissions?.includes(createPermission) === true
  );
  const [records, setRecords] = useState<ResourceRecord[]>([]);
  const [record, setRecord] = useState<ResourceRecord | null>(null);
  const [formValue, setFormValue] = useState("{}");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [hasMorePages, setHasMorePages] = useState(false);
  const reportMonth = endpoint?.startsWith("/api/reports") ? searchParams.get("month") : null;
  const reportYear = endpoint?.startsWith("/api/reports") ? searchParams.get("year") : null;
  const isReport = endpoint?.startsWith("/api/reports/") === true;
  const [generation, setGeneration] = useState(0);
  const reportPeriod = isReport ? searchParams.get("period") : null;
  const reportDate = isReport ? searchParams.get("date") : null;
  const apiFilters = useMemo(
    () => reportPeriod && reportDate
      ? { period: reportPeriod, date: reportDate }
      : { ...(reportMonth ? { month: reportMonth } : {}), ...(reportYear ? { year: reportYear } : {}) },
    [reportDate, reportMonth, reportPeriod, reportYear],
  );
  const requestKey = `${mode}:${endpoint ?? "none"}:${id ?? ""}:${mode === "list" ? `${page}:${JSON.stringify(apiFilters)}:${generation}` : ""}`;
  const [loadedRequestKey, setLoadedRequestKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<{ key: string; message: string } | null>(null);
  const loading =
    mode !== "create" && endpoint !== null && loadedRequestKey !== requestKey;
  const visibleError = error?.key === requestKey ? error.message : "";

  useEffect(() => {
    if (mode === "create" || !endpoint || ((mode === "detail" || mode === "edit") && !id)) {
      return;
    }

    let active = true;
    const url = mode === "list" ? endpoint : `${endpoint}/${encodeURIComponent(id!)}`;

    api
      .get(
        url,
        mode === "list"
            ? { params: { page, ...apiFilters } }
          : undefined,
      )
      .then((response) => {
        if (!active) return;
        if (mode === "list") {
          const result = extractApiPage<ResourceRecord>(response.data, collectionKey);
          setRecords(result.items);
          setHasMorePages(result.pagination.hasMorePages);
          return;
        }
        const item = extractRecord(response.data);
        setRecord(item);
        if (item) setFormValue(JSON.stringify(item, null, 2));
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        setError({
          key: requestKey,
          message: axios.isAxiosError(caughtError)
            ? caughtError.response?.data?.message ??
                `${t("Impossible de charger")} ${t(title).toLowerCase()}.`
            : `${t("Impossible de charger")} ${t(title).toLowerCase()}.`,
        });
      })
      .finally(() => {
        if (active) setLoadedRequestKey(requestKey);
      });

    return () => {
      active = false;
    };
  }, [apiFilters, collectionKey, endpoint, id, mode, page, requestKey, t, title]);

  if ((mode === "detail" || mode === "edit") && !id) {
    return (
      <section className="resource-page">
        <p className="form-error" role="alert">
          
          {t("Identifiant de la ressource manquant.")}
        </p>
      </section>
    );
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!endpoint) return;

    let payload: unknown;
    try {
      payload = JSON.parse(formValue);
      if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        setError({ key: requestKey, message: t("Les données doivent être un objet JSON.") });
        return;
      }
    } catch {
      setError({ key: requestKey, message: t("Le JSON saisi est invalide.") });
      return;
    }

    setSaving(true);
    setError(null);
    try {
      if (mode === "create") {
        await api.post(endpoint, payload);
        void notify.success(t("Enregistrement effectué"), `${t(title)} ${t("a bien été créé.")}`);
        navigate(basePath);
      } else if (id) {
        await api.put(`${endpoint}/${encodeURIComponent(id)}`, payload);
        void notify.success(t("Modifications enregistrées"), `${t(title)} ${t("a bien été mis à jour.")}`);
        navigate(`${basePath}/${id}`);
      }
    } catch (caughtError) {
      const status = axios.isAxiosError(caughtError)
        ? caughtError.response?.status
        : undefined;
      const message = status && status >= 500
        ? t("Une erreur inattendue est survenue. Veuillez réessayer plus tard.")
        : axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ??
            `${t("Impossible d'enregistrer")} ${t(title).toLowerCase()}.`
          : `${t("Impossible d'enregistrer")} ${t(title).toLowerCase()}.`;
      setError({
        key: requestKey,
        message,
      });
      await notify.errorDialog(
        t("Enregistrement impossible"),
        message,
        t("Compris"),
      );
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = async () => {
    if (!exportUrl) return;

    setExporting(true);
    setError(null);
    try {
      const response = await api.get(exportUrl, {
        responseType: "blob",
        params: apiFilters,
      });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${basePath.split("/").filter(Boolean).pop() ?? "rapport"}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (caughtError) {
      setError({
        key: requestKey,
        message: axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ??
              t("Impossible d'exporter le rapport.")
          : t("Impossible d'exporter le rapport."),
      });
      notify.error(
        t("Export impossible"),
        axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ?? t("Impossible d'exporter le rapport.")
          : t("Impossible d'exporter le rapport."),
      );
    } finally {
      setExporting(false);
    }
  };

  const generateReport = (period: ReportPeriod, date: string) => {
    const params = new URLSearchParams();

    if (period !== "all") {
      params.set("period", period);
      params.set("date", date);
    }

    setError(null);
    setGeneration((current) => current + 1);
    navigate({ pathname: basePath, search: params.toString() });
  };

  const filteredRecords = records.filter((item) =>
    JSON.stringify(visibleEntries(item)).toLocaleLowerCase("fr").includes(search.trim().toLocaleLowerCase("fr")),
  );

  return (
    <section className="resource-page">
      <header className="resource-page-header">
        <div>
          <h2>{mode === "create" ? `${t("Créer")} : ${t(title)}` : t(title)}</h2>
        </div>
        {mode === "list" && endpoint && canCreate && !isReport && (
          <Link className="btn-primary" to={`${basePath}/create`}>
            
            {t("Ajouter")}
          </Link>
        )}
        {mode === "list" && exportUrl && (
          <button
            className="btn-secondary"
            type="button"
            onClick={exportCsv}
            disabled={exporting}
          >
            {exporting ? t("Export...") : t("Exporter CSV")}
          </button>
        )}
        {(mode === "detail" || mode === "edit") && id && !readOnly && (
          <Link
            className="btn-secondary"
            to={
              mode === "edit"
                ? `${basePath}/${id}`
                : `${basePath}/${id}/edit`
            }
          >
            {mode === "edit" ? t("Retour au détail") : t("Modifier")}
          </Link>
        )}
      </header>

      {isReport && mode === "list" && (
        <ReportFilters
          key={searchParams.toString()}
          searchParams={searchParams}
          t={t}
          onGenerate={generateReport}
        />
      )}

      {!endpoint ? (
        <p role="status">
          
          {t("Ce module est prévu dans l’interface, mais son API n’est pas encore disponible dans le backend.")}
        </p>
      ) : mode === "create" && !canCreate ? (
        <p className="form-error" role="alert">
          
          {t("Vous n’avez pas la permission de créer cette ressource.")}
        </p>
      ) : loading ? (
        <div className="resource-list-placeholder" aria-hidden="true" />
      ) : mode === "list" ? (
        <>
          {visibleError && <p className="form-error" role="alert">{visibleError}</p>}
          <div className="resource-list-toolbar">
            <label className="resource-search">
              <Search size={17} aria-hidden="true" />
              <input
                aria-label={`${t("Rechercher dans")} ${t(title).toLocaleLowerCase("mg")}`}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder={t("Rechercher…")}
                value={search}
              />
            </label>
            <p aria-live="polite">
              {filteredRecords.length} {t("élément")}
              {search && ` ${t("sur")} ${records.length}`}
            </p>
          </div>
          <PageStatistics items={resourceStatistics(filteredRecords, language)} />
          {filteredRecords.length === 0 ? (
            <p className="resource-empty">
              {records.length === 0
                ? t("Aucun élément n’est enregistré pour le moment.")
                : t("Aucun élément ne correspond à cette recherche.")}
            </p>
          ) : (
            <div className="table-container resource-table-container">
              <table>
                <thead>
                  <tr>
                    {tableEntries(filteredRecords[0], basePath).map(([key]) => (
                      <th key={key}>{t(formatLabel(key))}</th>
                    ))}
                    <th>{t("Actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((item, index) => (
                    <tr key={item.id ?? index}>
                      {tableEntries(item, basePath).map(([key, value]) => (
                        <td key={key}>{formatEntryValue(key, value, t, language)}</td>
                      ))}
                      <td>
                        {!isReport && item.id != null && (
                          <Link className="resource-detail-link" to={`${basePath}/${item.id}`}>
                            
                            {t("Voir le détail")}
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {endpoint && (
            <PaginationControls
              page={page}
              hasNextPage={hasMorePages}
              onPageChange={setPage}
            />
          )}
        </>
      ) : visibleError ? (
        <p className="form-error" role="alert">
          {visibleError}
        </p>
      ) : mode === "detail" ? (
        record ? (
          <dl className="resource-details">
            {visibleEntries(record).map(([key, value]) => (
                <div key={key}>
                  <dt>{t(formatLabel(key))}</dt>
                  <dd>{formatValue(value, t)}</dd>
                </div>
              ))}
          </dl>
        ) : (
          <p>{t("Aucun détail disponible.")}</p>
        )
      ) : (
        <form className="user-form" onSubmit={submit}>
          <p className="resource-form-help">
            
            {t("Saisissez uniquement les champs demandés par cette ressource, au format JSON.")}
          </p>
          <label htmlFor="resource-json">
            
            {t("Données de la ressource (JSON)")}
          </label>
          <textarea
            id="resource-json"
            rows={14}
            spellCheck={false}
            value={formValue}
            onChange={(event) => setFormValue(event.target.value)}
          />
          <div className="modal-actions">
            <button
              className="btn-secondary"
              type="button"
              onClick={() =>
                navigate(id ? `${basePath}/${id}` : basePath)
              }
            >
              
              {t("Annuler")}
            </button>
            <button className="btn-primary" type="submit" disabled={saving}>
              {saving ? t("Enregistrement...") : t("Enregistrer")}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
