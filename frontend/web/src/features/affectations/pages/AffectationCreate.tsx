import { useNavigate } from "react-router-dom";
import Modal from "@/components/ui/Modal";
import AddAffectationForm from "@/features/affectations/components/AddAffectationForm";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function AffectationCreate() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  return (
    <Modal
      open
      title={t("Créer une affectation")}
      className="user-modal-panel affectation-modal-panel"
      onClose={() => navigate("/affectations")}
    >
      <div className="affectation-modal-content">

        <AddAffectationForm
          onSuccess={() => navigate("/affectations")}
          onCancel={() => navigate("/affectations")}
        />
      </div>
    </Modal>
  );
}