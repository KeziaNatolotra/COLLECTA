import { useState, type FormEvent } from "react";
import axios from "axios";
import {
  CheckCircle2,
  CircleAlert,
  Clock3,
  LoaderCircle,
  LockKeyhole,
  Smartphone,
  XCircle,
} from "lucide-react";
import api from "@/services/api";
import Modal from "@/components/ui/Modal";
import "./ContributorPaymentModal.css";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

type PaymentObligation = {
  id: number;
  taxe?: { libelle?: string; partiel?: boolean } | null;
  montant_du: number | string | null;
  montant_paye: number | string | null;
  montant_exonere?: number | string | null;
  paiements_en_attente?: number | string | null;
  date_echeance?: string | null;
};

type PaymentRecord = {
  id: number;
  montant: number | string;
  statut: string;
  transaction?: {
    reference_externe: string;
    operateur: string;
    numero_telephone: string;
  } | null;
  obligation?: PaymentObligation;
  recu?: {
    numero_recu: string;
    montant: number | string;
    date_emission: string;
  } | null;
};

type MockResponse = {
  status: "success" | "failed" | "cancelled";
  reference: string;
  montant: number | string;
  operateur: string;
  numero_telephone: string;
  date: string;
  message: string;
  paiement: PaymentRecord;
  recu: PaymentRecord["recu"];
};

const operators = [
  { value: "mvola", name: "MVola", mark: "M", color: "green" },
  { value: "orange_money", name: "Orange Money", mark: "OM", color: "orange" },
  { value: "airtel_money", name: "Airtel Money", mark: "A", color: "red" },
];

function numericAmount(value: number | string | null | undefined): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatMoney(value: number | string, locale: string): string {
  return `${new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  }).format(numericAmount(value))} Ar`;
}

function errorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string") return message;
    const firstFieldError = Object.values(error.response?.data?.errors ?? {}).flat()[0];
    if (typeof firstFieldError === "string") return firstFieldError;
  }
  return error instanceof Error ? error.message : fallback;
}

function resultFromPayment(payment: PaymentRecord): MockResponse | null {
  const transaction = payment.transaction;
  if (!transaction || payment.statut === "pending") return null;

  const status: MockResponse["status"] =
    payment.statut === "succes"
      ? "success"
      : payment.statut === "annule"
        ? "cancelled"
        : "failed";

  return {
    status,
    reference: transaction.reference_externe,
    montant: payment.montant,
    operateur: transaction.operateur,
    numero_telephone: transaction.numero_telephone,
    date: payment.recu?.date_emission ?? new Date().toISOString(),
    message:
      status === "success"
        ? "Le paiement a été confirmé. Votre reçu est disponible."
        : status === "cancelled"
          ? "Le paiement a été annulé. Aucun montant n’a été débité."
          : "Le service de paiement a confirmé l’échec. L’obligation reste impayée.",
    paiement: payment,
    recu: payment.recu ?? null,
  };
}

