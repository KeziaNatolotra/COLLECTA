import { useEffect, useState } from "react";
import axios from "axios";
import api from "@/services/api";
import PaginationControls from "@/components/ui/PaginationControls";
import PageStatistics from "@/components/ui/PageStatistics";
import { extractApiPage } from "@/services/pagination";
import "@/components/resource/ResourcePage.css";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface TransactionRecord {
  id: number;
  reference_externe: string;
  operateur: string | null;
  numero_telephone: string | null;
  statut: string;
  created_at: string;
  updated_at: string;
  callback_recu_at: string | null;
  paiement?: {
    reference: string;
    montant: number | string;
    obligation?: {
      contribuable?: { nom: string; prenom: string | null } | null;
    } | null;
  } | null;
}

function amountLabel(value: number | string | undefined, locale: string): string {
  if (value == null) return "—";
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `${new Intl.NumberFormat(locale).format(amount)} Ar`
    : `${value} Ar`;
}

function dateLabel(value: string | null | undefined, locale: string): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat(locale, {
      dateStyle: "short",
      timeStyle: "short",
      timeZone: "Indian/Antananarivo",
    }).format(date);
}

function statusLabel(status: string, t: (message: string) => string): string {
  switch (status) {
    case "pending": return t("En attente");
    case "succes": return t("Réussie");
    case "echec": return t("Refusée");
    case "annule": return t("Annulée");
    case "expire": return t("Expirée");
    default: return status;
  }
}

function operatorLabel(operator: string | null): string {
  switch (operator) {
    case "mvola": return "MVola";
    case "orange_money": return "Orange Money";
    case "airtel_money": return "Airtel Money";
    default: return operator ?? "—";
  }
}

export default function Transaction() {
  const { t, language } = useLanguage();
  const locale = localeForLanguage(language);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [page, setPage] = useState(1);
  const [hasMorePages, setHasMorePages] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    api.get("/api/transactions", { params: { page } })
      .then(({ data }) => {
        if (!active) return;
        const result = extractApiPage<TransactionRecord>(data);
        setTransactions(result.items);
        setHasMorePages(result.pagination.hasMorePages);
      })
      .catch((caughtError: unknown) => {
        if (!active) return;
        setError(axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message ?? t("Impossible de charger les transactions.")
          : t("Impossible de charger les transactions."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page]);

  const changePage = (nextPage: number) => {
    setLoading(true);
    setError("");
    setPage(nextPage);
  };

  return (
    <section className="resource-page">
      <header className="resource-page-header">
        <div>
          <h2>{t("Transactions")}</h2>
        </div>
      </header>
      {error && <p className="form-error" role="alert">{error}</p>}
      {loading ? (
        <div className="resource-list-placeholder" aria-hidden="true" />
      ) : error ? null : (
        <>
          <PageStatistics items={[
            { label: "Transactions affichées", value: transactions.length },
            { label: "Réussies", value: transactions.filter((item) => item.statut === "succes").length },
            { label: "En attente", value: transactions.filter((item) => item.statut === "pending").length },
            { label: "Échouées ou annulées", value: transactions.filter((item) => ["echec", "annule", "expire"].includes(item.statut)).length },
            { label: "Montant associé", value: amountLabel(transactions.reduce((total, item) => total + Number(item.paiement?.montant ?? 0), 0), locale) },
          ]} />
          {transactions.length === 0 ? (
            <p className="resource-empty">{t("Aucune transaction enregistrée.")}</p>
          ) : (
            <div className="table-container resource-table-container">
              <table>
                <thead>
                  <tr>
                    <th>{t("Référence transaction")}</th>
                    <th>{t("Code paiement")}</th>
                    <th>{t("Opérateur")}</th>
                    <th>{t("Téléphone")}</th>
                    <th>{t("Montant")}</th>
                    <th>{t("Date")}</th>
                    <th>{t("Statut")}</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => (
                    <tr key={transaction.id}>
                      <td>{transaction.reference_externe}</td>
                      <td>{transaction.paiement?.reference ?? "—"}</td>
                      <td>{operatorLabel(transaction.operateur)}</td>
                      <td>{transaction.numero_telephone ?? "—"}</td>
                      <td>{amountLabel(transaction.paiement?.montant, locale)}</td>
                      <td>{dateLabel(
                        transaction.callback_recu_at
                          ?? transaction.updated_at
                          ?? transaction.created_at,
                        locale,
                      )}</td>
                      <td>{statusLabel(transaction.statut, t)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      {!loading && !error && (
        <PaginationControls
          page={page}
          hasNextPage={hasMorePages}
          onPageChange={changePage}
        />
      )}
    </section>
  );
}
