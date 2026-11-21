import { useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Download,
  FileText,
  LoaderCircle,
  LockKeyhole,
  Search,
  Smartphone,
  UserRound,
  XCircle,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useOutletContext } from "react-router-dom";
import api from "@/services/api";
import PaginationControls from "@/components/ui/PaginationControls";
import PageStatistics from "@/components/ui/PageStatistics";
import { extractApiPage } from "@/services/pagination";
import "./Payment.css";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

type Contribuable = {
  id: number;
  nom: string;
  prenom?: string | null;
  email?: string;
  contribuable?: {
    id?: number;
    numero_contribuable?: string | null;
    reference?: string | null;
    raison_sociale?: string | null;
    quartier?: string | null;
    telephone?: string | null;
    qr_codes?: { code: string; is_active: boolean }[] | null;
  } | null;
};

type Obligation = {
  id: number;
  contribuable_id: number;
  contribuable?: Contribuable;
  taxe?: { libelle?: string; partiel?: boolean } | null;
  periode_debut: string;
  periode_fin: string;
  date_echeance?: string | null;
  montant_du: number | string;
  montant_paye: number | string;
  montant_exonere?: number | string;
  paiements_en_attente?: number | string | null;
  statut: string;
};

type Paiement = {
  id: number;
  reference?: string;
  montant: number | string;
  statut: string;
  moyen?: string;
  motif_refus?: string | null;
  virement_montant?: number | string | null;
  virement_reference?: string | null;
  virement_effectue_at?: string | null;
  virement_deadline_at?: string | null;
  created_at?: string;
  transaction?: {
    reference_externe: string;
    operateur: string;
    numero_telephone: string;
    callback_recu_at?: string | null;
  };
  obligation?: Obligation & {
    contribuable?: Contribuable;
  };
  initiateur?: Contribuable;
  recu?: {
    numero_recu: string;
    montant: number | string;
    date_emission: string;
    statut: string;
    motif_annulation?: string | null;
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
  paiement: Paiement & { obligation: Obligation };
  recu: {
    numero_recu: string;
    montant: number | string;
    date_emission: string;
    statut: string;
    motif_annulation?: string | null;
  } | null;
};

const operators = [
  { value: "orange_money", name: "Orange Money", logo: "/images/payment-operators/orange-money.jpg", color: "orange" },
  { value: "mvola", name: "MVola", logo: "/images/payment-operators/mvola.png", color: "green" },
  { value: "airtel_money", name: "Airtel Money", logo: "/images/payment-operators/airtel-money.png", color: "red" },
];

const paymentMethods: Record<string, string> = {
  mobile_money: "Mobile Money",
  especes: "Espèces",
  espece: "Espèces",
  virement: "Virement bancaire",
};

function amount(value: number | string): number {
  return Number(value) || 0;
}

function formatMoney(value: number | string, locale: string): string {
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(amount(value))} Ar`;
}

function remainingAmount(obligation: Obligation): number {
  return Math.max(
    0,
    amount(obligation.montant_du)
      - amount(obligation.montant_paye)
      - amount(obligation.montant_exonere ?? 0),
  );
}

function formatDateLabel(value: string, locale: string): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(new Date(value));
}

function formatDateTimeLabel(value: string | null | undefined, locale: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Indian/Antananarivo",
  }).format(date);
}

function errorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const responseMessage = error.response?.data?.message;
    if (typeof responseMessage === "string") return responseMessage;
    const firstFieldError = Object.values(error.response?.data?.errors ?? {}).flat()[0];
    if (typeof firstFieldError === "string") return firstFieldError;
  }
  return fallback;
}

function contribuableName(contribuable: Contribuable): string {
  return `${contribuable.prenom ?? ""} ${contribuable.nom}`.trim();
}

function ReceiptLine({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;

  return (
    <div className="payment-receipt-line">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function responseStatus(status: string): MockResponse["status"] {
  if (status === "succes") return "success";
  if (status === "echec") return "failed";
  if (status === "annule") return "cancelled";
  return "failed";
}

function paymentStatusLabel(
  status: string,
  moyen?: string,
  virementEffectueAt?: string | null,
  t: (message: string) => string = (message) => message,
): string {
  if (status === "succes") return t("Payé");
  if (status === "echec") return t(moyen === "especes" ? "Refusé" : "Échoué");
  if (status === "annule") return t("Annulé");
  if (status === "pending" && moyen === "especes") {
    return t(virementEffectueAt ? "Virement à valider" : "En attente du virement");
  }
  if (status === "pending") return t("En cours");
  return status;
}

function isOverdue(date: string | null | undefined): boolean {
  if (!date) return false;
  const dueDate = date.slice(0, 10);
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return dueDate < today;
}

function mockResponseFromPayment(
  payment: Paiement,
  t: (message: string) => string,
): MockResponse {
  if (!payment.transaction) {
    throw new Error(t("La transaction Mobile Money est indisponible."));
  }

  return {
    status: responseStatus(payment.statut),
    reference: payment.transaction.reference_externe,
    montant: payment.montant,
    operateur: payment.transaction.operateur,
    numero_telephone: payment.transaction.numero_telephone,
    date: payment.transaction.callback_recu_at ?? payment.created_at ?? new Date().toISOString(),
    message: payment.statut === "succes"
      ? "Le paiement a été confirmé. Votre reçu est disponible."
      : payment.statut === "annule"
        ? "Le paiement a été annulé. Aucun montant n’a été débité."
        : "Le service de paiement a confirmé l’échec. L’obligation reste impayée.",
    paiement: payment as MockResponse["paiement"],
    recu: payment.recu ?? null,
  };
}

export default function Payment() {
  const { t, language } = useLanguage();
  const locale = localeForLanguage(language);
  const formatAmount = (value: number | string) => formatMoney(value, locale);
  const dateLabel = (value: string) => formatDateLabel(value, locale);
  const dateTimeLabel = (value: string | null | undefined) => formatDateTimeLabel(value, locale);
  const { user } = useOutletContext<{
    user: { id: number; nom: string; prenom?: string | null; role: string };
  }>();
  const isContributor = user.role === "contribuables";
  const isFinance = user.role === "responsable_financière";
  const isCollector = user.role === "agent_collecteur";
  const isMunicipalManager = user.role === "responsable_commune";
  const [step, setStep] = useState(1);
  const [contribuables, setContribuables] = useState<Contribuable[]>([]);
  const [myPayments, setMyPayments] = useState<Paiement[]>([]);
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [selectedContribuable, setSelectedContribuable] = useState<Contribuable | null>(null);
  const [selectedObligation, setSelectedObligation] = useState<Obligation | null>(null);
  const [paiement, setPaiement] = useState<Paiement | null>(null);
  const [result, setResult] = useState<MockResponse | null>(null);
  const [staffPayments, setStaffPayments] = useState<Paiement[]>([]);
  const [loadingStaffPayments, setLoadingStaffPayments] = useState(!isContributor);
  const [collectableObligations, setCollectableObligations] = useState<Obligation[]>([]);
  const [loadingCollectableObligations, setLoadingCollectableObligations] = useState(isCollector);
  const [cashAmounts, setCashAmounts] = useState<Record<number, string>>({});
  const [collectingObligationId, setCollectingObligationId] = useState<number | null>(null);
  const [cashCollectionMessage, setCashCollectionMessage] = useState("");
  const [paymentActionMessage, setPaymentActionMessage] = useState("");
  const [transferPayment, setTransferPayment] = useState<Paiement | null>(null);
  const [transferAmount, setTransferAmount] = useState("");
  const [transferReference, setTransferReference] = useState("");
  const [transferProof, setTransferProof] = useState<File | null>(null);
  const [submittingTransfer, setSubmittingTransfer] = useState(false);
  const [verifyingPaymentId, setVerifyingPaymentId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [telephone, setTelephone] = useState("");
  const [operateur, setOperateur] = useState("orange_money");
  const [amountToPay, setAmountToPay] = useState("");
  const [pin, setPin] = useState("");
  const [loadingContribuables, setLoadingContribuables] = useState(true);
  const [loadingObligations, setLoadingObligations] = useState(isContributor);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [contribuablePage, setContribuablePage] = useState(1);
  const [contribuableHasMore, setContribuableHasMore] = useState(false);
  const [myPaymentPage, setMyPaymentPage] = useState(1);
  const [myPaymentsHaveMore, setMyPaymentsHaveMore] = useState(false);
  const [staffPaymentPage, setStaffPaymentPage] = useState(1);
  const [staffPaymentsHaveMore, setStaffPaymentsHaveMore] = useState(false);
  const [collectableObligationPage, setCollectableObligationPage] = useState(1);
  const [collectableObligationsHaveMore, setCollectableObligationsHaveMore] = useState(false);
  const [collectorDataVersion, setCollectorDataVersion] = useState(0);
  const [obligationPage, setObligationPage] = useState(1);
  const [obligationsHaveMore, setObligationsHaveMore] = useState(false);

  useEffect(() => {
    if (isFinance || isCollector || isMunicipalManager) {
      return;
    }

    let active = true;

    api.get("/api/contribuables", { params: { page: contribuablePage } })
      .then(({ data }) => {
        if (!active) return;
        const pageData = extractApiPage<Contribuable>(data, "contribuables");
        setContribuables(pageData.items);
        setContribuableHasMore(pageData.pagination.hasMorePages);
        if (isContributor) {
          const ownContributor = pageData.items.find((item) => item.id === user.id);
          if (ownContributor) {
            setSelectedContribuable(ownContributor);
            setTelephone(ownContributor.contribuable?.telephone ?? "");
          } else {
            setError(t("Impossible de retrouver votre dossier contribuable."));
          }
        }
      })
      .catch((caughtError: unknown) => {
        if (active) setError(errorMessage(caughtError, t("Impossible de charger les contribuables.")));
      })
      .finally(() => {
        if (active) setLoadingContribuables(false);
      });

    return () => {
      active = false;
    };
  }, [contribuablePage, isCollector, isContributor, isFinance, isMunicipalManager, user.id]);

  useEffect(() => {
    if (!isContributor) return;

    api.get("/api/paiements", { params: { page: myPaymentPage } })
      .then(({ data }) => {
        const pageData = extractApiPage<Paiement>(data);
        setMyPayments(pageData.items);
        setMyPaymentsHaveMore(pageData.pagination.hasMorePages);
      })
      .catch((caughtError: unknown) => {
        setError(errorMessage(caughtError, t("Impossible de charger l’historique des paiements.")));
      });
  }, [isContributor, myPaymentPage]);

  useEffect(() => {
    if (isContributor) return;

    let active = true;
    setLoadingStaffPayments(true);
    api.get("/api/paiements", { params: { page: staffPaymentPage } })
      .then(({ data }) => {
        if (active) {
          const pageData = extractApiPage<Paiement>(data);
          setStaffPayments(pageData.items);
          setStaffPaymentsHaveMore(pageData.pagination.hasMorePages);
        }
      })
      .catch((caughtError: unknown) => {
        if (active) setError(errorMessage(caughtError, t("Impossible de charger les paiements.")));
      })
      .finally(() => {
        if (active) setLoadingStaffPayments(false);
      });

    return () => {
      active = false;
    };
  }, [collectorDataVersion, isContributor, staffPaymentPage]);

  useEffect(() => {
    if (!isCollector) return;

    let active = true;
    setLoadingCollectableObligations(true);
    api.get("/api/collectes/obligations", { params: { page: collectableObligationPage } })
      .then(({ data }) => {
        if (!active) return;
        const pageData = extractApiPage<Obligation>(data);
        setCollectableObligations(pageData.items);
        setCollectableObligationsHaveMore(pageData.pagination.hasMorePages);
      })
      .catch((caughtError: unknown) => {
        if (active) setError(errorMessage(caughtError, t("Impossible de charger les obligations à encaisser.")));
      })
      .finally(() => {
        if (active) setLoadingCollectableObligations(false);
      });

    return () => {
      active = false;
    };
  }, [collectorDataVersion, collectableObligationPage, isCollector]);

  useEffect(() => {
    if (!selectedContribuable) return;

    let active = true;
    setLoadingObligations(true);
    setObligations([]);
    api.get("/api/obligations", {
      params: {
        contribuable_id: selectedContribuable.id,
        page: obligationPage,
      },
    })
      .then(({ data }) => {
        if (!active) return;
        const pageData = extractApiPage<Obligation>(data);
        setObligations(pageData.items.filter((obligation) =>
          !["payee", "annulee"].includes(obligation.statut)
            && remainingAmount(obligation) > 0,
        ));
        setObligationsHaveMore(pageData.pagination.hasMorePages);
      })
      .catch((caughtError) => {
        if (active) setError(errorMessage(caughtError, t("Impossible de charger les obligations.")));
      })
      .finally(() => {
        if (active) setLoadingObligations(false);
      });

    return () => {
      active = false;
    };
  }, [obligationPage, selectedContribuable]);

  const filteredContribuables = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fr");
    if (!query) return contribuables;
    return contribuables.filter((contribuable) =>
      [
        contribuableName(contribuable),
        contribuable.email,
        contribuable.contribuable?.numero_contribuable,
        contribuable.contribuable?.quartier,
      ].some((value) => value?.toLocaleLowerCase("fr").includes(query)),
    );
  }, [contribuables, search]);

  const selectContribuable = async (contribuable: Contribuable) => {
    setSelectedContribuable(contribuable);
    setTelephone(contribuable.contribuable?.telephone ?? "");
    setSelectedObligation(null);
    setError("");
    setObligationPage(1);
    setStep(2);
  };

  const selectObligation = (obligation: Obligation) => {
    const available = Math.max(
      0,
      remainingAmount(obligation) - amount(obligation.paiements_en_attente ?? 0),
    );
    setSelectedObligation(obligation);
    setAmountToPay(String(
      obligation.taxe?.partiel
        ? available
        : remainingAmount(obligation),
    ));
    setStep(3);
    setError("");
  };

  const submitPin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!paiement) return;

    const transaction = paiement.transaction;
    if (!transaction) {
      setError(t("La transaction Mobile Money est indisponible."));
      return;
    }

    setProcessing(true);
    setError("");
    await new Promise((resolve) => window.setTimeout(resolve, 1400));

    try {
      const reference = transaction.reference_externe;
      const { data } = await api.post<MockResponse>(
        `/api/mock-mobile-money/${encodeURIComponent(reference)}/simulate`,
        { pin },
      );
      setResult(data);
      setPaiement(data.paiement);
      setStep(5);
    } catch (caughtError) {
      if (axios.isAxiosError(caughtError) && caughtError.response?.status === 409) {
        try {
          const { data } = await api.get<Paiement>(`/api/paiements/${paiement.id}`);
          if (data.statut !== "pending") {
            setPaiement(data);
            setResult(mockResponseFromPayment(data, t));
            setStep(5);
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

  const submitPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedObligation) return;
    setError("");
    setProcessing(true);

    try {
      const { data } = await api.post<Paiement>("/api/paiements", {
        obligation_id: selectedObligation.id,
        montant: amount(amountToPay),
        numero_telephone: telephone,
        operateur,
      });
      setPaiement(data);
      setResult(null);
      setPin("");
      setStep(4);
    } catch (caughtError) {
      setError(errorMessage(caughtError, t("Impossible d’initier le paiement.")));
    } finally {
      setProcessing(false);
    }
  };

  const cancelPayment = async () => {
    if (!paiement?.transaction) return;
    setProcessing(true);
    setError("");
    try {
      const { data } = await api.post<MockResponse>(
        `/api/mock-mobile-money/${encodeURIComponent(paiement.transaction.reference_externe)}/cancel`,
      );
      setResult(data);
      setPaiement(data.paiement);
      setStep(5);
    } catch (caughtError) {
      setError(errorMessage(caughtError, t("Impossible d’annuler le paiement.")));
    } finally {
      setProcessing(false);
    }
  };

  const resetFlow = () => {
    setStep(1);
    if (!isContributor) {
      setSelectedContribuable(null);
    }
    setSelectedObligation(null);
    setPaiement(null);
    setResult(null);
    setAmountToPay("");
    setPin("");
    setTelephone("");
    setError("");
  };

  const openReceipt = (payment: Paiement) => {
    const obligation = payment.obligation;
    const contribuable = obligation?.contribuable;
    const transaction = payment.transaction;
    if (!payment.recu || !obligation || !contribuable || !transaction) {
      setError(t("Le reçu ou les informations de l’obligation sont indisponibles."));
      return;
    }

    setSelectedContribuable(contribuable);
    setSelectedObligation(obligation);
    setPaiement(payment);
    setResult({
      status: "success",
      reference: transaction.reference_externe,
      montant: payment.montant,
      operateur: transaction.operateur,
      numero_telephone: transaction.numero_telephone,
      date: payment.recu.date_emission,
      message: "Paiement confirmé.",
      paiement: payment as MockResponse["paiement"],
      recu: payment.recu,
    });
    setStep(6);
  };

  const selectedOperator = operators.find((item) => item.value === operateur) ?? operators[0];
  const availableToPay = selectedObligation
    ? Math.max(
      0,
      remainingAmount(selectedObligation)
        - amount(selectedObligation.paiements_en_attente ?? 0),
    )
    : 0;
  const allowsPartialPayment = selectedObligation?.taxe?.partiel === true;
  const hasPendingPayment = amount(selectedObligation?.paiements_en_attente ?? 0) > 0;
  const paidObligation = result?.status === "success" ? result.paiement.obligation : null;
  const amountDue = paidObligation ? amount(paidObligation.montant_du) : 0;
  const amountPaid = paidObligation ? amount(paidObligation.montant_paye) : 0;
  const amountExonerated = paidObligation ? amount(paidObligation.montant_exonere ?? 0) : 0;
  const amountRemaining = Math.max(0, amountDue - amountPaid - amountExonerated);
  const progress = amountDue > 0
    ? Math.min(100, Math.round(((amountPaid + amountExonerated) / amountDue) * 100))
    : 100;
  const receipt = result?.recu;
  const receiptValid = receipt?.statut === "valide";
  const receiptStatus = receiptValid
    ? t("Payé")
    : receipt?.statut === "annule"
      ? t("Annulé")
      : t("Non validé");
  const issuedDate = receipt ? new Date(receipt.date_emission) : null;
  const issuedDateLabel = !issuedDate
    ? ""
    : Number.isNaN(issuedDate.getTime())
      ? receipt?.date_emission ?? ""
      : new Intl.DateTimeFormat(locale, {
        dateStyle: "short",
        timeStyle: "short",
        timeZone: "Indian/Antananarivo",
      }).format(issuedDate);
  const receiptPeriod = selectedObligation
    ? `${selectedObligation.periode_debut.slice(0, 10)} – ${selectedObligation.periode_fin.slice(0, 10)}`
    : null;
  const receiptPaymentMethod = result?.paiement.moyen
    ? t(paymentMethods[result.paiement.moyen] ?? result.paiement.moyen)
    : null;
  const receiptTaxpayerProfile = result?.paiement.obligation?.contribuable?.contribuable
    ?? selectedContribuable?.contribuable;
  const receiptTaxpayerQr = receiptTaxpayerProfile?.qr_codes?.find((item) => item.is_active)?.code;

  const verifyPayment = async (currentPaiement: Paiement) => {
    setVerifyingPaymentId(currentPaiement.id);
    setError("");
    try {
      const url = isFinance
        ? `/api/paiements/${currentPaiement.id}/verify`
        : `/api/paiements/${currentPaiement.id}`;
      const { data } = await api.get<Paiement>(url);
      setStaffPayments((current) => current.map((payment) =>
        payment.id === data.id ? data : payment,
      ));
    } catch (caughtError) {
      setError(errorMessage(caughtError, t("Impossible de vérifier cette transaction.")));
    } finally {
      setVerifyingPaymentId(null);
    }
  };

  const approveCashPayment = async (currentPaiement: Paiement) => {
    setVerifyingPaymentId(currentPaiement.id);
    setError("");
    setPaymentActionMessage("");
    try {
      const { data } = await api.post<Paiement>(
        `/api/paiements/${currentPaiement.id}/approve-cash`,
      );
      setStaffPayments((current) => current.map((payment) =>
        payment.id === data.id ? data : payment,
      ));
      setPaymentActionMessage(
        `Le paiement en espèces de ${formatAmount(data.montant)} a été validé.`,
      );
    } catch (caughtError) {
      setError(errorMessage(caughtError, t("Impossible de valider ce paiement en espèces.")));
    } finally {
      setVerifyingPaymentId(null);
    }
  };

  const rejectCashPayment = async (currentPaiement: Paiement) => {
    const { default: Swal } = await import("sweetalert2");
    const result = await Swal.fire({
      icon: "warning",
      title: "Refuser ce paiement en espèces ?",
      text: "La raison du refus sera envoyée au collecteur et au contribuable.",
      input: "textarea",
      inputPlaceholder: "Saisissez la raison du refus",
      inputAttributes: {
        "aria-label": "Raison du refus",
        maxlength: "1000",
      },
      inputValidator: (value) => (
        value?.trim() ? undefined : "La raison du refus est obligatoire."
      ),
      showCancelButton: true,
      confirmButtonText: "Refuser le paiement",
      cancelButtonText: "Annuler",
      reverseButtons: true,
      focusCancel: true,
      customClass: {
        popup: "COLLECTA-alert-dialog",
        title: "COLLECTA-alert-title",
        confirmButton: "COLLECTA-alert-confirm",
        cancelButton: "COLLECTA-alert-cancel",
      },
      buttonsStyling: false,
    });

    if (!result.isConfirmed) return;

    const reason = typeof result.value === "string" ? result.value.trim() : "";
    if (!reason) {
      setError(t("La raison du refus est obligatoire."));
      return;
    }

    setVerifyingPaymentId(currentPaiement.id);
    setError("");
    setPaymentActionMessage("");
    try {
      const { data } = await api.post<Paiement>(
        `/api/paiements/${currentPaiement.id}/reject-cash`,
        { motif_refus: reason },
      );
      setStaffPayments((current) => current.map((payment) =>
        payment.id === data.id ? data : payment,
      ));
      setPaymentActionMessage("Le paiement a été refusé et les personnes concernées ont été notifiées.");
    } catch (caughtError) {
      setError(errorMessage(caughtError, t("Impossible de refuser ce paiement en espèces.")));
    } finally {
      setVerifyingPaymentId(null);
    }
  };

  const openCashTransferForm = (currentPaiement: Paiement) => {
    setTransferPayment(currentPaiement);
    setTransferAmount(String(currentPaiement.montant));
    setTransferReference("");
    setTransferProof(null);
    setError("");
  };

  const closeCashTransferForm = () => {
    setTransferPayment(null);
    setTransferAmount("");
    setTransferReference("");
    setTransferProof(null);
    setError("");
  };

  const submitCashTransfer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!transferPayment) return;
    if (!transferProof) {
      setError(t("Le justificatif du virement est obligatoire."));
      return;
    }

    const formData = new FormData();
    formData.append("virement_montant", transferAmount);
    formData.append("virement_reference", transferReference.trim());
    formData.append("preuve_virement", transferProof);

    setSubmittingTransfer(true);
    setError("");
    setCashCollectionMessage("");
    try {
      const { data } = await api.post<Paiement>(
        `/api/collectes/paiements/${transferPayment.id}/virement`,
        formData,
      );
      setStaffPayments((current) => current.map((payment) =>
        payment.id === data.id ? data : payment,
      ));
      setCashCollectionMessage(
        "Virement enregistré. La responsable financière a été notifiée pour validation.",
      );
      closeCashTransferForm();
    } catch (caughtError) {
      setError(errorMessage(caughtError, t("Impossible d’enregistrer ce virement.")));
    } finally {
      setSubmittingTransfer(false);
    }
  };

  const downloadCashTransferProof = async (currentPaiement: Paiement) => {
    setError("");
    try {
      const { data } = await api.get<Blob>(
        `/api/paiements/${currentPaiement.id}/virement/justificatif`,
        { responseType: "blob" },
      );
      const url = URL.createObjectURL(data);
      const extension = data.type === "application/pdf"
        ? "pdf"
        : data.type.includes("png") ? "png" : "jpg";
      const link = document.createElement("a");
      link.href = url;
      link.download = `virement-${currentPaiement.id}.${extension}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (caughtError) {
      setError(errorMessage(caughtError, t("Impossible de télécharger le justificatif du virement.")));
    }
  };

  const collectCash = async (event: FormEvent<HTMLFormElement>, obligation: Obligation) => {
    event.preventDefault();
    const montant = amount(cashAmounts[obligation.id] ?? cashAvailableAmount(obligation));
    setError("");
    setCashCollectionMessage("");
    setCollectingObligationId(obligation.id);

    try {
      const { data } = await api.post<Paiement>("/api/collectes/paiements", {
        obligation_id: obligation.id,
        montant,
      });
      setCashCollectionMessage(
        `Encaissement de ${formatAmount(data.montant)} enregistré. Déclarez le virement avant 20 h.`,
      );
      setCashAmounts((current) => {
        const next = { ...current };
        delete next[obligation.id];
        return next;
      });
      setCollectorDataVersion((version) => version + 1);
    } catch (caughtError) {
      setError(errorMessage(caughtError, t("Impossible d’enregistrer cet encaissement.")));
    } finally {
      setCollectingObligationId(null);
    }
  };

  const cashAvailableAmount = (obligation: Obligation): number =>
    Math.max(
      0,
      remainingAmount(obligation) - amount(obligation.paiements_en_attente ?? 0),
    );

  if (isFinance || isCollector || isMunicipalManager) {
    const staffTitle = isFinance
      ? "Suivi des paiements"
      : isCollector
        ? "Mes opérations de collecte"
        : "Consultation des transactions";
    const staffDescription = isFinance
      ? "Consultez les références, montants et statuts pour rapprocher les transactions."
      : isCollector
        ? "Consultez uniquement les opérations qui vous sont attribuées."
        : "Consultez les transactions et leurs statuts. La vérification est réservée au responsable financier.";

    return (
      <div className="payment-flow">
        <header className="payment-heading">
          <div>
            <div className="payment-kicker"><Banknote size={15} />  {t("Suivi sécurisé des transactions")}</div>
            <h1>{staffTitle}</h1>
            <p>{staffDescription}</p>
          </div>
        </header>
        {error && <div className="payment-alert" role="alert"><CircleAlert size={18} /> <span>{error}</span></div>}
        {isFinance && paymentActionMessage && (
          <div className="payment-success-note" role="status">
            <CheckCircle2 size={18} />
            <span>{paymentActionMessage}</span>
          </div>
        )}
        {isCollector && cashCollectionMessage && (
          <div className="payment-success-note" role="status">
            <CheckCircle2 size={18} />
            <span>{cashCollectionMessage}</span>
          </div>
        )}
        {isCollector && (
          <section className="payment-card payment-collectable-card">
            <div className="payment-card-heading">
              <div className="payment-heading-icon"><Banknote size={19} /></div>
              <div>
                <h2>{t("Obligations à recouvrer")}</h2>
                <p>{t("Obligations impayées des contribuables dans vos zones affectées.")}</p>
              </div>
            </div>
            {loadingCollectableObligations ? (
              <div className="payment-empty"><LoaderCircle className="payment-spinner" size={18} />  {t("Chargement des obligations…")}</div>
            ) : collectableObligations.length === 0 ? (
              <div className="payment-empty">{t("Aucune obligation impayée dans vos zones affectées.")}</div>
            ) : (
              <div className="payment-collectable-list">
                {collectableObligations.map((obligation) => {
                  const available = cashAvailableAmount(obligation);
                  const taxpayer = obligation.contribuable;
                  const isCollecting = collectingObligationId === obligation.id;

                  return (
                    <article className="payment-collectable-row" key={obligation.id}>
                      <div className="payment-collectable-info">
                        <strong>{taxpayer ? contribuableName(taxpayer) : t("Contribuable")}</strong>
                        <span>{obligation.taxe?.libelle ?? t("Obligation fiscale")}</span>
                        <small>
                          
                          {t("Échéance :")} {obligation.date_echeance ? dateLabel(obligation.date_echeance) : "—"}
                          {taxpayer?.contribuable?.reference ? ` · Réf. ${taxpayer.contribuable.reference}` : ""}
                        </small>
                        <small>
                          
                          {t("Montant dû :")} {formatAmount(obligation.montant_du)}
                          {" · "}{t("Payé :")} {formatAmount(obligation.montant_paye)}
                          {" · "}{t("Reste :")} {formatAmount(remainingAmount(obligation))}
                        </small>
                      </div>
                      <form className="payment-collectable-form" onSubmit={(event) => void collectCash(event, obligation)}>
                        <label className="payment-field">
                          <span>{t("Montant encaissé (Ar)")}</span>
                          <input
                            type="number"
                            min="0.01"
                            max={available}
                            step="0.01"
                            required
                            disabled={available <= 0 || isCollecting}
                            value={cashAmounts[obligation.id] ?? String(available)}
                            onChange={(event) => setCashAmounts((current) => ({
                              ...current,
                              [obligation.id]: event.target.value,
                            }))}
                          />
                          {available <= 0 && (
                            <small>{t("Un paiement en attente réserve actuellement le solde.")}</small>
                          )}
                        </label>
                        <button className="payment-primary-button" type="submit" disabled={available <= 0 || isCollecting}>
                          {isCollecting
                            ? <LoaderCircle className="payment-spinner" size={16} />
                            : <Banknote size={16} />}
                          {t("Encaisser")}
                        </button>
                      </form>
                    </article>
                  );
                })}
              </div>
            )}
            {!loadingCollectableObligations && (
              <PaginationControls
                page={collectableObligationPage}
                hasNextPage={collectableObligationsHaveMore}
                onPageChange={setCollectableObligationPage}
              />
            )}
          </section>
        )}
        <section className="payment-card">
          <div className="payment-card-heading">
            <div className="payment-heading-icon"><Banknote size={19} /></div>
            <div><h2>{t("Historique des transactions")}</h2><p>{staffPayments.length}  {t("opération(s) enregistrée(s)")}</p></div>
          </div>
          {loadingStaffPayments ? (
            null
          ) : (
            <>
              <PageStatistics items={[
                { label: "Paiements affichés", value: staffPayments.length },
                { label: "Réussis", value: staffPayments.filter((item) => item.statut === "succes").length },
                { label: "En attente", value: staffPayments.filter((item) => item.statut === "pending").length },
                { label: "Échoués ou annulés", value: staffPayments.filter((item) => ["echec", "annule"].includes(item.statut)).length },
                { label: "Montant cumulé", value: formatAmount(staffPayments.reduce((total, item) => total + Number(item.montant), 0)) },
              ]} />
              {staffPayments.length === 0 ? (
                <div className="payment-empty">{t("Aucun paiement enregistré.")}</div>
              ) : (
                <div className="payment-table-wrap">
                  <table className="payment-table">
                    <thead>
                      <tr>
                        <th>{t("Contribuable")}</th>
                        <th>{t("Référence")}</th>
                        {(isCollector || isFinance) && <th>{t("Mode")}</th>}
                        <th>{t("Montant")}</th>
                        <th>{t("Statut")}</th>
                        {!isMunicipalManager && <th></th>}
                      </tr>
                    </thead>
                    <tbody>
                      {staffPayments.map((payment) => (
                        <tr key={payment.id}>
                          <td>{payment.obligation?.contribuable ? contribuableName(payment.obligation.contribuable) : "—"}</td>
                          <td>{payment.transaction?.reference_externe ?? payment.recu?.numero_recu ?? payment.virement_reference ?? "—"}</td>
                          {(isCollector || isFinance) && (
                            <td>{payment.moyen === "especes" ? t("Espèces") : "Mobile Money"}</td>
                          )}
                          <td>{formatAmount(payment.montant)}</td>
                          <td>
                            <span className={`payment-status-badge is-${payment.statut}`}>{paymentStatusLabel(payment.statut, payment.moyen, payment.virement_effectue_at, t)}</span>
                            {payment.motif_refus && (
                              <small className="payment-rejection-reason">{t("Motif :")} {payment.motif_refus}</small>
                            )}
                          </td>
                          {!isMunicipalManager && <td>
                            {isFinance && payment.moyen === "especes" && payment.statut === "pending" ? (
                              <div className="payment-decision-actions">
                                {payment.virement_effectue_at ? (
                                  <>
                                    <button
                                      className="payment-verify-button"
                                      onClick={() => void downloadCashTransferProof(payment)}
                                      type="button"
                                    >
                                      <Download size={15} />
                                      {t("Justificatif")}
                                    </button>
                                    <button
                                      className="payment-verify-button"
                                      disabled={verifyingPaymentId === payment.id}
                                      onClick={() => void approveCashPayment(payment)}
                                      type="button"
                                    >
                                      {verifyingPaymentId === payment.id
                                        ? <LoaderCircle className="payment-spinner" size={15} />
                                        : <Check size={15} />}
                                      
                                      {t("Valider")}
                                    </button>
                                  </>
                                ) : (
                                  <small className="payment-transfer-waiting">
                                    {t("En attente du virement")}
                                  </small>
                                )}
                                <button
                                  className="payment-reject-button"
                                  disabled={verifyingPaymentId === payment.id}
                                  onClick={() => void rejectCashPayment(payment)}
                                  type="button"
                                >
                                  <XCircle size={15} />
                                  {t("Refuser")}
                                </button>
                              </div>
                            ) : isCollector && payment.moyen === "especes" && payment.statut === "pending" ? (
                              payment.virement_effectue_at ? (
                                <span className="payment-transfer-waiting">
                                  {t("Virement transmis, en attente de validation")}
                                </span>
                              ) : (
                                <button
                                  className="payment-verify-button"
                                  disabled={verifyingPaymentId === payment.id}
                                  onClick={() => openCashTransferForm(payment)}
                                  type="button"
                                >
                                  <Banknote size={15} />
                                  {t("Virement")}
                                </button>
                              )
                            ) : (
                              <button
                                className="payment-verify-button"
                                disabled={verifyingPaymentId === payment.id}
                                onClick={() => void verifyPayment(payment)}
                                type="button"
                              >
                                {verifyingPaymentId === payment.id
                                  ? <LoaderCircle className="payment-spinner" size={15} />
                                  : <Check size={15} />}
                                {isFinance ? t("Vérifier") : "Actualiser"}
                              </button>
                            )}
                          </td>}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
          {!loadingStaffPayments && (
            <PaginationControls
              page={staffPaymentPage}
              hasNextPage={staffPaymentsHaveMore}
              onPageChange={setStaffPaymentPage}
            />
          )}
        </section>
        {transferPayment && (
          <div
            className="payment-transfer-modal-backdrop"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !submittingTransfer) {
                closeCashTransferForm();
              }
            }}
          >
            <section
              aria-labelledby="cash-transfer-title"
              aria-modal="true"
              className="payment-transfer-modal"
              role="dialog"
            >
              <header>
                <div>
                  <h2 id="cash-transfer-title">{t("Déclarer le virement")}</h2>
                  <p>
                    {transferPayment.obligation?.contribuable
                      ? contribuableName(transferPayment.obligation.contribuable)
                      : t("Contribuable")}
                    {" · "}{t("Encaissement")} {formatAmount(transferPayment.montant)}
                  </p>
                </div>
                <button
                  aria-label={t("Fermer le formulaire")}
                  disabled={submittingTransfer}
                  onClick={closeCashTransferForm}
                  type="button"
                >
                  <XCircle size={19} />
                </button>
              </header>
              <p className="payment-transfer-modal-note">
                
                {t("Déclarez le virement avant 20 h. Le montant viré doit être identique au montant encaissé. Échéance :")} {dateTimeLabel(transferPayment.virement_deadline_at)}.
              </p>
              {error && (
                <div className="payment-alert" role="alert">
                  <CircleAlert size={18} />
                  <span>{error}</span>
                </div>
              )}
              <form className="payment-transfer-form" onSubmit={(event) => void submitCashTransfer(event)}>
                <label className="payment-field">
                  <span>{t("Montant viré (Ar)")}</span>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    disabled={submittingTransfer}
                    value={transferAmount}
                    onChange={(event) => setTransferAmount(event.target.value)}
                  />
                </label>
                <label className="payment-field">
                  <span>{t("Référence bancaire")}</span>
                  <input
                    type="text"
                    maxLength={120}
                    required
                    disabled={submittingTransfer}
                    value={transferReference}
                    onChange={(event) => setTransferReference(event.target.value)}
                  />
                </label>
                <label className="payment-field">
                  <span>{t("Justificatif (photo ou PDF, 5 Mo maximum)")}</span>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf"
                    required
                    disabled={submittingTransfer}
                    onChange={(event) => setTransferProof(event.target.files?.[0] ?? null)}
                  />
                </label>
                <footer>
                  <button
                    className="payment-secondary-button"
                    disabled={submittingTransfer}
                    onClick={closeCashTransferForm}
                    type="button"
                  >
                    
                    {t("Annuler")}
                  </button>
                  <button className="payment-primary-button" disabled={submittingTransfer} type="submit">
                    {submittingTransfer
                      ? <LoaderCircle className="payment-spinner" size={16} />
                      : <Banknote size={16} />}
                    {t("Envoyer le virement")}
                  </button>
                </footer>
              </form>
            </section>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="payment-flow">
      <header className="payment-heading">
        <div>
          <div className="payment-kicker"><Smartphone size={15} />  {t("Paiement numérique sécurisé")}</div>
          <h1>{t("Paiement Mobile Money")}</h1>
          <p>{t("Réglez une taxe ou une redevance et obtenez votre reçu immédiatement.")}</p>
        </div>
      </header>

      {error && (
        <div className="payment-alert" role="alert">
          <CircleAlert size={18} /> <span>{error}</span>
        </div>
      )}

      {step === 1 && (
        <section className="payment-card">
          <div className="payment-card-heading">
            <div className="payment-heading-icon"><UserRound size={19} /></div>
            <div>
              <h2>{isContributor ? t("Mes obligations à payer") : t("Sélectionner un contribuable")}</h2>
              <p>
                {isContributor
                  ? t("Consultez et réglez vos obligations fiscales.")
                  : t("Choisissez les obligations fiscales du contribuable concerné.")}
              </p>
            </div>
          </div>

          {!isContributor && (
            <>
              <label className="payment-search">
                <Search size={18} />
                <input
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setContribuablePage(1);
                  }}
                  placeholder={t("Nom, numéro contribuable ou quartier…")}
                />
              </label>
              {loadingContribuables ? (
                <div className="payment-empty">
                  <LoaderCircle className="payment-spinner" size={18} />  {t("Chargement des contribuables…")}
                </div>
              ) : (
                <div className="payment-contributors">
                  {filteredContribuables.map((contribuable) => (
                    <button className="payment-contributor" key={contribuable.id} onClick={() => void selectContribuable(contribuable)} type="button">
                      <span className="payment-avatar">{contribuableName(contribuable).slice(0, 1).toLocaleUpperCase("fr")}</span>
                      <span className="payment-contributor-info">
                        <strong>{contribuableName(contribuable)}</strong>
                        <small>{contribuable.contribuable?.numero_contribuable ?? contribuable.email ?? t("Contribuable")}</small>
                      </span>
                      <ArrowRight size={18} />
                    </button>
                  ))}
                  {filteredContribuables.length === 0 && (
                    <div className="payment-empty">{t("Aucun contribuable ne correspond à cette recherche.")}</div>
                  )}
                </div>
              )}
              <PaginationControls
                page={contribuablePage}
                hasNextPage={contribuableHasMore}
                onPageChange={setContribuablePage}
              />
            </>
          )}

          {isContributor && loadingContribuables && (
            <div className="payment-empty">
              <LoaderCircle className="payment-spinner" size={18} />  {t("Chargement de votre dossier…")}
            </div>
          )}

          {selectedContribuable && (
            <div className="payment-obligations">
              <div className="payment-card-heading">
                <div>
                  <h2>{t("Obligations fiscales")}</h2>
                  <p>{contribuableName(selectedContribuable)}</p>
                </div>
              </div>

              {loadingObligations ? (
                <div className="payment-empty">
                  <LoaderCircle className="payment-spinner" size={18} />  {t("Chargement des obligations…")}
                </div>
              ) : (
                <div className="payment-contributors">
                  {obligations.map((obligation) => (
                    <button
                      className="payment-contributor"
                      key={obligation.id}
                      onClick={() => void selectObligation(obligation)}
                      type="button"
                    >
                      <span className="payment-avatar"><FileText size={18} /></span>
                      <span className="payment-contributor-info">
                        <strong>{obligation.taxe?.libelle ?? t("Taxe / Redevance")}</strong>
                        <small>{t("Période :")} {dateLabel(obligation.periode_debut)}</small>
                        <small>{t("Reste à payer :")} {formatAmount(remainingAmount(obligation))}</small>
                        <small>{isOverdue(obligation.date_echeance) ? "En retard" : t("À payer")}</small>
                      </span>
                      <ArrowRight size={18} />
                    </button>
                  ))}
                  {obligations.length === 0 && (
                    <div className="payment-empty">
                      
                      {t("Aucune obligation à payer pour ce contribuable.")}
                    </div>
                  )}
                </div>
              )}
              {!loadingObligations && (
                <PaginationControls
                  page={obligationPage}
                  hasNextPage={obligationsHaveMore}
                  onPageChange={setObligationPage}
                />
              )}
            </div>
          )}

          {isContributor && (
            <div className="payment-history">
              <h3>{t("Historique de mes paiements")}</h3>
              <PageStatistics items={[
                { label: "Paiements affichés", value: myPayments.length },
                { label: "Réussis", value: myPayments.filter((item) => item.statut === "succes").length },
                { label: "En attente", value: myPayments.filter((item) => item.statut === "pending").length },
                { label: "Échoués ou annulés", value: myPayments.filter((item) => ["echec", "annule"].includes(item.statut)).length },
                { label: "Montant cumulé", value: formatAmount(myPayments.reduce((total, item) => total + Number(item.montant), 0)) },
              ]} />
              {myPayments.length === 0 ? (
                <p>{t("Aucun paiement enregistré pour le moment.")}</p>
              ) : (
                myPayments.map((payment) => (
                  <div className="payment-history-row" key={payment.id}>
                    <span>
                      <strong>{payment.obligation?.taxe?.libelle ?? t("Taxe / Redevance")}</strong>
                      <small>{payment.transaction?.reference_externe ?? payment.recu?.numero_recu ?? payment.virement_reference ?? "—"}</small>
                      {payment.motif_refus && (
                        <small className="payment-rejection-reason">{t("Motif :")} {payment.motif_refus}</small>
                      )}
                    </span>
                    <span className={`payment-status-badge is-${payment.statut}`}>
                      {paymentStatusLabel(payment.statut, payment.moyen, payment.virement_effectue_at, t)}
                    </span>
                    {payment.recu && (
                      <button className="payment-verify-button" onClick={() => openReceipt(payment)} type="button">
                        <Download size={15} />  {t("Reçu")}
                      </button>
                    )}
                  </div>
                ))
              )}
              <PaginationControls
                page={myPaymentPage}
                hasNextPage={myPaymentsHaveMore}
                onPageChange={setMyPaymentPage}
              />
            </div>
          )}
        </section>
      )}

      {step === 2 && (
        <section className="payment-card">
          <button className="payment-back-link" onClick={() => setStep(1)} type="button">
            <ArrowLeft size={16} /> {isContributor ? t("Retour à mes obligations") : t("Changer de contribuable")}
          </button>
          <div className="payment-card-heading">
            <div className="payment-heading-icon"><Banknote size={19} /></div>
            <div><h2>{t("Détail de l’obligation")}</h2><p>{selectedContribuable ? contribuableName(selectedContribuable) : ""}  {t("· Choisissez une obligation à régler.")}</p></div>
          </div>
          {loadingObligations ? (
            null
          ) : obligations.length === 0 ? (
            <div className="payment-empty">{t("Aucune obligation en attente de paiement pour ce contribuable.")}</div>
          ) : (
            <div className="payment-obligations">
              {obligations.map((obligation) => {
                const remaining = remainingAmount(obligation);
                return (
                  <button className="payment-obligation" key={obligation.id} onClick={() => selectObligation(obligation)} type="button">
                    <span className="payment-obligation-main">
                      <strong>{obligation.taxe?.libelle ?? t("Taxe / Redevance")}</strong>
                      <small>{t("Période ·")} {dateLabel(obligation.periode_debut)}</small>
                      <small className="payment-obligation-stat">
                        
                        {t("Payé")} {formatAmount(obligation.montant_paye)}
                        {" · "}
                        {isOverdue(obligation.date_echeance) ? "En retard" : t("À jour")}
                      </small>
                    </span>
                    <span className="payment-obligation-amount">
                      <small>{t("Reste à payer")}</small>
                      <strong>{formatAmount(remaining)}</strong>
                    </span>
                    <span className="payment-obligation-cta">{t("Payer")} <ArrowRight size={16} /></span>
                  </button>
                );
              })}
            </div>
          )}
          {!loadingObligations && (
            <PaginationControls
              page={obligationPage}
              hasNextPage={obligationsHaveMore}
              onPageChange={setObligationPage}
            />
          )}
        </section>
      )}

      {step === 3 && selectedObligation && (
        <section className="payment-card">
          <button className="payment-back-link" onClick={() => setStep(isContributor ? 1 : 2)} type="button"><ArrowLeft size={16} />  {t("Retour aux obligations")}</button>
          <div className="payment-card-heading">
            <div className="payment-heading-icon"><Smartphone size={19} /></div>
            <div><h2>{t("Informations du paiement")}</h2><p>{t("Choisissez l’opérateur et le numéro de téléphone à débiter.")}</p></div>
          </div>
          <div className="payment-summary">
            <div><span>{t("Taxe / Redevance")}</span><strong>{selectedObligation.taxe?.libelle ?? t("Obligation fiscale")}</strong></div>
            <div><span>{t("Montant dû")}</span><strong>{formatAmount(selectedObligation.montant_du)}</strong></div>
            <div><span>{t("Montant déjà payé")}</span><strong>{formatAmount(selectedObligation.montant_paye)}</strong></div>
            <div><span>{t("Frais de service")}</span><strong>{formatAmount(0)}</strong></div>
            <div className="payment-summary-total"><span>{t("Reste disponible")}</span><strong>{formatAmount(availableToPay)}</strong></div>
          </div>
          <form className="payment-form" onSubmit={submitPayment}>
            <fieldset className="payment-operator-field">
              <legend>{t("Choisir l’opérateur")}</legend>
              <div className="payment-operators">
                {operators.map((item) => (
                  <button
                    aria-label={item.name}
                    className={`payment-operator is-${item.color} ${operateur === item.value ? "is-selected" : ""}`}
                    key={item.value}
                    onClick={() => setOperateur(item.value)}
                    type="button"
                  >
                    <span className="payment-operator-logo-frame">
                      <img alt="" aria-hidden="true" className="payment-operator-logo" src={item.logo} />
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="payment-field">
              <span>{t("Numéro de téléphone Mobile Money")}</span>
              <input autoComplete="tel" inputMode="tel" onChange={(event) => setTelephone(event.target.value)} placeholder="034 12 345 67" required value={telephone} />
              <small>{t("Format accepté : 03X XX XXX XX ou +261 3X XX XXX XX.")}</small>
            </label>
            <label className="payment-field">
              <span>{t("Montant à payer (Ar)")}</span>
              <input
                type="number"
                min="0.01"
                max={allowsPartialPayment ? availableToPay : remainingAmount(selectedObligation)}
                step="0.01"
                onChange={(event) => setAmountToPay(event.target.value)}
                readOnly={!allowsPartialPayment}
                required
                value={amountToPay}
              />
              <small>
                {allowsPartialPayment
                  ? t("Le montant peut être inférieur au solde restant.")
                  : t("Cette taxe doit être réglée en une seule fois.")}
              </small>
            </label>
            {hasPendingPayment && (
              <p className="payment-info-note" role="status">
                
                {t("Un paiement en attente réserve actuellement le solde de cette obligation.")}
              </p>
            )}
            <button
              className="payment-primary-button"
              disabled={
                processing
                || availableToPay <= 0
                || (!allowsPartialPayment && hasPendingPayment)
              }
              type="submit"
            >
              {processing ? <LoaderCircle className="payment-spinner" size={18} /> : <LockKeyhole size={17} />}
              {processing ? t("Création de la transaction…") : `Payer · ${selectedOperator.name}`}
            </button>
          </form>
        </section>
      )}

      {step === 4 && (
        <section className="payment-card payment-processing">
          <div className="payment-phone-animation"><Smartphone size={38} /><span><Clock3 size={19} /></span></div>
          <h2>{t("Transaction en attente")}</h2>
          <p>{t("La demande a été envoyée à l’opérateur. Saisissez votre code PIN à 4 chiffres.")}</p>
          {paiement && <code>{paiement.transaction?.reference_externe ?? paiement.recu?.numero_recu ?? "—"}</code>}
          <form
            className="payment-form"
            onSubmit={(event) => void submitPin(event)}
          >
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
              {processing
                ? <LoaderCircle className="payment-spinner" size={18} />
                : <LockKeyhole size={17} />}
              {processing ? t("Réponse de l’opérateur…") : t("Confirmer le paiement")}
            </button>
            <button
              className="payment-secondary-button"
              disabled={processing}
              onClick={() => void cancelPayment()}
              type="button"
            >
              
              {t("Annuler la transaction")}
            </button>
          </form>
          <div className="payment-mock-note"><Smartphone size={17} /><span>{t("API Mock Mobile Money")}<br /><small>{t("Transaction PENDING")}</small></span></div>
        </section>
      )}

      {step === 5 && result && (
        <section className={`payment-card payment-result is-${result.status}`}>
          <div className="payment-result-icon">
            {result.status === "success" ? <CheckCircle2 size={38} /> : <XCircle size={38} />}
          </div>
          <h2>
            {result.status === "success"
              ? t("Paiement réussi !")
              : result.status === "cancelled"
                ? t("Paiement annulé")
                : t("Paiement échoué")}
          </h2>
          <p>{t(result.message)}</p>
          <div className="payment-result-details">
            <div><span>{t("Montant de la tentative")}</span><strong>{formatAmount(result.montant)}</strong></div>
            <div><span>{t("Référence")}</span><strong>{result.reference}</strong></div>
            <div><span>{t("Opérateur")}</span><strong>{operators.find((item) => item.value === result.operateur)?.name ?? result.operateur}</strong></div>
            {paiement?.reference && <div><span>{t("Code paiement")}</span><strong>{paiement.reference}</strong></div>}
          </div>
          {paidObligation && (
            <div className="payment-tax-stat">
              <div className="payment-tax-stat-heading">
                <span>{t("Suivi de la taxe")}</span>
                <strong>{paidObligation.taxe?.libelle ?? t("Obligation fiscale")}</strong>
              </div>
              <div className="payment-tax-progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                <span style={{ width: `${progress}%` }} />
              </div>
              <div className="payment-tax-stat-values">
                <span>{t("Payé")} <strong>{formatAmount(amountPaid)}</strong></span>
                <span>{t("Reste")} <strong>{formatAmount(amountRemaining)}</strong></span>
              </div>
              <small>
                {amountRemaining === 0
                  ? t("Taxe soldée.")
                  : isOverdue(paidObligation.date_echeance)
                    ? t("Cette taxe est en retard.")
                    : `Paiement réalisé à ${progress} %.`}
              </small>
            </div>
          )}
          {result.status === "success" && result.recu ? (
            <button className="payment-primary-button" onClick={() => setStep(6)} type="button">{t("Voir le reçu")} <ArrowRight size={17} /></button>
          ) : (
            <button className="payment-primary-button" onClick={() => { setResult(null); setPaiement(null); setStep(3); }} type="button">{t("Réessayer le paiement")}</button>
          )}
          <button className="payment-secondary-button" onClick={resetFlow} type="button">{t("Retour à l’accueil")}</button>
        </section>
      )}

      {step === 6 && result?.recu && selectedContribuable && selectedObligation && (
        <section className="payment-receipt">
          <header className="payment-receipt-header">
            <strong className="payment-receipt-brand">COLLECTA</strong>
            <span className="payment-receipt-subtitle">{t("Justificatif de paiement communal")}</span>
            <div className="payment-receipt-divider" />
            <h2>{t("REÇU DE PAIEMENT")}</h2>
            <span className="payment-receipt-original">{t("JUSTIFICATIF DE PAIEMENT")}</span>
          </header>

          <section className="payment-receipt-reference">
            <span>{t("Numéro du reçu")}</span>
            <strong>{result.recu.numero_recu}</strong>
            <span className={`payment-receipt-status${receiptValid ? " is-valid" : ""}`}>
              {receiptStatus}
            </span>
          </section>

          <section className="payment-receipt-amount">
            <span>{t("Montant reçu")}</span>
            <strong>{formatAmount(result.recu.montant)}</strong>
            <small>{t("Émis le")} {issuedDateLabel}</small>
          </section>

          <section className="payment-receipt-section">
            <h3>{t("CONTRIBUABLE")}</h3>
            <ReceiptLine
              label={t("Nom complet")}
              value={receiptTaxpayerProfile?.raison_sociale || contribuableName(selectedContribuable)}
            />
            <ReceiptLine
              label={t("Référence")}
              value={receiptTaxpayerProfile?.reference || receiptTaxpayerProfile?.numero_contribuable}
            />
            {receiptTaxpayerQr && (
              <div className="payment-receipt-qr">
                <span>{t("QR Code du contribuable")}</span>
                <QRCodeSVG value={receiptTaxpayerQr} size={72} level="M" includeMargin />
              </div>
            )}
          </section>

          <section className="payment-receipt-section">
            <h3>{t("DÉTAILS DU PAIEMENT")}</h3>
            <ReceiptLine label={t("Taxe")} value={selectedObligation.taxe?.libelle} />
            <ReceiptLine label={t("Période")} value={receiptPeriod} />
            <ReceiptLine label={t("Moyen de paiement")} value={receiptPaymentMethod} />
            <ReceiptLine label={t("Référence transaction")} value={result.reference} />
            <ReceiptLine
              label={t("Opérateur")}
              value={operators.find((item) => item.value === result.operateur)?.name ?? result.operateur}
            />
            <ReceiptLine label={t("Téléphone")} value={result.numero_telephone} />
            <ReceiptLine
              label={t("Enregistré par")}
              value={[result.paiement.initiateur?.prenom, result.paiement.initiateur?.nom]
                .filter(Boolean)
                .join(" ")}
            />
            <ReceiptLine label={t("Motif d’annulation")} value={result.recu.motif_annulation} />
          </section>

          <footer className="payment-receipt-footer">
            <strong>{t("Merci pour votre paiement.")}</strong>
            <p>{t("Conservez ce reçu comme justificatif de paiement.")}</p>
          </footer>

          <div className="payment-receipt-actions">
            <button className="payment-primary-button" onClick={() => window.print()} type="button">
              <Download size={17} /> {t("Imprimer / télécharger PDF")}
            </button>
            <button className="payment-secondary-button" onClick={resetFlow} type="button">
              {t("Nouveau paiement")}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