export default function ContributorPaymentModal({
  obligation,
  initialPhone,
  onClose,
}: {
  obligation: PaymentObligation;
  initialPhone: string;
  onClose: () => void;
}) {
  const { t, language } = useLanguage();
  const formatAmount = (value: number | string) =>
    formatMoney(value, localeForLanguage(language));
  const [step, setStep] = useState<"details" | "pin" | "result">("details");
  const [operateur, setOperateur] = useState("mvola");
  const [telephone, setTelephone] = useState(initialPhone);
  const [amountToPay, setAmountToPay] = useState(() => {
    const due = Math.max(
      0,
      numericAmount(obligation.montant_du) -
        numericAmount(obligation.montant_paye) -
        numericAmount(obligation.montant_exonere),
    );
    return String(Math.max(0, due - numericAmount(obligation.paiements_en_attente)));
  });
  const [pin, setPin] = useState("");
  const [payment, setPayment] = useState<PaymentRecord | null>(null);
  const [result, setResult] = useState<MockResponse | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  const remainingAmount = Math.max(
    0,
    numericAmount(obligation.montant_du) -
      numericAmount(obligation.montant_paye) -
      numericAmount(obligation.montant_exonere),
  );
  const availableAmount = Math.max(
    0,
    remainingAmount - numericAmount(obligation.paiements_en_attente),
  );
  const allowsPartialPayment = obligation.taxe?.partiel === true;
  const selectedOperator =
    operators.find((operator) => operator.value === operateur) ?? operators[0];
  const cannotPayInFull =
    !allowsPartialPayment && availableAmount < remainingAmount;

  const completeWithResult = (nextResult: MockResponse) => {
    setResult(nextResult);
    setPayment(nextResult.paiement);
    setStep("result");
  };

  const submitPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const normalizedPhone = telephone.replace(/[\s-]+/g, "");
    if (!/^(?:\+?261|0)3[23478]\d{7}$/.test(normalizedPhone)) {
      setError(t("Saisissez un numéro Mobile Money malgache valide."));
      return;
    }

    const amount = Number(amountToPay);
    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      amount > availableAmount ||
      (!allowsPartialPayment && amount < remainingAmount)
    ) {
      setError(t("Le montant saisi n’est pas autorisé pour cette obligation."));
      return;
    }

    setProcessing(true);
    try {
      const { data } = await api.post<PaymentRecord>("/api/paiements", {
        obligation_id: obligation.id,
        montant: amount,
        numero_telephone: normalizedPhone,
        operateur,
      });

      if (!data.transaction) {
        throw new Error(t("La transaction Mobile Money n’a pas été créée."));
      }

      setPayment(data);
      setPin("");
      setStep("pin");
    } catch (caughtError) {
      setError(errorMessage(caughtError, t("Impossible d’initier le paiement.")));
    } finally {
      setProcessing(false);
    }
  };

  const submitPin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!payment?.transaction) return;

    setProcessing(true);
    setError("");
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 1400));
      const { data } = await api.post<MockResponse>(
        `/api/mock-mobile-money/${encodeURIComponent(payment.transaction.reference_externe)}/simulate`,
        { pin },
      );
      completeWithResult(data);
    } catch (caughtError) {
      if (axios.isAxiosError(caughtError) && caughtError.response?.status === 409) {
        try {
          const { data } = await api.get<PaymentRecord>(
            `/api/paiements/${payment.id}`,
          );
          const existingResult = resultFromPayment(data);
          if (existingResult) {
            completeWithResult(existingResult);
            return;
          }
        } catch (refreshError) {
          setError(errorMessage(refreshError, t("Impossible de vérifier le statut du paiement.")));
          return;
        }
      }
      setError(errorMessage(caughtError, t("La confirmation Mobile Money a échoué.")));
    } finally {
      setProcessing(false);
    }
  };

  const cancelTransaction = async (): Promise<boolean> => {
    if (!payment?.transaction) return true;

    setProcessing(true);
    setError("");
    try {
      const { data } = await api.post<MockResponse>(
        `/api/mock-mobile-money/${encodeURIComponent(payment.transaction.reference_externe)}/cancel`,
      );
      completeWithResult(data);
      return true;
    } catch (caughtError) {
      setError(errorMessage(caughtError, t("Impossible d’annuler la transaction.")));
      return false;
    } finally {
      setProcessing(false);
    }
  };

  const closeModal = async () => {
    if (processing) return;
    if (step === "pin" && payment?.transaction) {
      if (!(await cancelTransaction())) return;
    }
    onClose();
  };

  const retryPayment = () => {
    setStep("details");
    setPayment(null);
    setResult(null);
    setAmountToPay(String(availableAmount));
    setPin("");
    setError("");
  };

  return (
    <Modal
      open
      title={`Payer · ${obligation.taxe?.libelle ?? "Obligation"}`}
      className="user-modal-panel contributor-payment-modal-panel"
      onClose={() => void closeModal()}
    >
      <div className="contributor-payment-modal-content">
        {error && (
          <div className="payment-alert" role="alert">
            <CircleAlert size={18} />
            <span>{error}</span>
          </div>
        )}

        {step === "details" && (
          <>
            <div className="contributor-payment-summary">
              <div>
                <span>{t("Reste à payer")}</span>
                <strong>{formatAmount(remainingAmount)}</strong>
              </div>
              <div>
                <span>{t("Disponible maintenant")}</span>
                <strong>{formatAmount(availableAmount)}</strong>
              </div>
            </div>

            <form className="payment-form" onSubmit={(event) => void submitPayment(event)}>
              <fieldset className="payment-operator-field">
                <legend>{t("Choisir l’opérateur")}</legend>
                <div className="payment-operators">
                  {operators.map((operator) => (
                    <button
                      className={`payment-operator is-${operator.color} ${operateur === operator.value ? "is-selected" : ""}`}
                      key={operator.value}
                      onClick={() => setOperateur(operator.value)}
                      aria-pressed={operateur === operator.value}
                      type="button"
                    >
                      <span className="payment-operator-mark">{operator.mark}</span>
                      <strong>{operator.name}</strong>
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className="payment-field">
                <span>{t("Numéro de téléphone")}</span>
                <input
                  autoComplete="tel"
                  inputMode="tel"
                  onChange={(event) => setTelephone(event.target.value)}
                  placeholder="034 12 345 67"
                  required
                  value={telephone}
                />
              </label>

              <label className="payment-field">
                <span>{t("Montant à payer (Ar)")}</span>
                <input
                  type="number"
                  min="0.01"
                  max={availableAmount}
                  step="0.01"
                  onChange={(event) => setAmountToPay(event.target.value)}
                  readOnly={!allowsPartialPayment}
                  required
                  value={amountToPay}
                />
                <small>
                  {allowsPartialPayment
                    ? t("Vous pouvez payer une partie du solde disponible.")
                    : t("Cette taxe doit être réglée en une seule fois.")}
                </small>
              </label>

              {availableAmount <= 0 && (
                <p className="contributor-payment-note" role="status">
                  
                  {t("Aucun montant n’est disponible. Un paiement en attente peut réserver le solde de cette obligation.")}
                </p>
              )}
              {cannotPayInFull && (
                <p className="contributor-payment-note" role="status">
                  
                  {t("Un paiement en attente réserve actuellement une partie du solde.")}
                </p>
              )}

              <button
                className="payment-primary-button"
                disabled={processing || availableAmount <= 0 || cannotPayInFull}
                type="submit"
              >
                {processing ? (
                  <LoaderCircle className="payment-spinner" size={18} />
                ) : (
                  <LockKeyhole size={17} />
                )}
                {processing ? t("Création de la transaction…") : `Continuer · ${selectedOperator.name}`}
              </button>
            </form>
          </>
        )}

        {step === "pin" && payment && (
          <section className="payment-processing contributor-payment-pending">
            <div className="payment-phone-animation">
              <Smartphone size={38} />
              <span><Clock3 size={19} /></span>
            </div>
            <h2>{t("Transaction en attente")}</h2>
            <p>{t("La demande a été envoyée à l’opérateur. Saisissez votre code PIN à 4 chiffres.")}</p>
            <code>{payment.transaction?.reference_externe}</code>
            <form className="payment-form" onSubmit={(event) => void submitPin(event)}>
              <label className="payment-field">
                <span>{t("Code PIN")}</span>
                <input
                  autoComplete="off"
                  inputMode="numeric"
                  maxLength={4}
                  pattern="[0-9]{4}"
                  required
                  type="password"
                  value={pin}
                  onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))}
                />
                <small>{t("PIN 0000 : refus simulé. Tout autre PIN à 4 chiffres : succès.")}</small>
              </label>
              <button className="payment-primary-button" disabled={processing || pin.length !== 4} type="submit">
                {processing ? (
                  <LoaderCircle className="payment-spinner" size={18} />
                ) : (
                  <LockKeyhole size={17} />
                )}
                {processing ? t("Réponse de l’opérateur…") : t("Confirmer le paiement")}
              </button>
              <button
                className="payment-secondary-button"
                disabled={processing}
                onClick={() => void cancelTransaction()}
                type="button"
              >
                
                {t("Annuler la transaction")}
              </button>
            </form>
          </section>
        )}

        {step === "result" && result && (
          <section className={`payment-result contributor-payment-result is-${result.status}`}>
            <div className="payment-result-icon">
              {result.status === "success" ? (
                <CheckCircle2 size={38} />
              ) : (
                <XCircle size={38} />
              )}
            </div>
            <h2>
              {result.status === "success"
                ? t("Paiement réussi !")
                : result.status === "cancelled"
                  ? t("Paiement annulé")
                  : t("Paiement échoué")}
            </h2>
            <p>{result.message}</p>
            <div className="payment-result-details">
              <div><span>{t("Montant")}</span><strong>{formatAmount(result.montant)}</strong></div>
              <div><span>{t("Opérateur")}</span><strong>{selectedOperator.name}</strong></div>
              <div><span>{t("Référence transaction")}</span><strong>{result.reference}</strong></div>
              {result.recu && (
                <div><span>{t("Reçu")}</span><strong>{result.recu.numero_recu}</strong></div>
              )}
            </div>
            {result.status === "success" ? (
              <button className="payment-primary-button" onClick={onClose} type="button">
                
                {t("Fermer")}
              </button>
            ) : (
              <>
                <button className="payment-primary-button" onClick={retryPayment} type="button">
                  
                  {t("Réessayer")}
                </button>
                <button className="payment-secondary-button" onClick={onClose} type="button">
                  
                  {t("Fermer")}
                </button>
              </>
            )}
          </section>
        )}
      </div>
    </Modal>
  );
}
