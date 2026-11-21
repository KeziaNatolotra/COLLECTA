import { useNavigate, useParams } from "react-router-dom";
import Modal from "@/components/ui/Modal";
import { useLanguage } from "@/i18n/LanguageProvider";

function UserActivity() {
  const { t } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();

  return (
    <Modal
      open
      title={t("Activité de l’utilisateur")}
      className="user-modal-panel"
      onClose={() => navigate("/users")}
    >
      <div className="user-modal-content">
        <p className="user-modal-description">
          
          {t("Historique des actions effectuées par l’utilisateur.")}
        </p>
        <section className="user-modal-note">
          <h3>{t("Historique des activités")}</h3>
          <p>
            
            {t("L’historique des activités sera disponible lorsque le système d’audit sera mis en place.")}
          </p>
        </section>
        <div className="user-modal-actions">
          <button
            type="button"
            className="user-modal-button is-secondary"
            onClick={() => navigate(`/users/${id}`)}
          >
            
            {t("Retour au détail")}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export default UserActivity;
