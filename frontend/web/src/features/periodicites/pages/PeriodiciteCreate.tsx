import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import api from "@/services/api";
import Modal from "@/components/ui/Modal";
import Loading from "@/components/ui/Loading";
import "./Periodicite.css";
import { useLanguage } from "@/i18n/LanguageProvider";

const frequencies = [
  { value: "journaliere", label: "Journalière" },
  { value: "hebdomadaire", label: "Hebdomadaire" },
  { value: "mensuelle", label: "Mensuelle" },
  { value: "trimestrielle", label: "Trimestrielle" },
  { value: "semestrielle", label: "Semestrielle" },
  { value: "annuelle", label: "Annuelle" },
  { value: "ponctuelle", label: "Ponctuelle" },
  { value: "personnalisee", label: "Personnalisée" },
] as const;

type PeriodiciteForm = {
  code: string;
  libelle: string;
  frequence: (typeof frequencies)[number]["value"];
  jour_echeance: string;
  mois_echeance: string;
  delai_echeance_jours: string;
  date_debut: string;
  date_fin: string;
  intervalle_jours: string;
  description: string;
  is_active: boolean;
};

type Frequency = PeriodiciteForm["frequence"];

interface PeriodiciteRecord extends Omit<PeriodiciteForm, "jour_echeance" | "mois_echeance" | "delai_echeance_jours" | "intervalle_jours" | "date_debut" | "date_fin"> {
  id: number;
  jour_echeance: number | null;
  mois_echeance: number | null;
  delai_echeance_jours: number;
  date_debut: string | null;
  date_fin: string | null;
  regles_echeance: string | Record<string, unknown> | null;
}

const initialForm: PeriodiciteForm = {
  code: "",
  libelle: "",
  frequence: "mensuelle",
  jour_echeance: "",
  mois_echeance: "",
  delai_echeance_jours: "0",
  date_debut: "",
  date_fin: "",
  intervalle_jours: "",
  description: "",
  is_active: true,
};

function readIntervalle(regles: PeriodiciteRecord["regles_echeance"]): string {
  if (!regles) return "";
  try {
    const parsed = typeof regles === "string" ? JSON.parse(regles) : regles;
    if (
      parsed &&
      typeof parsed === "object" &&
      "intervalle_jours" in parsed &&
      typeof parsed.intervalle_jours === "number"
    ) {
      return String(parsed.intervalle_jours);
    }
  } catch {
    return "";
  }
  return "";
}

