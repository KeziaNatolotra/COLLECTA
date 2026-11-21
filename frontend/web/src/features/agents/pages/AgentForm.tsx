import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import Modal from "@/components/ui/Modal";
import api from "@/services/api";
import "@/features/users/pages/UserModals.css";
import "./Agent.css";
import { useLanguage } from "@/i18n/LanguageProvider";

type AgentRecord = {
  id: number;
  nom: string;
  prenom?: string | null;
  email: string;
};

interface AgentFormProps {
  mode: "create" | "edit";
}

function messageFor(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const firstValidationError = Object.values(error.response?.data?.errors ?? {}).flat()[0];
    if (typeof firstValidationError === "string") return firstValidationError;
    return error.response?.data?.message ?? fallback;
  }
  return fallback;
}

export default function AgentForm({ mode }: AgentFormProps) {
  const { t } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { permissions = [] } = useOutletContext<{ permissions?: string[] }>();
  const requiredPermission = mode === "create" ? "agents.create" : "agents.edit";
  const [nom, setNom] = useState("");
  const [prenom, setPrenom] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const closeModal = () => navigate(mode === "edit" && id ? `/agents/${id}` : "/agents");

  useEffect(() => {
    if (mode !== "edit" || !id) return;
    let active = true;

    api.get<{ agent: AgentRecord }>(`/api/agents/${encodeURIComponent(id)}`)
      .then(({ data }) => {
        if (!active) return;
        setNom(data.agent.nom);
        setPrenom(data.agent.prenom ?? "");
        setEmail(data.agent.email);
      })
      .catch((caughtError: unknown) => {
        if (active) setError(messageFor(caughtError, t("Impossible de charger l’agent.")));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, mode]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");

    const payload: Record<string, string> = {
      nom: nom.trim(),
      prenom: prenom.trim(),
      email: email.trim(),
    };
    if (password) {
      payload.password = password;
      payload.password_confirmation = passwordConfirmation;
    }

    try {
      if (mode === "create") {
        payload.password = password;
        payload.password_confirmation = passwordConfirmation;
        const { data } = await api.post<{ agent: AgentRecord }>("/api/agents", payload);
        navigate(`/agents/${data.agent.id}`, { replace: true });
      } else if (id) {
        await api.put(`/api/agents/${encodeURIComponent(id)}`, payload);
        navigate(`/agents/${id}`, { replace: true });
      }
    } catch (caughtError) {
      setError(messageFor(caughtError, t("Impossible d’enregistrer l’agent.")));
    } finally {
      setSaving(false);
    }
  };

  const title = mode === "create" ? "Créer un agent collecteur" : "Modifier l’agent";
  const hasPermission = permissions.includes(requiredPermission);

  return (
    <Modal
      open
      title={title}
      className="user-modal-panel agent-modal-panel agent-form-modal"
      onClose={closeModal}
    >
      <div className="user-modal-content agent-modal-content">
        <p className="user-modal-description">
          
          {t("Le profil agent est lié à un compte utilisateur pour accéder à l’application.")}
        </p>

        {mode === "edit" && !id ? (
          <div className="user-modal-alert is-error" role="alert">
            
            {t("Identifiant de l’agent manquant.")}
          </div>
        ) : !hasPermission ? (
          <div className="user-modal-alert is-error" role="alert">
            
            {t("Vous n’avez pas la permission de")} {mode === "create" ? t("créer") : t("modifier")}  {t("un agent.")}
          </div>
        ) : loading ? (
          <p className="user-modal-status" role="status">
            
            {t("Chargement de l’agent…")}
          </p>
        ) : (
          <>
            {error && (
              <div className="user-modal-alert is-error" role="alert">
                {error}
              </div>
            )}

            <form className="user-modal-form agent-modal-form" onSubmit={(event) => void submit(event)}>
              <div className="user-modal-grid">
                <label className="user-modal-field" htmlFor="agent-nom">
                  <span>{t("Nom")} <b>*</b></span>
                  <input
                    id="agent-nom"
                    autoComplete="family-name"
                    maxLength={255}
                    onChange={(event) => setNom(event.target.value)}
                    required
                    value={nom}
                  />
                </label>

                <label className="user-modal-field" htmlFor="agent-prenom">
                  <span>{t("Prénom")}</span>
                  <input
                    id="agent-prenom"
                    autoComplete="given-name"
                    maxLength={255}
                    onChange={(event) => setPrenom(event.target.value)}
                    value={prenom}
                  />
                </label>

                <label className="user-modal-field user-modal-field-full" htmlFor="agent-email">
                  <span>{t("Adresse e-mail")} <b>*</b></span>
                  <input
                    id="agent-email"
                    autoComplete="email"
                    maxLength={255}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    type="email"
                    value={email}
                  />
                </label>

                <label className="user-modal-field" htmlFor="agent-password">
                  <span>
                    {mode === "create" ? "Mot de passe provisoire" : t("Nouveau mot de passe (facultatif)")}
                    {mode === "create" && <b> *</b>}
                  </span>
                  <input
                    id="agent-password"
                    autoComplete="new-password"
                    minLength={8}
                    onChange={(event) => setPassword(event.target.value)}
                    required={mode === "create"}
                    type="password"
                    value={password}
                  />
                  <small className="agent-form-help">
                    {mode === "create"
                      ? t("Au moins 8 caractères.")
                      : t("Laissez vide pour conserver le mot de passe actuel.")}
                  </small>
                </label>

                {(mode === "create" || password.length > 0) && (
                  <label className="user-modal-field" htmlFor="agent-password-confirmation">
                    <span>{t("Confirmation du mot de passe")} <b>*</b></span>
                    <input
                      id="agent-password-confirmation"
                      autoComplete="new-password"
                      minLength={8}
                      onChange={(event) => setPasswordConfirmation(event.target.value)}
                      required={mode === "create" || password.length > 0}
                      type="password"
                      value={passwordConfirmation}
                    />
                  </label>
                )}
              </div>

              <div className="user-modal-actions">
                <button
                  className="user-modal-button is-secondary"
                  disabled={saving}
                  onClick={closeModal}
                  type="button"
                >
                  
                  {t("Annuler")}
                </button>
                <button className="user-modal-button is-primary" disabled={saving} type="submit">
                  {saving
                    ? t("Enregistrement…")
                    : mode === "create"
                      ? t("Créer l’agent")
                      : t("Enregistrer les modifications")}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </Modal>
  );
}
