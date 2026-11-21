import { useEffect, useState } from "react";
import axios from "axios";
import { BadgeCheck, Pencil, QrCode } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Modal from "@/components/ui/Modal";
import api from "@/services/api";
import { useLanguage } from "@/i18n/LanguageProvider";
import "./ProfileModals.css";

interface ProfileData {
  id: number;
  nom: string;
  prenom?: string | null;
  email: string;
  role: string;
  is_active: boolean;
  reference?: string | null;
  contribuable?: {
    reference?: string | null;
  } | null;
}

export default function Profile() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    api.get("/api/profile")
      .then(({ data }) => {
        if (active) setProfile(data.user);
      })
      .catch((caughtError: unknown) => {
        if (active) {
          setError(
            axios.isAxiosError(caughtError)
              ? caughtError.response?.data?.message ?? t("Impossible de charger le profil.")
              : t("Impossible de charger le profil."),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const roleLabels: Record<string, string> = {
    administrateur: t("Administrateur"),
    "responsable_financière": t("Responsable financière"),
    responsable_commune: t("Responsable commune"),
    agent_collecteur: t("Agent collecteur"),
    contribuables: t("Contribuable"),
  };
  const displayName = profile
    ? [profile.prenom, profile.nom].filter(Boolean).join(" ")
    : "";
  const initials = profile
    ? `${profile.prenom?.trim().charAt(0) ?? ""}${profile.nom.trim().charAt(0)}`.toUpperCase()
    : "";
  const reference = profile?.reference ?? profile?.contribuable?.reference;

  return (
    <Modal
      open
      title="Mon profil"
      className="profile-modal-panel"
      onClose={() => navigate("/dashboard")}
    >
      <div className="profile-modal-content">
        {loading ? (
          <div className="profile-loading" role="status">
            <span className="profile-spinner" aria-hidden="true" />
            {t("Chargement du profil...")}
          </div>
        ) : error ? (
          <p className="form-error" role="alert">{error}</p>
        ) : profile ? (
          <>
            <section className="profile-hero" aria-label={t("Informations du compte")}>
              <div className="profile-avatar" aria-hidden="true">{initials}</div>
              <div className="profile-identity">
                <h3>
                  {displayName}
                  {profile.is_active && (
                    <BadgeCheck
                      className="profile-verified"
                      size={20}
                      aria-label={t("Compte actif")}
                    />
                  )}
                </h3>
                <p>{profile.email}</p>
              </div>
            </section>

            <section className="profile-details-card">
              <h3>{t("Informations personnelles")}</h3>
              <dl className="profile-details-list">
                <div className="profile-detail-row">
                  <dt>{t("Nom complet")}</dt>
                  <dd>{displayName}</dd>
                </div>
                <div className="profile-detail-row">
                  <dt>{t("Adresse e-mail")}</dt>
                  <dd>{profile.email}</dd>
                </div>
                <div className="profile-detail-row">
                  <dt>{t("Rôle")}</dt>
                  <dd>{roleLabels[profile.role] ?? profile.role}</dd>
                </div>
                <div className="profile-detail-row">
                  <dt>{t("Statut")}</dt>
                  <dd>
                    <span className={`profile-status ${profile.is_active ? "" : "is-inactive"}`}>
                      <span aria-hidden="true" />
                      {profile.is_active ? t("Actif") : t("Inactif")}
                    </span>
                  </dd>
                </div>
              {reference && (
                <div className="profile-detail-row">
                  <dt>{t("Référence")}</dt>
                  <dd>{reference}</dd>
                </div>
              )}
              </dl>
            </section>

            <div className="profile-modal-actions">
              {profile.role === "contribuables" && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => navigate(`/contribuable/${profile.id}/QR`)}
                >
                  <QrCode size={16} aria-hidden="true" />
                  {t("Ma carte QR")}
                </button>
              )}
              <button
                type="button"
                className="btn-primary"
                onClick={() => navigate("/profile/edit")}
              >
                <Pencil size={15} aria-hidden="true" />
                {t("Modifier")}
              </button>
            </div>
          </>
        ) : (
          <p className="form-error" role="alert">{t("Aucun profil disponible.")}</p>
        )}
      </div>
    </Modal>
  );
}