export function PeriodiciteFormPage({
  mode = "create",
}: {
  mode?: "create" | "edit";
}) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const editing = mode === "edit";
  const [form, setForm] = useState<PeriodiciteForm>(initialForm);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(editing);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const closeModal = () =>
    navigate(editing && id ? `/periodicites/${id}` : "/periodicites");

  useEffect(() => {
    if (!editing || !id) return;

    let active = true;
    api
      .get<PeriodiciteRecord>(`/api/periodicites/${encodeURIComponent(id)}`)
      .then(({ data }) => {
        if (!active) return;
        const frequency = frequencies.some((item) => item.value === data.frequence)
          ? data.frequence
          : "mensuelle";
        setForm({
          code: data.code ?? "",
          libelle: data.libelle ?? "",
          frequence: frequency as Frequency,
          jour_echeance:
            data.jour_echeance == null ? "" : String(data.jour_echeance),
          mois_echeance:
            data.mois_echeance == null ? "" : String(data.mois_echeance),
          delai_echeance_jours: String(data.delai_echeance_jours ?? 0),
          date_debut: data.date_debut?.substring(0, 10) ?? "",
          date_fin: data.date_fin?.substring(0, 10) ?? "",
          intervalle_jours: readIntervalle(data.regles_echeance),
          description: data.description ?? "",
          is_active: data.is_active,
        });
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        setError(
          axios.isAxiosError(caughtError)
            ? caughtError.response?.data?.message ??
                t("Impossible de charger la périodicité.")
            : t("Impossible de charger la périodicité."),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [editing, id]);

  const updateField = <K extends keyof PeriodiciteForm>(
    field: K,
    value: PeriodiciteForm[K],
  ) => {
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
    setSaving(true);
    setError("");
    setFieldErrors({});

    const payload = {
      code: form.code.trim(),
      libelle: form.libelle.trim(),
      frequence: form.frequence,
      jour_echeance: form.jour_echeance
        ? Number(form.jour_echeance)
        : null,
      mois_echeance: form.mois_echeance
        ? Number(form.mois_echeance)
        : null,
      delai_echeance_jours: Number(form.delai_echeance_jours),
      date_debut: form.date_debut || null,
      date_fin: form.date_fin || null,
      regles_echeance:
        form.frequence === "personnalisee" && form.intervalle_jours
          ? JSON.stringify({
              intervalle_jours: Number(form.intervalle_jours),
            })
          : null,
      description: form.description.trim() || null,
      is_active: form.is_active,
    };

    try {
      if (editing && id) {
        await api.put(`/api/periodicites/${encodeURIComponent(id)}`, payload);
        navigate(`/periodicites/${id}`);
      } else {
        await api.post("/api/periodicites", payload);
        navigate("/periodicites");
      }
    } catch (caughtError: unknown) {
      if (axios.isAxiosError(caughtError)) {
        setFieldErrors(caughtError.response?.data?.errors ?? {});
        setError(
          caughtError.response?.data?.message ??
            t("Impossible d'enregistrer la périodicité. Vérifiez les champs saisis."),
        );
      } else {
        setError(
          t("Une erreur est survenue lors de l'enregistrement de la périodicité."),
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
  const visibleError =
    editing && !id ? "Identifiant de la périodicité manquant." : error;
  const isLoading = editing && Boolean(id) && loading;

  return (
    <Modal
      open
      title={editing ? t("Modifier la périodicité") : t("Créer une périodicité")}
      className="user-modal-panel periodicite-modal-panel periodicite-form-modal"
      onClose={closeModal}
    >
      <section className="periodicite-modal-content">
        <p className="user-modal-description">
          
          {t("Configurez la fréquence et les paramètres d’échéance utilisés par les taxes.")}
        </p>
        {visibleError && (
        <p className="form-error" role="alert">
          {visibleError}
        </p>
      )}

      {isLoading ? (
        <Loading label={t("Chargement de la périodicité...")} />
      ) : (
      <form className="periodicite-form-grid" onSubmit={submit}>
        <label>
          
          {t("Code")}
          <input
            required
            maxLength={50}
            value={form.code}
            onChange={(event) => updateField("code", event.target.value)}
            placeholder={t("Ex. MENSUELLE")}
          />
          {fieldError("code")}
        </label>

        <label>
          
          {t("Libellé")}
          <input
            required
            maxLength={100}
            value={form.libelle}
            onChange={(event) => updateField("libelle", event.target.value)}
            placeholder={t("Ex. Paiement mensuel")}
          />
          {fieldError("libelle")}
        </label>

        <label>
          
          {t("Fréquence")}
          <select
            value={form.frequence}
            onChange={(event) =>
              updateField(
                "frequence",
                event.target.value as PeriodiciteForm["frequence"],
              )
            }
          >
            {frequencies.map((frequency) => (
              <option key={frequency.value} value={frequency.value}>
                {t(frequency.label)}
              </option>
            ))}
          </select>
          {fieldError("frequence")}
        </label>

        {form.frequence === "personnalisee" && (
          <label>
            
            {t("Intervalle entre les échéances (jours)")}
            <input
              required
              type="number"
              min="1"
              max="3650"
              step="1"
              value={form.intervalle_jours}
              onChange={(event) =>
                updateField("intervalle_jours", event.target.value)
              }
            />
            <span>
              
              {t("L’intervalle est appliqué à partir de la date de début de la taxe concernée.")}
            </span>
            {fieldError("intervalle_jours")}
            {fieldError("regles_echeance")}
          </label>
        )}

        {(form.frequence === "mensuelle" ||
          form.frequence === "trimestrielle" ||
          form.frequence === "semestrielle" ||
          form.frequence === "annuelle") && (
          <label>
            
            {t("Jour d’échéance (facultatif)")}
            <input
              type="number"
              min="1"
              max="31"
              step="1"
              value={form.jour_echeance}
              onChange={(event) =>
                updateField("jour_echeance", event.target.value)
              }
            />
            <span>{t("Valeur entre 1 et 31.")}</span>
            {fieldError("jour_echeance")}
          </label>
        )}

        {form.frequence === "annuelle" && (
          <label>
            
            {t("Mois d’échéance (facultatif)")}
            <input
              type="number"
              min="1"
              max="12"
              step="1"
              value={form.mois_echeance}
              onChange={(event) =>
                updateField("mois_echeance", event.target.value)
              }
            />
            <span>{t("Valeur entre 1 (janvier) et 12 (décembre).")}</span>
            {fieldError("mois_echeance")}
          </label>
        )}

        <label>
          
          {t("Délai supplémentaire après la période (jours)")}
          <input
            required
            type="number"
            min="0"
            max="3650"
            step="1"
            value={form.delai_echeance_jours}
            onChange={(event) =>
              updateField("delai_echeance_jours", event.target.value)
            }
          />
          {fieldError("delai_echeance_jours")}
        </label>

        <label>
          
          {t("Date de début (facultative)")}
          <input
            type="date"
            value={form.date_debut}
            onChange={(event) => updateField("date_debut", event.target.value)}
          />
          {fieldError("date_debut")}
        </label>

        <label>
          
          {t("Date de fin (facultative)")}
          <input
            type="date"
            min={form.date_debut || undefined}
            value={form.date_fin}
            onChange={(event) => updateField("date_fin", event.target.value)}
          />
          {fieldError("date_fin")}
        </label>

        <label>
          
          {t("Description (facultative)")}
          <textarea
            value={form.description}
            onChange={(event) =>
              updateField("description", event.target.value)
            }
          />
          {fieldError("description")}
        </label>

        <label>
          <span>{t("État")}</span>
          <span>
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(event) =>
                updateField("is_active", event.target.checked)
              }
            />{" "}
            
            {t("Périodicité active")}
          </span>
          {fieldError("is_active")}
        </label>

        <div className="periodicite-modal-actions">
          <button
            type="button"
            onClick={closeModal}
            disabled={saving}
          >
            
            {t("Annuler")}
          </button>
          <button className="is-primary" type="submit" disabled={saving}>
            {saving
              ? t("Enregistrement...")
              : editing
                ? t("Enregistrer les modifications")
                : t("Créer la périodicité")}
          </button>
        </div>
      </form>
      )}
      </section>
    </Modal>
  );
}

export default function PeriodiciteCreate() {
  return <PeriodiciteFormPage />;
}
