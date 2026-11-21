import { useLanguage } from "@/i18n/LanguageProvider";

interface PaginationControlsProps {
  page: number;
  hasNextPage: boolean;
  onPageChange: (page: number) => void;
}

export default function PaginationControls({
  page,
  hasNextPage,
  onPageChange,
}: PaginationControlsProps) {
  const { t } = useLanguage();
  return (
    <nav className="pagination-controls" aria-label={t("Pagination")}>
      <button
        className="btn-secondary"
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        
        {t("Précédent")}
      </button>
      <span aria-live="polite">{t("Page")} {page}</span>
      <button
        className="btn-secondary"
        type="button"
        disabled={!hasNextPage}
        onClick={() => onPageChange(page + 1)}
      >
        
        {t("Suivant")}
      </button>
    </nav>
  );
}
