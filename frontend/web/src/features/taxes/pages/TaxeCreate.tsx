import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import api from "@/services/api";
import Loading from "@/components/ui/Loading";
import Modal from "@/components/ui/Modal";
import "./TaxeCreate.css";
import { useLanguage } from "@/i18n/LanguageProvider";

type CalculationMode =
  | "fixe"
  | "surface"
  | "quantite"
  | "nombre_unites"
  | "nombre_jours"
  | "nombre_nuitees"
  | "pourcentage"
  | "tranche"
  | "combinaison";

type CalculationParameter =
  | "surface"
  | "quantite"
  | "nombre_unites"
  | "jour_stand"
  | "nombre_jours"
  | "nombre_nuitees"
  | "pourcentage"
  | "tranche";

interface TaxeTranche {
  minimum: string;
  maximum: string;
  montant: string;
}

type TaxeForm = {
  code: string;
  libelle: string;
  description: string;
  nature: "taxe" | "redevance";
  calculationMode: CalculationMode;
  montant: string;
  tarif_unitaire: string;
  base_calcul: CalculationParameter | "base_imposable" | null;
  parametres_calcul: CalculationParameter[];
  tranches: TaxeTranche[];
  periodicite_id: string;
  n: string;
  delai: string;
  partiel: boolean;
  is_active: boolean;
};

interface Periodicite {
  id: number;
  libelle: string;
  frequence: string;
  is_active: boolean;
}

interface TaxeRecord {
  code: string;
  libelle: string;
  description: string | null;
  nature: TaxeForm["nature"];
  type_montant: "fixe" | "regle";
  montant: number | string | null;
  montant_fixe: number | string | null;
  tarif_unitaire: number | string | null;
  base_calcul: CalculationParameter | "base_imposable" | null;
  parametres_calcul: CalculationParameter[] | null;
  tranches: { minimum: number | string; maximum: number | string | null; montant: number | string }[] | null;
  periodicite_id: number | null;
  periodicite?: { id: number; libelle: string; frequence: string } | null;
  n: number | null;
  delai: number | null;
  delai_paiement_jours: number | null;
  partiel: boolean;
  is_active: boolean;
}

const frequencyLabels: Record<string, string> = {
  journaliere: "Journalière",
  hebdomadaire: "Hebdomadaire",
  mensuelle: "Mensuelle",
  trimestrielle: "Trimestrielle",
  semestrielle: "Semestrielle",
  annuelle: "Annuelle",
  ponctuelle: "Ponctuelle",
  personnalisee: "Personnalisée",
};

const initialForm: TaxeForm = {
  code: "",
  libelle: "",
  description: "",
  nature: "taxe",
  calculationMode: "fixe",
  montant: "",
  tarif_unitaire: "",
  base_calcul: "surface",
  parametres_calcul: [],
  tranches: [{ minimum: "0", maximum: "", montant: "" }],
  periodicite_id: "",
  n: "",
  delai: "0",
  partiel: false,
  is_active: true,
};

const calculationLabels: Record<Exclude<CalculationMode, "combinaison">, string> = {
  fixe: "Montant fixe",
  surface: "Par surface",
  quantite: "Par quantité",
  nombre_unites: "Par nombre d’unités",
  nombre_jours: "Par durée (jours)",
  nombre_nuitees: "Par nuitée",
  pourcentage: "Pourcentage",
  tranche: "Par tranche",
};

const trancheMeasureOptions = [
  ["surface", "Surface (m²)"],
  ["quantite", "Quantité"],
  ["nombre_unites", "Nombre d’unités"],
  ["nombre_jours", "Nombre de jours"],
  ["nombre_nuitees", "Nombre de nuitées"],
  ["base_imposable", "Base imposable (Ar)"],
] as const;

function extractPeriodicites(data: unknown, t: (message: string) => string): Periodicite[] {
  if (Array.isArray(data)) return data as Periodicite[];
  if (data && typeof data === "object" && "data" in data && Array.isArray(data.data)) {
    return data.data as Periodicite[];
  }
  throw new Error(t("Le format de la liste des périodicités est invalide."));
}

