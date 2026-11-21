import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import api from "@/services/api";
import { useLanguage } from "@/i18n/LanguageProvider";

interface AddAffectationFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

interface Taxe {
  id: number;
  libelle: string;
  periodicite?: { id: number; libelle: string } | null;
  type_montant: "fixe" | "regle";
  parametres_calcul?: (
    | "surface"
    | "nombre_unites"
    | "jour_stand"
    | "nombre_jours"
    | "nombre_nuitees"
    | "quantite"
    | "pourcentage"
    | "tranche"
  )[] | null;
  base_calcul?:
    | "surface"
    | "nombre_unites"
    | "jour_stand"
    | "nombre_jours"
    | "nombre_nuitees"
    | "quantite"
    | "pourcentage"
    | "tranche"
    | "base_imposable"
    | null;
  tarif_unitaire: number | string | null;
}

interface Contribuable {
  id: number;
  nom: string;
  prenom: string | null;
  contribuable?: {
    reference?: string | null;
    surface?: number | string | null;
    nombre_unites?: number | null;
  } | null;
}

const calculationLabels: Record<string, string> = {
  surface: "Surface (m²)",
  nombre_unites: "Nombre d’unités",
  quantite: "Quantité",
  jour_stand: "Nombre de jours",
  nombre_jours: "Nombre de jours",
  nombre_nuitees: "Nombre de nuitées",
  pourcentage: "Base imposable (Ar)",
  base_imposable: "Base imposable (Ar)",
};

const fieldForParameter: Record<string, string> = {
  jour_stand: "nombre_jours",
  pourcentage: "base_imposable",
};

const profileParameterValue = (
  parameter: string,
  contribuable: Contribuable | undefined,
): number | string | null | undefined => {
  if (parameter === "surface") return contribuable?.contribuable?.surface;
  if (parameter === "nombre_unites") return contribuable?.contribuable?.nombre_unites;

  return null;
};

const today = () => {
  const date = new Date();
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);

  return localDate.toISOString().slice(0, 10);
};

