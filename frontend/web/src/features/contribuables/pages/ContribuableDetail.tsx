import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Modal from "@/components/ui/Modal";
import api from "@/services/api";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface ContribuableProfile {
  id: number;
  user_id: number;
  reference: string;
  raison_sociale?: string | null;
  cin?: string | null;
  nif?: string | null;
  stat?: string | null;
  telephone?: string | null;
  adresse?: string | null;
  fokontany_id?: number | null;
  contribuables_type_id?: number | null;
  zone_id?: number | null;
  marche_id?: number | null;
  activite?: string | null;
  emplacement?: string | null;
  date_inscription?: string | null;
  statut?: string | null;
  contribuable_type?: {
    id: number;
    nom: string;
    description?: string | null;
  } | null;
}

interface ContribuableUser {
  id: number;
  nom: string;
  prenom?: string | null;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
  contribuable?: ContribuableProfile | null;
}

const ContribuableDetail: React.FC = () => {
  const { t, language } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [user, setUser] = useState<ContribuableUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadContribuable = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(`/api/contribuables/${id}`);

      setUser(response.data.contribuable);
    } catch (err) {
      console.error(err);
      setError(t("Impossible de charger les informations du contribuable."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadContribuable();
  }, [loadContribuable]);

  const formatDate = (date?: string | null) => {
    if (!date) return "—";
    return new Date(date).toLocaleDateString(localeForLanguage(language));
  };

  const displayName = user
    ? user.contribuable?.raison_sociale ||
      `${user.nom} ${user.prenom || ""}`.trim()
    : "";
  const closeModal = () => navigate("/contribuable");

  return (
    <Modal
      open
      title={t("Détail du contribuable")}
      className="user-modal-panel contribuable-modal-panel contribuable-detail-modal"
      onClose={closeModal}
    >
      <style>{`
        .contribuable-detail-modal {
          --primary: #1e40af;
          --primary-dark: #1e3a8a;
          --bg: #f1f5f9;
          --card: #ffffff;
          --text: #0f172a;
          --text-muted: #64748b;
          --border: #e2e8f0;
          --danger: #b91c1c;
          --success: #15803d;
          --radius: 14px;
        }

        .contribuable-detail-modal .detail-page {
          min-height: 0;
          background: var(--bg);
          font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
          color: var(--text);
          font-size: 15px;
          line-height: 1.5;
        }

        /* Contenu */
        .detail-page .content {
          max-width: 1000px;
          margin: 0 auto;
          padding: 28px 24px 48px;
        }

        .detail-page .page-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          margin-bottom: 28px;
          flex-wrap: wrap;
          gap: 16px;
        }

        .detail-page .page-header h1 {
          font-size: 26px;
          font-weight: 700;
          letter-spacing: -0.4px;
          margin-bottom: 4px;
        }

        .detail-page .page-header p {
          font-size: 15px;
          color: var(--text-muted);
        }

        .detail-page .page-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }

        .detail-page .btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          height: 42px;
          padding: 0 18px;
          border-radius: 11px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          border: 2px solid transparent;
        }

        .detail-page .btn-outline {
          background: white;
          border-color: var(--border);
          color: var(--text);
        }

        .detail-page .btn-outline:hover {
          border-color: var(--primary);
          background: #eff6ff;
          color: var(--primary);
        }

        .detail-page .btn-primary {
          background: var(--primary);
          color: white;
        }

        .detail-page .btn-primary:hover {
          background: var(--primary-dark);
        }

        /* Cartes */
        .detail-page .detail-grid {
          display: grid;
          grid-template-columns: 1.4fr 1fr;
          gap: 20px;
          margin-bottom: 24px;
        }

        .detail-page .card {
          background: var(--card);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          box-shadow: 0 1px 3px rgba(0,0,0,0.03);
         
        }

        .detail-page .card-header {
          padding: 16px 22px;
          border-bottom: 1px solid var(--border);
          background: #f8fafc;
        }

        .detail-page .card-header h2 {
          font-size: 15px;
          font-weight: 600;
          color: var(--text);
        }

        .detail-page .card-body {
          padding: 22px;
        }

        .detail-page .info-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 18px;
        }

        .detail-page .info-item {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .detail-page .info-item.full {
          grid-column: 1 / -1;
        }

        .detail-page .info-label {
          font-size: 12px;
          font-weight: 600;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.3px;
        }

        .detail-page .info-value {
          font-size: 15px;
          font-weight: 500;
          color: var(--text);
        }

        .detail-page .status {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
          width: fit-content;
        }

        .detail-page .status.active {
          background: #dcfce7;
          color: var(--success);
        }

        .detail-page .status.inactive {
          background: #f1f5f9;
          color: var(--text-muted);
        }

        .detail-page .status::before {
          content: "";
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: currentColor;
        }

        /* Warning */
        .detail-page .warning-card {
          border-color: #fde68a;
          background: #fffbeb;
        }

        .detail-page .warning-card .card-header {
          background: #fef3c7;
          border-color: #fde68a;
        }

        .detail-page .warning-card p {
          margin: 12px 0 20px;
          color: #92400e;
          font-size: 14px;
        }

        .detail-page .loading, .detail-page .error-state {
          text-align: center;
          padding: 80px 20px;
          color: var(--text-muted);
        }

        .detail-page .error-state {
          color: var(--danger);
        }

        @media (max-width: 800px) {
          .detail-page .detail-grid {
            grid-template-columns: 1fr;
          }
          .detail-page .content {
            padding: 20px 16px 40px;
          }
          .detail-page .page-header {
            flex-direction: column;
          }
          .detail-page .page-actions {
            width: 100%;
          }
          .detail-page .btn {
            flex: 1;
          }
        }

        @media (max-width: 500px) {
          .detail-page .info-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="detail-page">
        <div className="content">
          {loading ? (
            <div className="loading">{t("Chargement des informations...")}</div>
          ) : error || !user ? (
            <div className="error-state">
              <p>{error || t("Contribuable introuvable.")}</p>
              <br />
              <button
                type="button"
                className="btn btn-outline"
                onClick={closeModal}
              >
                
                {t("← Retour à la liste")}
              </button>
            </div>
          ) : (
            <>
              {/* En-tête */}
              <div className="page-header">
                <div>
                  <h1>{displayName}</h1>
                  <p>{t("Détails du compte et informations du contribuable")}</p>
                </div>

                <div className="page-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => navigate(`/contribuable/${user.id}/edit`)}
                  >
                    {user.contribuable ? t("Modifier") : t("Ajouter informations")}
                  </button>
                </div>
              </div>

              {/* Grille */}
              <div className="detail-grid">
                {/* Infos contribuable */}
                <div className="card">
                  <div className="card-header">
                    <h2>{t("Informations du contribuable")}</h2>
                  </div>
                  <div className="card-body">
                    <div className="info-grid">
                      <div className="info-item">
                        <span className="info-label">{t("Référence")}</span>
                        <span className="info-value">
                          {user.contribuable?.reference || "—"}
                        </span>
                      </div>

                      <div className="info-item">
                        <span className="info-label">{t("Type")}</span>
                        <span className="info-value">
                          {user.contribuable?.contribuable_type?.nom ||
                            t("Non défini")}
                        </span>
                      </div>

                      <div className="info-item">
                        <span className="info-label">{t("Raison sociale")}</span>
                        <span className="info-value">
                          {user.contribuable?.raison_sociale || "—"}
                        </span>
                      </div>

                      <div className="info-item">
                        <span className="info-label">CIN</span>
                        <span className="info-value">
                          {user.contribuable?.cin || "—"}
                        </span>
                      </div>

                      <div className="info-item">
                        <span className="info-label">NIF</span>
                        <span className="info-value">
                          {user.contribuable?.nif || "—"}
                        </span>
                      </div>

                      <div className="info-item">
                        <span className="info-label">STAT</span>
                        <span className="info-value">
                          {user.contribuable?.stat || "—"}
                        </span>
                      </div>

                      <div className="info-item">
                        <span className="info-label">{t("Téléphone")}</span>
                        <span className="info-value">
                          {user.contribuable?.telephone || "—"}
                        </span>
                      </div>

                      <div className="info-item">
                        <span className="info-label">{t("Activité")}</span>
                        <span className="info-value">
                          {user.contribuable?.activite || "—"}
                        </span>
                      </div>

                      <div className="info-item">
                        <span className="info-label">{t("Emplacement")}</span>
                        <span className="info-value">
                          {user.contribuable?.emplacement || "—"}
                        </span>
                      </div>

                      <div className="info-item">
                        <span className="info-label">{t("Date d’inscription")}</span>
                        <span className="info-value">
                          {formatDate(user.contribuable?.date_inscription)}
                        </span>
                      </div>

                      <div className="info-item full">
                        <span className="info-label">{t("Adresse")}</span>
                        <span className="info-value">
                          {user.contribuable?.adresse || "—"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Compte */}
                <div className="card">
                  <div className="card-header">
                    <h2>{t("Compte utilisateur")}</h2>
                  </div>
                  <div className="card-body">
                    <div className="info-grid">
                      <div className="info-item">
                        <span className="info-label">{t("Nom")}</span>
                        <span className="info-value">{user.nom}</span>
                      </div>

                      <div className="info-item">
                        <span className="info-label">{t("Prénom")}</span>
                        <span className="info-value">
                          {user.prenom || "—"}
                        </span>
                      </div>

                      <div className="info-item full">
                        <span className="info-label">{t("Email")}</span>
                        <span className="info-value">{user.email}</span>
                      </div>

                      <div className="info-item">
                        <span className="info-label">{t("Rôle")}</span>
                        <span className="info-value">{t("Contribuable")}</span>
                      </div>

                      <div className="info-item">
                        <span className="info-label">{t("Statut")}</span>
                        <span
                          className={`status ${
                            user.is_active ? "active" : "inactive"
                          }`}
                        >
                          {user.is_active ? t("Actif") : t("Inactif")}
                        </span>
                      </div>

                      <div className="info-item">
                        <span className="info-label">{t("Compte créé le")}</span>
                        <span className="info-value">
                          {formatDate(user.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Avertissement si profil manquant */}
              {!user.contribuable && (
                <div className="card warning-card">
                  <div className="card-header">
                    <h2>{t("Informations manquantes")}</h2>
                  </div>
                  <div className="card-body">
                    <p>
                      
                      {t("Ce compte possède le rôle contribuable, mais les informations complémentaires du contribuable ne sont pas encore renseignées.")}
                    </p>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() =>
                        navigate(`/contribuable/${user.id}/edit`)
                      }
                    >
                      
                      {t("Ajouter les informations")}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default ContribuableDetail;