export function TaxeFormPage({
  mode = "create",
}: {
  mode?: "create" | "edit";
}) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const editing = mode === "edit";
  const missingTaxeId = editing && !id;
  const closeModal = () => navigate(editing && id ? `/taxes/${id}` : "/taxes");
  const [form, setForm] = useState<TaxeForm>(initialForm);
  const [periodicites, setPeriodicites] = useState<Periodicite[]>([]);
  const [loadingTaxe, setLoadingTaxe] = useState(editing);
  const [loadingPeriodicites, setLoadingPeriodicites] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const pageError = missingTaxeId
    ? "Identifiant de la taxe manquant."
    : error;
  const periodicite = periodicites.find(
    (item) => String(item.id) === form.periodicite_id,
  );
  const isCustomFrequency = periodicite?.frequence === "personnalisee";

  useEffect(() => {
    let active = true;

    api
      .get<unknown>("/api/periodicites", { params: { active_only: true } })
      .then(({ data }) => {
        if (active) setPeriodicites(extractPeriodicites(data, t));
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        setError(
          axios.isAxiosError(caughtError)
            ? caughtError.response?.data?.message ?? t("Impossible de charger les périodicités.")
            : caughtError instanceof Error
              ? caughtError.message
              : t("Impossible de charger les périodicités."),
        );
      })
      .finally(() => {
        if (active) setLoadingPeriodicites(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!editing || !id) return;

    let active = true;
    api
      .get<TaxeRecord>(`/api/taxes/${encodeURIComponent(id)}`)
      .then(({ data }) => {
        if (!active) return;
        const parameters: CalculationParameter[] = data.parametres_calcul
          ?? (
            data.base_calcul && data.base_calcul !== "base_imposable"
              ? [data.base_calcul]
              : []
          );
        const calculationMode: CalculationMode = data.type_montant === "fixe"
          ? "fixe"
          : parameters.includes("tranche")
            ? "tranche"
            : parameters.includes("pourcentage")
              ? "pourcentage"
              : parameters.length > 1
                ? "combinaison"
                : parameters[0] === "jour_stand"
                  ? "nombre_jours"
                  : parameters[0] ?? "surface";
        setForm({
          code: data.code,
          libelle: data.libelle ?? "",
          description: data.description ?? "",
          nature: data.nature,
          calculationMode,
          montant: String(data.montant ?? data.montant_fixe ?? ""),
          tarif_unitaire: String(data.tarif_unitaire ?? ""),
          base_calcul: data.base_calcul ?? "surface",
          parametres_calcul: parameters,
          tranches: (data.tranches ?? []).map((tranche) => ({
            minimum: String(tranche.minimum),
            maximum: tranche.maximum == null ? "" : String(tranche.maximum),
            montant: String(tranche.montant),
          })),
          periodicite_id: String(data.periodicite_id ?? data.periodicite?.id ?? ""),
          n: data.n == null ? "" : String(data.n),
          delai: String(data.delai ?? data.delai_paiement_jours ?? 0),
          partiel: data.partiel ?? false,
          is_active: data.is_active,
        });
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        setError(
          axios.isAxiosError(caughtError)
            ? caughtError.response?.data?.message ?? t("Impossible de charger la taxe.")
            : t("Impossible de charger la taxe."),
        );
      })
      .finally(() => {
        if (active) setLoadingTaxe(false);
      });

    return () => {
      active = false;
    };
  }, [editing, id]);

  const updateField = <K extends keyof TaxeForm>(
    field: K,
    value: TaxeForm[K],
  ) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setError("");
  };

  const updateCalculationMode = (calculationMode: CalculationMode) => {
    setForm((current) => ({
      ...current,
      calculationMode,
      parametres_calcul:
        calculationMode === "fixe" || calculationMode === "combinaison"
          ? current.parametres_calcul
          : [calculationMode],
      base_calcul:
        calculationMode === "tranche" ? current.base_calcul ?? "surface" : null,
      tranches:
        calculationMode === "tranche" && current.tranches.length === 0
          ? [{ minimum: "0", maximum: "", montant: "" }]
          : current.tranches,
    }));
    setFieldErrors({});
    setError("");
  };

  const updateTranche = (
    index: number,
    field: keyof TaxeTranche,
    value: string,
  ) => {
    setForm((current) => ({
      ...current,
      tranches: current.tranches.map((tranche, trancheIndex) =>
        trancheIndex === index ? { ...tranche, [field]: value } : tranche,
      ),
    }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next.tranches;
      delete next[`tranches.${index}.${field}`];
      return next;
    });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setFieldErrors({});

    const calculationPayload = form.calculationMode === "fixe"
      ? {
          type_montant: "fixe",
          montant_fixe: Number(form.montant),
        }
      : form.calculationMode === "tranche"
        ? {
            type_montant: "regle",
            parametres_calcul: ["tranche"],
            base_calcul: form.base_calcul,
            tranches: form.tranches.map((tranche) => ({
              minimum: Number(tranche.minimum),
              maximum: tranche.maximum === "" ? null : Number(tranche.maximum),
              montant: Number(tranche.montant),
            })),
          }
        : form.calculationMode === "combinaison"
          ? {
              type_montant: "regle",
              parametres_calcul: form.parametres_calcul,
              tarif_unitaire: Number(form.tarif_unitaire),
            }
          : {
              type_montant: "regle",
              parametres_calcul: [form.calculationMode],
              tarif_unitaire: Number(form.tarif_unitaire),
            };
    const payload = {
      libelle: form.libelle.trim(),
      description: form.description.trim() || null,
      nature: form.nature,
      ...calculationPayload,
      periodicite_id: Number(form.periodicite_id),
      n: isCustomFrequency ? Number(form.n) : null,
      delai: Number(form.delai),
      partiel: form.partiel,
      is_active: form.is_active,
    };

    try {
      if (editing && id) {
        await api.put(`/api/taxes/${encodeURIComponent(id)}`, payload);
        navigate(`/taxes/${id}`);
      } else {
        await api.post("/api/taxes", payload);
        navigate("/taxes");
      }
    } catch (caughtError: unknown) {
      if (axios.isAxiosError(caughtError)) {
        setFieldErrors(caughtError.response?.data?.errors ?? {});
        setError(
          caughtError.response?.data?.message ??
            t("Impossible d'enregistrer la taxe. Vérifiez les champs saisis."),
        );
      } else {
        setError(t("Une erreur est survenue lors de l'enregistrement de la taxe."));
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

  return (
    <Modal
      open
      title={editing ? t("Modifier une taxe ou une redevance") : t("Créer une taxe ou une redevance")}
      className="user-modal-panel taxe-modal-panel taxe-form-modal"
      onClose={closeModal}
    >
      <section className="resource-page taxe-modal-content">
        <header className="page-header">
          <div>
            <h2>{editing ? t("Modifier une taxe ou une redevance") : t("Créer une taxe ou une redevance")}</h2>
            <p>{t("La taxe définit une règle de calcul récurrente ; sa création ne génère pas de dette.")}</p>
          </div>
        </header>

        {pageError && <p className="form-error" role="alert">{pageError}</p>}

        {(loadingTaxe || loadingPeriodicites) && !missingTaxeId ? (
          <Loading label={t("Chargement de la configuration...")} />
        ) : (
          <form className="user-form taxe-form" onSubmit={submit}>
            <section className="taxe-form-section">
              <h3>{t("Informations générales")}</h3>
              <div className="taxe-form-grid">
                <label>
                  
                  {t("Code")}
                  <input
                    readOnly
                    value={form.code || "Généré automatiquement à la création"}
                    aria-label={t("Code généré automatiquement")}
                  />
                </label>

                <label>
                  
                  {t("Libellé")}
                  <input
                    required
                    maxLength={150}
                    value={form.libelle}
                    onChange={(event) => updateField("libelle", event.target.value)}
                  />
                  {fieldError("libelle")}
                </label>

                <label>
                  {t("Nature")}
                  <select
                    value={form.nature}
                    onChange={(event) =>
                      updateField("nature", event.target.value as TaxeForm["nature"])
                    }
                  >
                    <option value="taxe">{t("Taxe")}</option>
                    <option value="redevance">{t("Redevance")}</option>
                  </select>
                  {fieldError("nature")}
                </label>

                <label className="taxe-form-full">
                  
                  {t("Description")}
                  <textarea
                    value={form.description}
                    onChange={(event) => updateField("description", event.target.value)}
                  />
                  {fieldError("description")}
                </label>
              </div>
            </section>

            <section className="taxe-form-section">
              <h3>{t("Règle de taxation")}</h3>
              <div className="taxe-form-grid">
                <label>
                  
                  {t("Règle de calcul")}
                  <select
                    value={form.calculationMode}
                    onChange={(event) =>
                      updateCalculationMode(event.target.value as CalculationMode)
                    }
                  >
                    {Object.entries(calculationLabels).map(([value, label]) => (
                      <option key={value} value={value}>{t(label)}</option>
                    ))}
                    {form.calculationMode === "combinaison" && (
                      <option value="combinaison">{t("Combinaison existante")}</option>
                    )}
                  </select>
                  {fieldError("parametres_calcul")}
                </label>

                {form.calculationMode === "fixe" ? (
                  <label>
                    
                    {t("Montant fixe par période (Ar)")}
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.montant}
                      onChange={(event) => updateField("montant", event.target.value)}
                    />
                    {fieldError("montant_fixe") || fieldError("montant")}
                  </label>
                ) : form.calculationMode === "tranche" ? (
                  <>
                    <label>
                      
                      {t("Mesure utilisée pour choisir la tranche")}
                      <select
                        required
                        value={form.base_calcul ?? ""}
                        onChange={(event) =>
                          updateField(
                            "base_calcul",
                            event.target.value as TaxeForm["base_calcul"],
                          )
                        }
                      >
                        {trancheMeasureOptions.map(([value, label]) => (
                          <option key={value} value={value}>{t(label)}</option>
                        ))}
                      </select>
                      {fieldError("base_calcul")}
                    </label>
                    <div className="taxe-form-full">
                      <p className="taxe-form-note">
                        
                        {t("La borne minimale est incluse et la borne maximale exclue. Laissez la borne maximale vide pour la dernière tranche.")}
                      </p>
                      {form.tranches.map((tranche, index) => (
                        <div className="taxe-form-grid" key={index}>
                          <label>
                            {t("Minimum inclusif")}
                            <input
                              required
                              type="number"
                              min="0"
                              step="0.01"
                              value={tranche.minimum}
                              onChange={(event) =>
                                updateTranche(index, "minimum", event.target.value)
                              }
                            />
                            {fieldError(`tranches.${index}.minimum`)}
                          </label>
                          <label>
                            {t("Maximum exclusif")}
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              placeholder={t("Sans limite")}
                              value={tranche.maximum}
                              onChange={(event) =>
                                updateTranche(index, "maximum", event.target.value)
                              }
                            />
                            {fieldError(`tranches.${index}.maximum`)}
                          </label>
                          <label>
                            
                            {t("Montant de la tranche (Ar)")}
                            <input
                              required
                              type="number"
                              min="0"
                              step="0.01"
                              value={tranche.montant}
                              onChange={(event) =>
                                updateTranche(index, "montant", event.target.value)
                              }
                            />
                            {fieldError(`tranches.${index}.montant`)}
                          </label>
                          {form.tranches.length > 1 && (
                            <button
                              className="btn-secondary"
                              type="button"
                              onClick={() =>
                                updateField(
                                  "tranches",
                                  form.tranches.filter((_, trancheIndex) => trancheIndex !== index),
                                )
                              }
                            >
                              
                              {t("Retirer cette tranche")}
                            </button>
                          )}
                        </div>
                      ))}
                      {fieldError("tranches")}
                      <button
                        className="btn-secondary"
                        type="button"
                        onClick={() =>
                          updateField("tranches", [
                            ...form.tranches,
                            { minimum: "", maximum: "", montant: "" },
                          ])
                        }
                      >
                        
                        {t("Ajouter une tranche")}
                      </button>
                    </div>
                  </>
                ) : (
                  <label>
                    {form.calculationMode === "pourcentage"
                      ? "Taux (%)"
                      : form.calculationMode === "combinaison"
                        ? "Tarif unitaire (Ar)"
                        : "Tarif unitaire (Ar)"}
                    <input
                      required
                      type="number"
                      min="0"
                      max={form.calculationMode === "pourcentage" ? "100" : undefined}
                      step="0.01"
                      value={form.tarif_unitaire}
                      onChange={(event) => updateField("tarif_unitaire", event.target.value)}
                    />
                    {fieldError("tarif_unitaire")}
                    {form.calculationMode === "pourcentage" && (
                      <span className="taxe-form-note">
                        
                        {t("Le montant sera calculé à partir de la base imposable renseignée lors de l’affectation.")}
                      </span>
                    )}
                    {form.calculationMode === "combinaison" && (
                      <span className="taxe-form-note">
                        
                        {t("Cette combinaison historique est conservée; choisissez une nouvelle règle pour la remplacer.")}
                      </span>
                    )}
                  </label>
                )}

                <label>
                  
                  {t("Périodicité")}
                  <select
                    required
                    value={form.periodicite_id}
                    onChange={(event) => {
                      updateField("periodicite_id", event.target.value);
                      updateField("n", "");
                    }}
                  >
                    <option value="">{t("Sélectionner une périodicité")}</option>
                    {periodicites.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.libelle} — {frequencyLabels[item.frequence] ? t(frequencyLabels[item.frequence]) : item.frequence}
                      </option>
                    ))}
                  </select>
                  {periodicites.length === 0 && !loadingPeriodicites && (
                    <span role="alert">{t("Aucune périodicité active n’est disponible.")}</span>
                  )}
                  {fieldError("periodicite_id")}
                </label>

                {isCustomFrequency && (
                  <label>
                    
                    {t("Intervalle personnalisé (jours)")}
                    <input
                      required
                      type="number"
                      min="1"
                      max="3650"
                      step="1"
                      value={form.n}
                      onChange={(event) => updateField("n", event.target.value)}
                    />
                    {fieldError("n")}
                  </label>
                )}

                <label>
                  
                  {t("Délai de tolérance après la période (jours)")}
                  <input
                    required
                    type="number"
                    min="0"
                    max="3650"
                    step="1"
                    value={form.delai}
                    onChange={(event) => updateField("delai", event.target.value)}
                  />
                  {fieldError("delai")}
                </label>

                <label className="taxe-form-status taxe-form-full">
                  <span>{t("Paiement")}</span>
                  <span>
                    <input
                      type="checkbox"
                      checked={form.partiel}
                      onChange={(event) => updateField("partiel", event.target.checked)}
                    />
                    
                    {t("Autoriser le paiement en plusieurs fois")}
                  </span>
                  {fieldError("partiel")}
                </label>

                <p className="taxe-form-note taxe-form-full">
                  
                  {t("Une dette est créée séparément lors de la génération des obligations.")}
                </p>
              </div>
            </section>

            <section className="taxe-form-section">
              <h3>{t("État")}</h3>
              <div className="taxe-form-grid">
                <label className="taxe-form-status taxe-form-full">
                  <span>{t("État")}</span>
                  <span>
                    <input
                      type="checkbox"
                      checked={form.is_active}
                      onChange={(event) => updateField("is_active", event.target.checked)}
                    />
                    
                    {t("Taxe active")}
                  </span>
                  {fieldError("is_active")}
                </label>
              </div>
            </section>

            <div className="modal-actions">
              <button
                className="btn-secondary"
                type="button"
                onClick={closeModal}
                disabled={saving || missingTaxeId}
              >
                
                {t("Annuler")}
              </button>
              <button
                className="btn-primary"
                type="submit"
                disabled={saving || periodicites.length === 0}
              >
                {saving
                  ? t("Enregistrement...")
                  : editing
                    ? t("Enregistrer les modifications")
                    : t("Créer la taxe")}
              </button>
            </div>
          </form>
        )}
      </section>
    </Modal>
  );
}

export default function TaxeCreate() {
  return <TaxeFormPage />;
}