function AddAffectationForm({ onSuccess, onCancel }: AddAffectationFormProps) {
  const { t } = useLanguage();
  const [taxeId, setTaxeId] = useState("");
  const [calculationValues, setCalculationValues] = useState<Record<string, string>>({});
  const [contribuableId, setContribuableId] = useState("");
  const [dateDebut, setDateDebut] = useState(today);
  const [dateFin, setDateFin] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [taxes, setTaxes] = useState<Taxe[]>([]);
  const [contribuables, setContribuables] = useState<Contribuable[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const selectedTaxe = taxes.find((taxe) => String(taxe.id) === taxeId);
  const selectedContribuable = contribuables.find(
    (contribuable) => String(contribuable.id) === contribuableId,
  );
  const calculationParameters = selectedTaxe?.type_montant === "regle"
    ? selectedTaxe.parametres_calcul ??
      (selectedTaxe.base_calcul ? [selectedTaxe.base_calcul] : [])
    : [];
  const isPercentageTax = calculationParameters.includes("pourcentage");
  const isBracketTax = calculationParameters.includes("tranche");
  const requiredParameters = isPercentageTax
    ? ["base_imposable"]
    : isBracketTax
      ? selectedTaxe?.base_calcul
        ? [selectedTaxe.base_calcul]
        : []
      : calculationParameters;
  const calculationFields = Array.from(new Set(
    requiredParameters.map((parameter) => fieldForParameter[parameter] ?? parameter),
  )).map((field) => {
    const parameter = requiredParameters.find(
      (item) => (fieldForParameter[item] ?? item) === field,
    ) ?? field;
    const profileValue = profileParameterValue(parameter, selectedContribuable);
    const usesProfile = parameter === "surface" || parameter === "nombre_unites";
    const show = !usesProfile || !contribuableId || profileValue == null;

    return {
      field,
      parameter,
      label: usesProfile && !contribuableId
        ? `${t("Valeur de secours")} — ${calculationLabels[parameter] ? t(calculationLabels[parameter]) : parameter}`
        : calculationLabels[parameter]
          ? t(calculationLabels[parameter])
          : calculationLabels[field]
            ? t(calculationLabels[field])
            : parameter,
      required: !usesProfile || (!!contribuableId && profileValue == null),
      profileValue,
      usesProfile,
      show,
    };
  });

  useEffect(() => {
    let active = true;

    const fetchOptions = async () => {
      try {
        const [taxesResponse, contribuablesResponse] = await Promise.all([
          api.get<Taxe[]>("/api/taxes", { params: { active_only: true } }),
          api.get<{ contribuables: Contribuable[] }>("/api/contribuables"),
        ]);

        if (!active) return;
        setTaxes(taxesResponse.data);
        setContribuables(contribuablesResponse.data.contribuables ?? []);
      } catch (caughtError: unknown) {
        if (!active) return;
        setError(
          axios.isAxiosError(caughtError)
            ? caughtError.response?.data?.message ??
                t("Impossible de charger les taxes et contribuables.")
            : t("Impossible de charger les taxes et contribuables."),
        );
      } finally {
        if (active) setLoadingOptions(false);
      }
    };

    void fetchOptions();

    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setError("");
    setSaving(true);

    try {
      await api.post("/api/affectations", {
        taxe_id: Number(taxeId),
        contribuable_id: contribuableId ? Number(contribuableId) : null,
        ...Object.fromEntries(
          calculationFields
            .filter(({ show, field }) => show && calculationValues[field] !== undefined && calculationValues[field] !== "")
            .map(({ field }) => [field, Number(calculationValues[field])]),
        ),
        date_debut: dateDebut,
        date_fin: dateFin || null,
        is_active: isActive,
      });

      setMessage(t("Affectation créée avec succès."));
      if (onSuccess) window.setTimeout(onSuccess, 500);
    } catch (caughtError: unknown) {
      if (axios.isAxiosError(caughtError)) {
        const validationErrors = caughtError.response?.data?.errors;
        const firstField = validationErrors
          ? Object.keys(validationErrors)[0]
          : null;

        setError(
          (firstField && validationErrors[firstField]?.[0]) ||
            caughtError.response?.data?.message ||
            t("Une erreur est survenue lors de la création de l’affectation."),
        );
      } else {
        setError(t("Une erreur est survenue lors de la création de l’affectation."));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="user-form affectation-form" onSubmit={handleSubmit}>
      {message && <p role="status">{message}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}

      <label>
        
        {t("Taxe ou redevance")}
        <select
          value={taxeId}
          onChange={(event) => {
            setTaxeId(event.target.value);
            setCalculationValues({});
          }}
          required
          disabled={loadingOptions}
        >
          <option value="">{t("Sélectionner une taxe")}</option>
          {taxes.map((taxe) => (
            <option key={taxe.id} value={taxe.id}>
              {taxe.libelle}
            </option>
          ))}
        </select>
        {taxes.length === 0 && !loadingOptions && (
          <span role="status">{t("Aucune taxe active à affecter.")}</span>
        )}
      </label>

      <label>
        
        {t("Contribuable concerné (facultatif)")}
        <select
          value={contribuableId}
          onChange={(event) => {
            setContribuableId(event.target.value);
            setCalculationValues({});
          }}
          disabled={loadingOptions}
        >
          <option value="">{t("Aucun contribuable spécifique")}</option>
          {contribuables.map((contribuable) => (
            <option key={contribuable.id} value={contribuable.id}>
              {contribuable.nom} {contribuable.prenom ?? ""} — {contribuable.contribuable?.reference ?? `#${contribuable.id}`}
            </option>
          ))}
        </select>
      </label>

      {requiredParameters.some((parameter) =>
        parameter === "surface" || parameter === "nombre_unites",
      ) && !contribuableId && (
        <p className="affectation-form-note">
          
          {t("Les surfaces et unités de chaque profil sont prioritaires. Les valeurs de secours saisies ici ne seront utilisées que si le profil ne contient pas la donnée.")}
        </p>
      )}

      {calculationFields.some(({ show }) => show) && (
        <div className="affectation-form-grid affectation-form-field-full">
          {calculationFields.filter(({ show }) => show).map((field) => (
            <label className="affectation-form-field" key={field.field}>
              <span>{field.label}</span>
              <input
                type="number"
                min={field.field === "base_imposable" ? "0.01" : "0"}
                max={field.field === "nombre_jours" || field.field === "nombre_nuitees" ? "3650" : undefined}
                step={
                  field.field === "nombre_unites" ||
                  field.field === "nombre_jours" ||
                  field.field === "nombre_nuitees"
                    ? "1"
                    : "0.01"
                }
                value={calculationValues[field.field] ?? ""}
                onChange={(event) =>
                  setCalculationValues((current) => ({
                    ...current,
                    [field.field]: event.target.value,
                  }))
                }
                required={field.required}
              />
            </label>
          ))}
          {isPercentageTax && (
            <p className="affectation-form-note affectation-form-field-full">
              
              {t("Montant calculé : base imposable ×")} {Number(selectedTaxe?.tarif_unitaire ?? 0)}  {t("% ÷ 100.")}
            </p>
          )}
        </div>
      )}

      {calculationFields.some(({ show, usesProfile }) => !show && usesProfile) && (
        <p className="affectation-form-note">
          
          {t("Surface et unités calculées à partir des données déjà présentes dans le profil du contribuable.")}
        </p>
      )}
      {!contribuableId && calculationFields.some(({ show, usesProfile }) => show && !usesProfile) && (
        <p className="affectation-form-note">
          
          {t("Les paramètres renseignés s’appliqueront à tous les contribuables couverts par cette affectation.")}
        </p>
      )}

      <h3>{t("Période d’affectation")}</h3>

      <p className="affectation-form-note">
        
        {t("La périodicité et le délai sont définis par la taxe sélectionnée.")}
        {selectedTaxe?.periodicite
          ? ` Périodicité : ${selectedTaxe.periodicite.libelle}.`
          : ""}
      </p>

      <label>
        
        {t("Début de l’affectation")}
        <input
          type="date"
          value={dateDebut}
          onChange={(event) => setDateDebut(event.target.value)}
          required
        />
      </label>

      <label>
        
        {t("Date de fin (facultative)")}
        <input
          type="date"
          min={dateDebut || undefined}
          value={dateFin}
          onChange={(event) => setDateFin(event.target.value)}
        />
      </label>

      <label>
        
        {t("État de l’affectation")}
        <select
          value={isActive ? "active" : "inactive"}
          onChange={(event) => setIsActive(event.target.value === "active")}
        >
          <option value="active">{t("Actif")}</option>
          <option value="inactive">{t("Inactif")}</option>
        </select>
      </label>

      <div className="modal-actions">
        <button
          type="submit"
          className="btn-primary"
          disabled={
            saving ||
            loadingOptions ||
            taxes.length === 0
          }
        >
          {saving ? t("Enregistrement...") : t("Créer l’affectation")}
        </button>
        {onCancel && (
          <button
            type="button"
            className="btn-secondary"
            onClick={onCancel}
            disabled={saving}
          >
            
            {t("Annuler")}
          </button>
        )}
      </div>
    </form>
  );
}

export default AddAffectationForm;
