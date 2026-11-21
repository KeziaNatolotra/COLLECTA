import { useEffect, type ReactNode } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}

export default function Modal({
  open,
  title,
  onClose,
  children,
  className,
}: ModalProps) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        aria-labelledby="modal-title"
        aria-modal="true"
        className={className ? `modal-panel ${className}` : "modal-panel"}
        role="dialog"
      >
        <header className="modal-header">
          <h2 id="modal-title">{t(title)}</h2>
          <button type="button" aria-label={t("Fermer")} onClick={onClose}>
            ×
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
