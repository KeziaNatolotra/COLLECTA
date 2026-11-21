import { useNavigate, useOutletContext } from "react-router-dom";
import Modal from "@/components/ui/Modal";
import AddContribuableForm from "@/features/contribuables/components/AddContribuableForm";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function ContribuableCreate() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { permissions, user } = useOutletContext<{
    permissions: string[];
    user?: { role: string } | null;
  }>();
  const canCreate =
    user?.role === "responsable_commune" &&
    permissions.includes("contribuables.create");
  const closeModal = () => navigate("/contribuable");

  return (
    <Modal
      open
      title={t("Créer un contribuable")}
      className="user-modal-panel contribuable-modal-panel contribuable-edit-modal"
      onClose={closeModal}
    >
      {canCreate ? (
        <AddContribuableForm
          onSuccess={closeModal}
          onCancel={closeModal}
        />
      ) : (
        <div className="contribuable-modal-content">
          <p className="form-error" role="alert">
            
            {t("Vous n’avez pas la permission de créer un contribuable.")}
          </p>
        </div>
      )}
    </Modal>
  );
}
