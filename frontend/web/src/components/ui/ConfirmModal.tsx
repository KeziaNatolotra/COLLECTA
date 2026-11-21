import Modal from "./Modal";
import { useLanguage } from "@/i18n/LanguageProvider";

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = "Confirmer",
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const { t } = useLanguage();
  return (
    <Modal open={open} title={t(title)} onClose={onCancel}>
      <p>{t(message)}</p>
      <footer className="modal-actions">
        <button type="button" className="btn-secondary" onClick={onCancel}>
          
          {t("Annuler")}
        </button>
        <button
          type="button"
          className="btn-danger"
          disabled={busy}
          onClick={onConfirm}
        >
          {busy ? t("Veuillez patienter...") : t(confirmLabel)}
        </button>
      </footer>
    </Modal>
  );
}
