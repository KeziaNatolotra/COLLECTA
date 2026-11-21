import { useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import { useNavigate, useOutletContext, useParams, useSearchParams } from "react-router-dom";
import api from "@/services/api";
import { notify } from "@/services/alerts";
import Loading from "@/components/ui/Loading";
import Modal from "@/components/ui/Modal";
import "./Obligation.css";
import type { Taxe } from "@/types/Taxe";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface ContribuableProfile {
  surface: number | string | null;
  nombre_unites: number | null;
  reference: string | null;
  statut?: string | null;
  contribuables_type_id: number | null;
  zone_id: number | null;
  marche_id: number | null;
  fokontany_id: number | null;
  contribuable_type?: { nom: string } | null;
  zone?: { nom: string } | null;
  marche?: { nom: string } | null;
  fokontany?: { nom: string } | null;
}

interface Contribuable {
  id: number;
  nom: string;
  prenom: string | null;
  email: string;
  is_active: boolean;
  contribuable: ContribuableProfile | null;
}

interface AffectationPeriodicite {
  id: number;
  libelle: string;
  frequence?: string;
  date_debut?: string | null;
  date_fin?: string | null;
  regles_echeance?: string | null;
}

interface Affectation {
  id: number;
  taxe_id: number;
  taxe: Taxe;
  periodicite: AffectationPeriodicite | null;
  contribuable_id: number | null;
  contribuable?: {
    id: number;
    nom: string;
    prenom: string | null;
  } | null;
  nombre_jours: number | null;
  nombre_nuitees?: number | null;
  quantite?: number | string | null;
  surface: number | string | null;
  nombre_unites: number | null;
  is_active: boolean;
  date_debut: string;
  date_fin: string | null;
  delai_paiement_jours: number;
  prix_reference: number | string | null;
  contribuables_type_id: number | null;
  zone_id: number | null;
  marche_id: number | null;
  fokontany_id: number | null;
  categorie_contribuable: string | null;
  zone: string | null;
  marche: string | null;
  secteur: string | null;
}

interface ObligationForm {
  contribuable_id: string;
  affectation_id: string;
  observations: string;
}

type CalculationParameter =
  | "surface"
  | "nombre_unites"
  | "jour_stand"
  | "nombre_jours"
  | "nombre_nuitees"
  | "quantite";

const calculationLabels: Record<CalculationParameter, string> = {
  surface: "Surface réelle (m²)",
  nombre_unites: "Nombre d’unités concernées",
  jour_stand: "Durée d’occupation (jours)",
  nombre_jours: "Nombre de jours",
  nombre_nuitees: "Nombre de nuitées",
  quantite: "Quantité",
};

const calculationParameterNames = new Set<string>([
  "surface",
  "nombre_unites",
  "jour_stand",
  "nombre_jours",
  "nombre_nuitees",
  "quantite",
]);

function isCalculationParameter(parameter: string): parameter is CalculationParameter {
  return calculationParameterNames.has(parameter);
}

const now = new Date();
const today = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
  .toISOString()
  .slice(0, 10);

const initialForm: ObligationForm = {
  contribuable_id: "",
  affectation_id: "",
  observations: "",
};

function matchesAffectation(
  affectation: Affectation,
  contribuable: Contribuable,
): boolean {
  const profile = contribuable.contribuable;
  if (!profile) return false;
  if (affectation.contribuable_id && affectation.contribuable_id !== contribuable.id) {
    return false;
  }

  const targets = [
    {
      assignmentId: affectation.contribuables_type_id,
      assignmentName: affectation.categorie_contribuable,
      profileId: profile.contribuables_type_id,
      profileName: profile.contribuable_type?.nom,
    },
    {
      assignmentId: affectation.zone_id,
      assignmentName: affectation.zone,
      profileId: profile.zone_id,
      profileName: profile.zone?.nom,
    },
    {
      assignmentId: affectation.marche_id,
      assignmentName: affectation.marche,
      profileId: profile.marche_id,
      profileName: profile.marche?.nom,
    },
    {
      assignmentId: affectation.fokontany_id,
      assignmentName: affectation.secteur,
      profileId: profile.fokontany_id,
      profileName: profile.fokontany?.nom,
    },
  ];

  return targets.every(({ assignmentId, assignmentName, profileId, profileName }) => {
    if (assignmentId != null) return assignmentId === profileId;
    if (assignmentName) {
      return assignmentName.toLocaleLowerCase("fr") ===
        (profileName ?? "").toLocaleLowerCase("fr");
    }
    return true;
  });
}

function parseLocalDate(value: string | null | undefined): Date | null {
  if (!value) return null;

  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return null;

  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : null;
}

function formatLocalDate(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function customInterval(rules: string | null | undefined): number | null {
  if (!rules) return null;

  try {
    const parsed: unknown = JSON.parse(rules);
    if (typeof parsed !== "object" || parsed === null) return null;

    const interval = (parsed as Record<string, unknown>).intervalle_jours;
    return typeof interval === "number" && Number.isInteger(interval)
      ? interval
      : null;
  } catch {
    return null;
  }
}

function calculateDueDate(
  affectation: Affectation,
  referenceDate: string,
): string | null {
  const periodicite: AffectationPeriodicite | null =
    affectation.taxe.periodicite ?? affectation.periodicite;
  const date = parseLocalDate(referenceDate);
  const applicationStart = parseLocalDate(
    affectation.date_debut || affectation.taxe.date_debut,
  );
  const applicationEnd = parseLocalDate(
    affectation.date_fin ?? affectation.taxe.date_fin,
  );

  if (!periodicite || !periodicite.frequence || !date || !applicationStart) {
    return null;
  }

  const periodicityStart = parseLocalDate(periodicite.date_debut);
  const periodicityEnd = parseLocalDate(periodicite.date_fin);
  if (
    (periodicite.date_debut && !periodicityStart) ||
    (periodicityStart && date < periodicityStart) ||
    (periodicite.date_fin && !periodicityEnd) ||
    (periodicityEnd && date > periodicityEnd) ||
    date < applicationStart ||
    (applicationEnd && date > applicationEnd)
  ) {
    return null;
  }

  let start = new Date(date);
  let end = new Date(date);

  switch (periodicite.frequence) {
    case "journaliere":
      break;
    case "hebdomadaire": {
      const daysSinceMonday = (date.getDay() + 6) % 7;
      start.setDate(date.getDate() - daysSinceMonday);
      end = new Date(start);
      end.setDate(start.getDate() + 6);
      break;
    }
    case "mensuelle":
      start = new Date(date.getFullYear(), date.getMonth(), 1);
      end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
      break;
    case "trimestrielle": {
      const firstMonth = Math.floor(date.getMonth() / 3) * 3;
      start = new Date(date.getFullYear(), firstMonth, 1);
      end = new Date(date.getFullYear(), firstMonth + 3, 0);
      break;
    }
    case "semestrielle": {
      const firstMonth = date.getMonth() < 6 ? 0 : 6;
      start = new Date(date.getFullYear(), firstMonth, 1);
      end = new Date(date.getFullYear(), firstMonth + 6, 0);
      break;
    }
    case "annuelle":
      start = new Date(date.getFullYear(), 0, 1);
      end = new Date(date.getFullYear(), 12, 0);
      break;
    case "ponctuelle":
      start = applicationStart;
      end = applicationEnd ?? applicationStart;
      break;
    case "personnalisee": {
      const interval = affectation.taxe.n ??
        customInterval(periodicite.regles_echeance);
      if (!interval || interval < 1) return null;

      const elapsedDays = Math.floor(
        (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
          Date.UTC(
            applicationStart.getFullYear(),
            applicationStart.getMonth(),
            applicationStart.getDate(),
          )) /
          86_400_000,
      );
      start = new Date(applicationStart);
      start.setDate(
        applicationStart.getDate() + Math.floor(elapsedDays / interval) * interval,
      );
      end = new Date(start);
      end.setDate(start.getDate() + interval - 1);
      break;
    }
    default:
      return null;
  }

  if (start > date || end < date || (applicationEnd && start > applicationEnd)) {
    return null;
  }

  end.setDate(end.getDate() + affectation.delai_paiement_jours);
  return formatLocalDate(end);
}

export default function ObligationCreate() {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const { id: routeContributorId } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const requestedTaxeId = searchParams.get("taxe_id");
  const outletContext = useOutletContext<{ permissions?: string[] } | null>();
  const permissions = outletContext?.permissions ?? [];
  const canGenerate = permissions.includes("obligations.generate");
  const [form, setForm] = useState<ObligationForm>(initialForm);
  const [quantites, setQuantites] = useState<Partial<Record<CalculationParameter, string>>>({});
  const [contribuables, setContribuables] = useState<Contribuable[]>([]);
  const [affectations, setAffectations] = useState<Affectation[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [loadErrors, setLoadErrors] = useState<Record<string, string>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!canGenerate) return;

    let active = true;

    Promise.allSettled([
      api.get<{ contribuables: Contribuable[] }>("/api/contribuables"),
      api.get<Affectation[]>("/api/affectations"),
    ])
      .then(([contribuablesResult, affectationsResult]) => {
        if (!active) return;

        const errors: Record<string, string> = {};
        let loadedContributors: Contribuable[] | null = null;
        let loadedAffectations: Affectation[] | null = null;

        if (contribuablesResult.status === "fulfilled") {
          const activeContributors = (contribuablesResult.value.data.contribuables ?? []).filter(
            (contribuable) =>
              contribuable.is_active &&
              (!contribuable.contribuable?.statut ||
                contribuable.contribuable.statut === "actif"),
          );
          loadedContributors = activeContributors;
          setContribuables(activeContributors);

          if (
            routeContributorId &&
            activeContributors.some((contribuable) => String(contribuable.id) === routeContributorId)
          ) {
            setForm((current) => ({ ...current, contribuable_id: routeContributorId }));
          } else if (routeContributorId) {
            errors.contribuables = "Le contribuable demandé est introuvable ou inactif.";
          }
        } else {
          errors.contribuables = getLoadError(contribuablesResult.reason, "les contribuables");
        }

        if (affectationsResult.status === "fulfilled") {
          loadedAffectations =
            Array.isArray(affectationsResult.value.data)
              ? affectationsResult.value.data
              : [];
          setAffectations(loadedAffectations);
        } else {
          errors.affectations = getLoadError(affectationsResult.reason, "les affectations");
        }

        if (routeContributorId && requestedTaxeId && loadedContributors && loadedAffectations) {
          const contributor = loadedContributors.find(
            (item) => String(item.id) === routeContributorId,
          );
          const affectation = contributor
            ? loadedAffectations.find(
                (item) =>
                item.is_active &&
                item.taxe?.is_active &&
                  String(item.taxe_id) === requestedTaxeId &&
                item.contribuable_id === contributor.id &&
                  matchesAffectation(item, contributor),
              )
            : undefined;

          if (contributor && affectation) {
            setForm((current) => ({
              ...current,
              contribuable_id: current.contribuable_id || routeContributorId,
              affectation_id: current.affectation_id || String(affectation.id),
            }));
          }
        }

        setLoadErrors(errors);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [canGenerate, requestedTaxeId, routeContributorId]);

  const selectedAffectation = affectations.find(
    (affectation) => String(affectation.id) === form.affectation_id,
  );
  const selectedTax = selectedAffectation?.taxe;
  const selectedContributor = contribuables.find(
    (contribuable) => String(contribuable.id) === form.contribuable_id,
  );
  const dateEcheance = selectedAffectation
    ? calculateDueDate(selectedAffectation, today)
    : null;

  const availableAffectations = useMemo(
    () => affectations.filter(
      (affectation) =>
        !routeContributorId ||
        String(affectation.contribuable_id) === routeContributorId,
    ),
    [affectations, routeContributorId],
  );

  const matchingContribuables = useMemo(
    () => selectedAffectation
      ? contribuables.filter((contribuable) =>
          matchesAffectation(selectedAffectation, contribuable),
        )
      : [],
    [contribuables, selectedAffectation],
  );

  const configuredParameters = selectedTax
    ? selectedTax.parametres_calcul ??
      (selectedTax.base_calcul ? [selectedTax.base_calcul] : [])
    : [];
  const isPercentageTax = configuredParameters.includes("pourcentage");
  const calculationParameters = configuredParameters.filter(isCalculationParameter);

  const quantityValue = (parameter: CalculationParameter): string => {
    const enteredValue = quantites[parameter];
    if (enteredValue !== undefined) return enteredValue;

    const profile = selectedContributor?.contribuable;
    const profileValue = (() => {
      switch (parameter) {
        case "surface":
          return selectedAffectation?.surface ?? profile?.surface;
        case "nombre_unites":
          return selectedAffectation?.nombre_unites ?? profile?.nombre_unites;
        case "jour_stand":
        case "nombre_jours":
          return selectedAffectation?.nombre_jours;
        case "nombre_nuitees":
          return selectedAffectation?.nombre_nuitees;
        case "quantite":
          return selectedAffectation?.quantite;
      }
    })();

    return profileValue == null ? "" : String(profileValue);
  };

  const amountPreview = useMemo(() => {
    if (!selectedTax) return null;
    if (selectedTax.type_montant === "fixe") {
      return selectedTax.montant_fixe == null ? null : Number(selectedTax.montant_fixe);
    }

    if (isPercentageTax) {
      if (selectedAffectation?.prix_reference == null || selectedTax.tarif_unitaire == null) {
        return null;
      }

      return Number(
        (
          (Number(selectedAffectation.prix_reference) * Number(selectedTax.tarif_unitaire)) /
          100
        ).toFixed(2),
      );
    }

    if (calculationParameters.length === 0 || selectedTax.tarif_unitaire == null) return null;

    const values = calculationParameters.map((parameter) => quantityValue(parameter));
    if (values.some((value) => value === "" || !Number.isFinite(Number(value)))) return null;

    return values.reduce(
      (amount, value) => amount * Number(value),
      Number(selectedTax.tarif_unitaire),
    );
  }, [calculationParameters, quantites, selectedAffectation, selectedContributor, selectedTax]);

  const updateField = <K extends keyof ObligationForm>(field: K, value: ObligationForm[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setError("");
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!dateEcheance) {
      setError(t("Impossible de calculer la date d’échéance à partir de l’affectation."));
      return;
    }

    setSaving(true);
    setError("");
    setFieldErrors({});

    const payload = {
      contribuable_id: Number(form.contribuable_id),
      affectation_id: Number(form.affectation_id),
      date_echeance: dateEcheance,
      observations: form.observations.trim() || null,
      quantites: Object.fromEntries(
        calculationParameters
          .map((parameter) => [parameter, quantityValue(parameter)] as const)
          .filter(([, value]) => value !== ""),
      ),
    };

    try {
      await api.post("/api/obligations", payload);
      navigate("/obligations");
    } catch (caughtError: unknown) {
      if (axios.isAxiosError(caughtError)) {
        const status = caughtError.response?.status;
        const errors = caughtError.response?.data?.errors ?? {};
        setFieldErrors(
          errors.contribuable_id && !errors.affectation_id
            ? { ...errors, affectation_id: errors.contribuable_id }
            : errors,
        );

        if (status === 409) {
          await notify.errorDialog(
            t("Obligation déjà enregistrée"),
            t("Une obligation existe déjà pour ce contribuable, cette taxe et cette période."),
            t("Compris"),
          );
        } else if (status === 422) {
          await notify.errorDialog(
            t("Vérification nécessaire"),
            t("Vérifiez les informations saisies puis réessayez."),
            t("Compris"),
          );
        } else {
          await notify.errorDialog(
            status && status >= 500 ? t("Erreur technique") : t("Création impossible"),
            status && status >= 500
              ? t("Une erreur inattendue est survenue. Veuillez réessayer plus tard.")
              : t("Impossible de créer l’obligation. Vérifiez les informations saisies."),
            t("Compris"),
          );
        }
      } else {
        await notify.errorDialog(
          t("Erreur technique"),
          t("Une erreur inattendue est survenue. Veuillez réessayer plus tard."),
          t("Compris"),
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const fieldError = (field: string) =>
    fieldErrors[field]?.[0] ? (
      <span className="form-error" role="alert">
        {fieldErrors[field][0]}
      </span>
    ) : null;

  if (!canGenerate) {
    return <p className="form-error" role="alert">{t("Vous n’avez pas la permission de créer des obligations.")}</p>;
  }

  if (loading) {
    return <Loading label={t("Chargement des données de l’obligation...")} />;
  }

  return (
    <Modal
      open
      title={t("Créer une obligation")}
      className="user-modal-panel obligation-modal-panel"
      onClose={() => navigate("/obligations")}
    >
      <div className="obligation-modal-content">

        {error && <p className="form-error" role="alert">{error}</p>}
        {Object.entries(loadErrors).map(([resource, message]) => (
          <p className="form-error" role="alert" key={resource}>
            
            {t("Chargement de")} {resource} {t("impossible :")} {message}
          </p>
        ))}

        <form className="obligation-modal-form" onSubmit={submit}>
          <div className="obligation-form-grid">
            <label className="obligation-form-field">
              <span>{t("Affectation")}</span>
              <select
                required
                value={form.affectation_id}
                onChange={(event) => {
                  const affectationId = event.target.value;
                  const affectation = availableAffectations.find(
                    (item) => String(item.id) === affectationId,
                  );
                  updateField("affectation_id", affectationId);
                  updateField(
                    "contribuable_id",
                    affectation?.contribuable_id
                      ? String(affectation.contribuable_id)
                      : "",
                  );
                  setQuantites({});
                }}
              >
                <option value="">{t("Sélectionner une affectation")}</option>
                {availableAffectations.map((affectation) => {
                  const contributor = contribuables.find(
                    (item) => item.id === affectation.contribuable_id,
                  );
                  const isSelectable =
                    affectation.contribuable_id !== null &&
                    affectation.is_active &&
                    affectation.taxe?.is_active === true &&
                    contributor !== undefined &&
                    matchesAffectation(affectation, contributor);
                  const assignedContributor =
                    affectation.contribuable ?? contributor;
                  const unavailableReason =
                    affectation.contribuable_id === null
                      ? " — Affectation collective"
                      : !affectation.is_active
                        ? " — Affectation inactive"
                        : !affectation.taxe?.is_active
                          ? " — Taxe inactive"
                          : !isSelectable
                            ? " — Aucun contribuable actif correspondant"
                            : "";

                  return (
                    <option
                      key={affectation.id}
                      value={affectation.id}
                      disabled={!isSelectable}
                    >
                      #{affectation.id} — {affectation.taxe.libelle}
                      {affectation.periodicite
                        ? ` (${affectation.periodicite.libelle})`
                        : ""}
                      {assignedContributor
                        ? ` — ${assignedContributor.nom} ${assignedContributor.prenom ?? ""}`.trim()
                        : ""}
                      {unavailableReason}
                    </option>
                  );
                })}
              </select>
              <span className="obligation-form-note">
                
                {t("Toutes les affectations enregistrées sont affichées. Les affectations inactives ou collectives ne sont pas sélectionnables ici.")}
              </span>
              {fieldError("affectation_id")}
            </label>

            {selectedTax && (
              <section className="obligation-gen-summary obligation-form-field-full" aria-label={t("Informations sur la taxe")}>
                <strong>{selectedTax.libelle}</strong>
                <p>{t("Code :")} {selectedTax.code}</p>
                <p>{t("Nature :")} {selectedTax.nature === "redevance" ? t("Redevance") : t("Taxe")}</p>
                {selectedTax.description && <p>{t("Description :")} {selectedTax.description}</p>}
                <p>
                  
                  {t("Calcul :")} {selectedTax.type_montant === "fixe"
                    ? `Montant fixe — ${Number(selectedTax.montant_fixe ?? 0).toLocaleString(localeForLanguage(language))} Ar`
                    : isPercentageTax
                      ? `Prix de référence × ${selectedTax.tarif_unitaire}% ÷ 100`
                      : `${calculationParameters.join(" × ") || "Paramètres"} × tarif unitaire`}
                </p>
                {selectedTax.type_montant === "regle" && (
                  <p>
                    {isPercentageTax ? "Taux : " : "Tarif unitaire : "}
                    {Number(selectedTax.tarif_unitaire ?? 0).toLocaleString(localeForLanguage(language))}
                    {isPercentageTax ? " %" : " Ar"}
                  </p>
                )}
                {isPercentageTax && (
                  <p>
                    
                    {t("Prix de référence :")}{" "}
                    {selectedAffectation?.prix_reference == null
                      ? t("non renseigné")
                      : `${Number(selectedAffectation.prix_reference).toLocaleString(localeForLanguage(language))} Ar`}
                  </p>
                )}
                <p>
                  
                  {t("Périodicité :")} {selectedAffectation?.periodicite?.libelle ?? "—"}
                </p>
              </section>
            )}

            {selectedTax?.type_montant === "regle" &&
              calculationParameters.map((parameter) => (
                <label key={parameter} className="obligation-form-field">
                  <span>{t(calculationLabels[parameter])}</span>
                  <input
                    required
                    type="number"
                    min={["jour_stand", "nombre_jours", "nombre_nuitees"].includes(parameter) ? "1" : "0"}
                    step={["surface", "quantite"].includes(parameter) ? "0.01" : "1"}
                    value={quantityValue(parameter)}
                    onChange={(event) =>
                      setQuantites((current) => ({
                        ...current,
                        [parameter]: event.target.value,
                      }))
                    }
                  />
                  {fieldError(`quantites.${parameter}`)}
                </label>
              ))}

            <label className="obligation-form-field">
              <span>{t("Date d’échéance (calculée selon l’affectation)")}</span>
              <input
                required
                type="date"
                value={dateEcheance ?? ""}
                readOnly
              />
              {fieldError("date_echeance")}
              {selectedAffectation && !dateEcheance && (
                <span className="form-error" role="alert">
                  
                  {t("Impossible de calculer l’échéance à partir de cette affectation.")}
                </span>
              )}
              <span className="obligation-form-help">
                
                {t("Calculée selon la période de facturation et le délai de paiement de l’affectation.")}
              </span>
            </label>

            <label className="obligation-form-field obligation-form-field-full">
              <span>{t("Observations (facultatives)")}</span>
              <textarea
                maxLength={2000}
                value={form.observations}
                onChange={(event) => updateField("observations", event.target.value)}
              />
              {fieldError("observations")}
            </label>
          </div>

          {selectedTax && (
            <p className="obligation-gen-summary" role="status">
              {amountPreview == null
                ? selectedTax.type_montant === "regle"
                  ? isPercentageTax
                    ? t("Le prix de référence doit être renseigné dans l’affectation.")
                    : t("Renseignez les paramètres manquants pour calculer le montant.")
                  : t("Le montant sera déterminé par la configuration de la taxe.")
                : `Montant à payer : ${amountPreview.toLocaleString(localeForLanguage(language))} Ar`}
            </p>
          )}

          {selectedTax && dateEcheance && (
            <p className="obligation-gen-summary" role="status">
              
              {t("Statut prévu selon l’échéance :")}{" "}
              {dateEcheance < today ? "En retard" : t("À payer")}
            </p>
          )}

          {availableAffectations.length === 0 &&
            !loadErrors.affectations &&
            !loadErrors.contribuables && (
              <p role="status" className="obligation-gen-summary">
                
                {t("Aucune affectation n’est disponible pour ce contribuable.")}
              </p>
            )}

          {selectedAffectation && matchingContribuables.length === 0 && (
            <p role="alert" className="form-error">
              {loadErrors.affectations
                ? t("Les affectations n’ont pas pu être chargées. Vérifiez que votre rôle possède la permission de consultation des affectations.")
                : t("Aucun contribuable actif ne correspond à cette affectation.")}
            </p>
          )}

          <div className="obligation-modal-actions">
            <button className="btn-secondary" type="button" onClick={() => navigate("/obligations")} disabled={saving}>
              
              {t("Annuler")}
            </button>
            <button
              className="btn-primary"
              type="submit"
              disabled={
                saving ||
                Boolean(loadErrors.contribuables || loadErrors.affectations) ||
                contribuables.length === 0 ||
                availableAffectations.length === 0 ||
                !selectedAffectation ||
                !selectedContributor ||
                !dateEcheance ||
                (selectedAffectation && matchingContribuables.length === 0) ||
                amountPreview == null
              }
            >
              {saving ? t("Enregistrement...") : t("Créer l’obligation")}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

function getLoadError(error: unknown, resource: string): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message ?? `Impossible de récupérer ${resource}. Vérifiez vos permissions.`;
  }

  return `Impossible de récupérer ${resource}.`;
}