import { useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import { Link, useParams, useSearchParams } from "react-router-dom";
import api from "@/services/api";
import { useLanguage } from "@/i18n/LanguageProvider";

type AuthAction = "forgot" | "reset" | "verify" | "change";

interface AuthActionPageProps {
  action: AuthAction;
}

const labels: Record<AuthAction, string> = {
  forgot: "Réinitialiser le mot de passe",
  reset: "Choisir un nouveau mot de passe",
  verify: "Vérifier mon compte",
  change: "Changer le mot de passe",
};

export default function AuthActionPage({ action }: AuthActionPageProps) {
  const { t } = useLanguage();
  const { token = "" } = useParams<{ token: string }>();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [message, setMessage] = useState(
    action === "verify" && searchParams.get("verified") === "1"
      ? "Votre adresse e-mail a été vérifiée."
      : "",
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const verificationUrl = searchParams.get("verify_url");
  const verificationTarget = useMemo(() => {
    if (action !== "verify" || !verificationUrl) {
      return { url: null, invalid: false };
    }

    try {
      const url = new URL(verificationUrl);
      const apiOrigin = new URL(
        api.defaults.baseURL ?? window.location.origin,
      ).origin;

      if (
        url.origin !== apiOrigin ||
        !url.pathname.startsWith("/api/email/verify/")
      ) {
        return { url: null, invalid: true };
      }

      return { url: url.toString(), invalid: false };
    } catch {
      return { url: null, invalid: true };
    }
  }, [action, verificationUrl]);

  useEffect(() => {
    if (verificationTarget.url) {
      window.location.assign(verificationTarget.url);
    }
  }, [verificationTarget.url]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setError("");
    setBusy(true);

    try {
      if (action === "forgot") {
        await api.post("/api/forgot-password", { email });
        setMessage(t("Si le compte existe, la demande a été transmise à l’administrateur pour validation."));
      } else if (action === "reset") {
        await api.post("/api/reset-password", {
          token,
          email,
          password,
          password_confirmation: passwordConfirmation,
        });
        setMessage(t("Mot de passe modifié. Vous pouvez vous connecter."));
      } else if (action === "verify") {
        await api.post("/api/email/verification-notification");
        setMessage(t("Un nouveau lien de vérification a été envoyé."));
      } else {
        await api.put("/api/change-password", {
          current_password: currentPassword,
          password,
          password_confirmation: passwordConfirmation,
        });
        setMessage(t("Votre mot de passe a été modifié."));
        setPassword("");
        setPasswordConfirmation("");
        setCurrentPassword("");
      }
    } catch (caughtError) {
      setError(
        axios.isAxiosError(caughtError)
          ? Object.values(caughtError.response?.data?.errors ?? {})
              .flat()
              .filter((value): value is string => typeof value === "string")
              .join(" ") ||
              caughtError.response?.data?.message ||
              t("La demande n'a pas pu être traitée.")
          : t("La demande n'a pas pu être traitée."),
      );
    } finally {
      setBusy(false);
    }
  };

  const content = (
    <>
      <h1
        id={
          action === "reset" || action === "forgot"
            ? "password-reset-title"
            : undefined
        }
      >
        {labels[action]}
      </h1>
      {message && <p role="status">{message}</p>}
      {(error || verificationTarget.invalid) && (
        <p className="form-error" role="alert">
          {error || t("Le lien de vérification est invalide.")}
        </p>
      )}
      <form className="user-form" onSubmit={submit}>
        {(action === "forgot" || action === "reset") && (
          <label>
            
            {t("Adresse e-mail")}
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
        )}
        {action === "change" && (
          <label>
            
            {t("Mot de passe actuel")}
            <input
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
            />
          </label>
        )}
        {action !== "verify" && action !== "forgot" && (
          <>
            <label>
              
              {t("Nouveau mot de passe")}
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
            <label>
              
              {t("Confirmer le mot de passe")}
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={passwordConfirmation}
                onChange={(event) =>
                  setPasswordConfirmation(event.target.value)
                }
                required
              />
            </label>
          </>
        )}
        <button className="btn-primary" type="submit" disabled={busy}>
          {busy ? t("Veuillez patienter...") : "Continuer"}
        </button>
      </form>
      <p><Link to="/login">{t("Retour à la connexion")}</Link></p>
    </>
  );

  if (action === "reset" || action === "forgot") {
    return (
      <div className="auth-password-reset-backdrop">
        <section
          className="auth-password-reset-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="password-reset-title"
        >
          {content}
        </section>
      </div>
    );
  }

  return <section>{content}</section>;
}
