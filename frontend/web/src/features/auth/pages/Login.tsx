import { useState, type FormEvent } from "react";
import axios from "axios";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import api from "@/services/api";
import { notify } from "@/services/alerts";
import "./Login.css";
import { useLanguage } from "@/i18n/LanguageProvider";

interface User {
  id: number;
  nom: string;
  prenom?: string | null;
  email: string;
  role: string;
  is_active: boolean;
}

interface UserResponse {
  user: User | null;
  permissions?: string[];
}

function getLoginErrorMessage(error: unknown, t: (message: string) => string): string {
  if (!axios.isAxiosError(error)) {
    return error instanceof Error
      ? error.message
      : t("Une erreur est survenue lors de la connexion.");
  }

  const status = error.response?.status;
  const responseData: unknown = error.response?.data;
  const payload =
    responseData && typeof responseData === "object"
      ? (responseData as Record<string, unknown>)
      : null;

  if (status === 419) {
    return t("La session de sécurité a expiré. Réessayez.");
  }
  if (status === 401) {
    return t("Adresse e-mail ou mot de passe incorrect.");
  }
  if (status === 403) {
    return typeof payload?.message === "string"
      ? payload.message
      : t("Votre compte n'est pas autorisé à accéder à l'application.");
  }

  const validationErrors = payload?.errors;
  if (validationErrors && typeof validationErrors === "object") {
    const firstError = Object.values(validationErrors)[0];
    if (Array.isArray(firstError) && typeof firstError[0] === "string") {
      return firstError[0];
    }
    if (typeof firstError === "string") return firstError;
  }

  return typeof payload?.message === "string"
    ? payload.message
    : t("Une erreur est survenue lors de la connexion.");
}

export default function Login() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    try {
      await api.get("/sanctum/csrf-cookie", { withCredentials: true });
      await api.post(
        "/api/login",
        { email: email.trim(), password },
        { withCredentials: true },
      );
      const { data } = await api.get<UserResponse>("/api/user", {
        withCredentials: true,
      });

      if (!data.user) {
        throw new Error(t("Le serveur n'a pas retourné l'utilisateur connecté."));
      }

      localStorage.setItem("user", JSON.stringify(data.user));
      localStorage.setItem(
        "permissions",
        JSON.stringify(Array.isArray(data.permissions) ? data.permissions : []),
      );
      localStorage.setItem("role", data.user.role);

      void notify.success(t("Connexion réussie"), t("Bienvenue dans votre espace."));
      navigate("/dashboard", { replace: true });
    } catch (error: unknown) {
      localStorage.removeItem("user");
      localStorage.removeItem("permissions");
      localStorage.removeItem("role");
      notify.error(t("Connexion impossible"), getLoginErrorMessage(error, t));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-layout">
        <section className="login-form-panel">
          <div className="login-form-wrap">
            <div className="login-form-heading">
              <img src="..\public\logo.svg" alt="logo" />
            </div>

            <form className="login-form" onSubmit={handleLogin}>
              <label htmlFor="login-email">{t("Adresse e-mail")}</label>
              <div className="login-input-wrap">
                <Mail size={17} aria-hidden="true" />
                <input
                  id="login-email"
                  type="email"
                  placeholder={t("nom@commune.mg")}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  required
                  autoFocus
                />
              </div>

              <div className="login-password-label">
                <label htmlFor="login-password">{t("Mot de passe")}</label>
                <Link to="/forgot-password">{t("Mot de passe oublié ?")}</Link>
              </div>
              <div className="login-input-wrap">
                <LockKeyhole size={17} aria-hidden="true" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder={t("Saisissez votre mot de passe")}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="login-password-toggle"
                  aria-label={showPassword ? t("Masquer le mot de passe") : t("Afficher le mot de passe")}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>

              <button
                className="login-submit"
                type="submit"
                disabled={submitting}
                aria-busy={submitting}
              >
                <span>{t("Se connecter")}</span>
              </button>
            </form>

            <div className="login-security-note">
              <ShieldCheck size={16} aria-hidden="true" />
              <span>{t("Vos informations sont protégées et confidentielles.")}</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
