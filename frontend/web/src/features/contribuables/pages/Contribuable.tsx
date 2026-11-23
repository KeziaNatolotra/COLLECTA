import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import axios from "axios";
import {
  List,
  LoaderCircle,
  Plus,
  Printer,
  QrCode,
} from "lucide-react";
import { Outlet, useLocation, useNavigate, useOutletContext } from "react-router-dom";
import api from "@/services/api";
import { confirmAction, notify } from "@/services/alerts";
import PaginationControls from "@/components/ui/PaginationControls";
import Modal from "@/components/ui/Modal";
import "@/features/users/pages/UserModals.css";
import "./ContribuableModals.css";
import "./ContribuableQR.css";
import TaxpayerQrCard from "@/features/contribuables/components/TaxpayerQrCard";
import { useLanguage } from "@/i18n/LanguageProvider";

/* =========================================================
   INFORMATIONS SUPPLÉMENTAIRES DU CONTRIBUABLE
========================================================= */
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
  [key: string]: unknown;
}

/* =========================================================
   COMPTE USER DU CONTRIBUABLE
========================================================= */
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

interface PendingChangeRequest {
  id: number;
  user_id: number;
  proposed_changes: Partial<ContribuableProfile>;
  created_at: string;
  user: Pick<ContribuableUser, "id" | "nom" | "prenom" | "email"> & {
    contribuable?: ContribuableProfile | null;
  };
}

interface ContribuableType {
  id: number;
  nom: string;
  description?: string | null;
}

interface GeneratedQrCode {
  id: number;
  code: string;
  is_active: boolean;
}

/* =========================================================
   COMPOSANT
========================================================= */
export default function Contribuable() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const outletContext = useOutletContext<{ permissions: string[] }>();
  const canGenerateQrCode = outletContext.permissions.includes("qr.generate");
  const hasLoadedContribuables = useRef(false);

  const [contribuables, setContribuables] = useState<ContribuableUser[]>([]);
  const [currentRole, setCurrentRole] = useState("");
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [processingQrCodeFor, setProcessingQrCodeFor] = useState<number | null>(null);
  const [qrCard, setQrCard] = useState<{
    user: ContribuableUser;
    qrCode: GeneratedQrCode;
  } | null>(null);
  const [canCreateContribuable, setCanCreateContribuable] = useState(false);
  const [canCreateContribuableType, setCanCreateContribuableType] = useState(false);
  const [canViewContribuableTypes, setCanViewContribuableTypes] = useState(false);
  const [showContribuableTypeModal, setShowContribuableTypeModal] = useState(false);
  const [showContribuableTypesModal, setShowContribuableTypesModal] = useState(false);
  const [contribuableTypes, setContribuableTypes] = useState<ContribuableType[]>([]);
  const [loadingContribuableTypes, setLoadingContribuableTypes] = useState(false);
  const [contribuableTypesError, setContribuableTypesError] = useState("");
  const [contribuableTypeName, setContribuableTypeName] = useState("");
  const [contribuableTypeDescription, setContribuableTypeDescription] = useState("");
  const [contribuableTypeError, setContribuableTypeError] = useState("");
  const [creatingContribuableType, setCreatingContribuableType] = useState(false);
  const [pendingChanges, setPendingChanges] = useState<PendingChangeRequest[]>([]);
  const [ownPendingChange, setOwnPendingChange] = useState(false);
  const [contribuableCounts, setContribuableCounts] = useState({
    total: 0,
    active: 0,
    inactive: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("tous");
  const [page, setPage] = useState(1);
  const [hasMorePages, setHasMorePages] = useState(false);

  /* =====================================================
     CHARGER LES CONTRIBUABLES
  ===================================================== */
  const loadContribuables = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const userResponse = await api.get("/api/user");
      const role = userResponse.data?.user?.role || "";
      setCurrentRole(role);
      setCurrentUserId(userResponse.data?.user?.id ?? null);
      const permissions = Array.isArray(userResponse.data?.permissions)
        ? userResponse.data.permissions
        : [];
      setCanCreateContribuable(permissions.includes("contribuables.create"));
      setCanCreateContribuableType(
        permissions.includes("types_contribuables.create"),
      );
      setCanViewContribuableTypes(
        permissions.includes("types_contribuables.view"),
      );

      const response = await api.get("/api/contribuables", { params: { page } });

      setContribuables(response.data.contribuables || []);
      setHasMorePages(response.data.pagination?.has_more_pages === true);
      setContribuableCounts(response.data.counts ?? {
        total: response.data.contribuables?.length ?? 0,
        active: response.data.contribuables?.filter((item: ContribuableUser) => item.is_active).length ?? 0,
        inactive: response.data.contribuables?.filter((item: ContribuableUser) => !item.is_active).length ?? 0,
      });
      setOwnPendingChange(!!response.data.pending_change_request);

      if (role === "responsable_commune") {
        const requestsResponse = await api.get(
          "/api/contribuable-change-requests"
        );
        setPendingChanges(requestsResponse.data.requests || []);
      } else {
        setPendingChanges([]);
      }
    } catch (err: any) {
      console.error("Erreur chargement contribuables :", err);

      if (err.response?.status === 401) {
        setError(t("Votre session a expiré. Veuillez vous reconnecter."));
      } else if (err.response?.status === 403) {
        setError(
          t("Vous n'avez pas la permission de consulter les contribuables.")
        );
      } else {
        setError(t("Impossible de charger les contribuables."));
      }
    } finally {
      setLoading(false);
    }
  }, [page]);

  const closeContribuableTypeModal = () => {
    setShowContribuableTypeModal(false);
    setContribuableTypeName("");
    setContribuableTypeDescription("");
    setContribuableTypeError("");
  };

  const loadContribuableTypes = async () => {
    setLoadingContribuableTypes(true);
    setContribuableTypesError("");

    try {
      const response = await api.get("/api/contribuable-types");
      const types = response.data?.contribuables_types;
      if (!Array.isArray(types)) {
        throw new Error(t("La réponse de l’API des types de contribuables est invalide."));
      }

      setContribuableTypes(types);
    } catch (err: any) {
      const message =
        err.response?.data?.message ||
        err.message ||
        "Impossible de charger la liste des types de contribuables.";
      setContribuableTypesError(message);
      await notify.error(t("Erreur de chargement"), message);
    } finally {
      setLoadingContribuableTypes(false);
    }
  };

  const openContribuableTypesModal = async () => {
    setShowContribuableTypesModal(true);
    await loadContribuableTypes();
  };

  const handleCreateContribuableType = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setCreatingContribuableType(true);
    setContribuableTypeError("");

    try {
      await api.post("/api/contribuables-types", {
        nom: contribuableTypeName.trim(),
        description: contribuableTypeDescription.trim() || null,
      });
      await notify.success(t("Type de contribuable ajouté."));
      closeContribuableTypeModal();
    } catch (err: any) {
      const message =
        err.response?.data?.errors?.nom?.[0] ||
        err.response?.data?.message ||
        "Impossible d'ajouter le type de contribuable.";
      setContribuableTypeError(message);
      await notify.error(t("Échec de l'ajout"), message);
    } finally {
      setCreatingContribuableType(false);
    }
  };

  useEffect(() => {
    const isListRoute =
      location.pathname.replace(/\/+$/, "") === "/contribuable";

    if (!hasLoadedContribuables.current || isListRoute) {
      hasLoadedContribuables.current = true;
      void loadContribuables();
    }
  }, [loadContribuables, location.pathname]);

  const handleReviewChange = async (
    changeRequest: PendingChangeRequest,
    decision: "approve" | "reject"
  ) => {
    const actionLabel = decision === "approve" ? "approuver" : "rejeter";
    if (
      !(await confirmAction(
        `${decision === "approve" ? "Approuver" : "Rejeter"} la modification ?`,
        `Confirmer que vous souhaitez ${actionLabel} cette modification ?`,
        decision === "approve" ? "Approuver" : "Rejeter",
      ))
    ) {
      return;
    }

    try {
      setError("");
      await api.post(
        `/api/contribuable-change-requests/${changeRequest.id}/${decision}`,
        {}
      );
      await loadContribuables();
    } catch (err: any) {
      const message =
        err.response?.data?.message ||
        `Impossible de ${actionLabel} cette demande.`;
      setError(message);
    }
  };

  /* =====================================================
     ACTIVER / DÉSACTIVER LE COMPTE
  ===================================================== */
  const handleToggleStatus = async (user: ContribuableUser) => {
    const action = user.is_active ? "désactiver" : "activer";
    const displayName = getDisplayName(user);
  
    const confirmation = await confirmAction(
      `${action === t("désactiver") ? t("Désactiver") : "Activer"} le compte ?`,
      `Confirmer cette action pour ${displayName} ?`,
      action === t("désactiver") ? t("Désactiver") : "Activer",
    );
  
    if (!confirmation) {
      return;
    }
  
    try {
      setError("");
  
      /*
       * Laravel Sanctum :
       * on récupère d'abord le cookie CSRF.
       */
      await api.get("/sanctum/csrf-cookie", {
        withCredentials: true,
      });
  
      /*
       * Modification du statut du compte.
       */
      const response = await api.patch(
        `/api/contribuables/${user.id}/toggle-status`,
        {},
        {
          withCredentials: true,
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
        }
      );
  
      console.log("Statut modifié :", response.data);
  
      /*
       * Recharge la liste afin que le badge
       * Actif / Inactif soit immédiatement mis à jour.
       */
      await loadContribuables();
  
      void notify.success(
        user.is_active ? t("Compte désactivé") : t("Compte activé"),
        displayName,
      );
    } catch (err: any) {
      console.error(
        "Erreur modification statut :",
        err.response?.data || err
      );
  
      if (err.response?.status === 401) {
        setError(t("Votre session a expiré. Veuillez vous reconnecter."));
        notify.error(t("Session expirée"), t("Veuillez vous reconnecter."));
        return;
      }
  
      if (err.response?.status === 403) {
        setError(
          t("Vous n'avez pas la permission de modifier le statut de ce contribuable.")
        );
        notify.error(
          t("Accès refusé"),
          t("Vous n'avez pas la permission de modifier le statut de ce contribuable."),
        );
        return;
      }
  
      if (err.response?.status === 419) {
        setError(
          t("La session CSRF a expiré. Veuillez actualiser la page puis réessayer.")
        );
        notify.error(
          t("Session de sécurité expirée"),
          t("Actualisez la page puis réessayez."),
        );
        return;
      }
  
      if (err.response?.status === 422) {
        const errors = err.response?.data?.errors;
  
        if (errors) {
          const firstError = Object.values(errors)[0];
  
          if (Array.isArray(firstError)) {
            setError(String(firstError[0]));
          } else {
            setError(String(firstError));
          }
        } else {
          setError(
            err.response?.data?.message ||
              t("Les données envoyées sont invalides.")
          );
        }
  
        return;
      }
  
      setError(
        err.response?.data?.message ||
          t("Une erreur est survenue lors de la modification du statut.")
      );
  
      notify.error(
        t("Modification impossible"),
        err.response?.data?.message ||
          t("Une erreur est survenue lors de la modification du statut."),
      );
    }
  };

  const handleGenerateQrCode = async (user: ContribuableUser) => {
    const profileId = user.contribuable?.id;
    if (!profileId || !canGenerateQrCode) return;

    setProcessingQrCodeFor(user.id);
    setError("");

    try {
      const { data: existingQrCodes } = await api.get<
        { id: number; code: string; is_active: boolean }[]
      >("/api/qr-codes", {
        params: { contribuable_id: profileId },
      });

      if (!Array.isArray(existingQrCodes)) {
        throw new Error(t("Réponse invalide lors du chargement du QR code."));
      }

      const activeQrCode = existingQrCodes.find((item) => item.is_active);
      if (
        activeQrCode &&
        !(await confirmAction(
          "Renouveler le QR code ?",
          t("Le code actuel sera désactivé et remplacé."),
          "Renouveler",
        ))
      ) {
        return;
      }

      const { data: generatedQrCode } = await api.post<GeneratedQrCode>(
        "/api/qr-codes",
        { contribuable_id: profileId },
      );
      setQrCard({ user, qrCode: generatedQrCode });
      void notify.success(
        activeQrCode ? t("QR code renouvelé") : t("QR code généré"),
        t("La carte est prête à être utilisée."),
      );
    } catch (caughtError) {
      const validationErrors = axios.isAxiosError(caughtError)
        ? (caughtError.response?.data?.errors as
            | Record<string, string[]>
            | undefined)
        : undefined;
      const firstValidationError = validationErrors
        ? Object.values(validationErrors)[0]?.[0]
        : undefined;
      const message =
        firstValidationError ??
        (axios.isAxiosError(caughtError)
          ? caughtError.response?.data?.message
          : caughtError instanceof Error
            ? caughtError.message
            : undefined) ??
        "Impossible de générer le QR code du contribuable.";

      setError(message);
      void notify.error(t("Génération impossible"), message);
    } finally {
      setProcessingQrCodeFor(null);
    }
  };

  function getDisplayName(user: ContribuableUser) {
    if (user.contribuable?.raison_sociale) {
      return user.contribuable.raison_sociale;
    }
    return `${user.nom || ""} ${user.prenom || ""}`.trim();
  }

  function getReference(user: ContribuableUser) {
    return user.contribuable?.reference || "—";
  }

  function getType(user: ContribuableUser) {
    return user.contribuable?.contribuable_type?.nom || "Non défini";
  }

  const qrCardName = qrCard
    ? qrCard.user.contribuable?.raison_sociale ??
      `${qrCard.user.prenom ?? ""} ${qrCard.user.nom}`.trim()
    : "";
  const qrCardType =
    qrCard?.user.contribuable?.contribuable_type?.nom ?? "Contribuable";
  const publicQrUrl = qrCard
    ? `${window.location.origin}/qr-public/${encodeURIComponent(qrCard.qrCode.code)}`
    : "";

  /* =====================================================
     FILTRAGE
  ===================================================== */
  const filteredContribuables = contribuables.filter((user) => {
    const searchValue = search.toLowerCase().trim();
    const profile = user.contribuable;

    const searchableValues = [
      user.nom,
      user.prenom,
      user.email,
      profile?.reference,
      profile?.raison_sociale,
      profile?.cin,
      profile?.nif,
      profile?.stat,
      profile?.telephone,
      profile?.adresse,
      profile?.activite,
      profile?.emplacement,
      profile?.contribuable_type?.nom,
    ];

    const matchesSearch =
      searchValue === "" ||
      searchableValues.some((value) =>
        value?.toString().toLowerCase().includes(searchValue)
      );

    const matchesStatus =
      statusFilter === "tous" ||
      (statusFilter === "actifs" && user.is_active === true) ||
      (statusFilter === "inactifs" && user.is_active === false);

    return matchesSearch && matchesStatus;
  });

  const total = contribuableCounts.total;
  const actifs = contribuableCounts.active;
  const inactifs = contribuableCounts.inactive;
  const resultats = filteredContribuables.length;

  return (
    <>
      <style>{`
        .contribuable-page {
  --primary: #2563eb;
  --primary-dark: #1d4ed8;
  --text: #1f2937;
  --text-muted: #6b7280;
  --border: #e5e7eb;
  --danger: #b91c1c;
  --success: #15803d;
  --radius: 8px;
  color: var(--text);
  font-family: inherit;
  font-size: 14px;
  line-height: 1.5;
}

.contribuable-page,
.contribuable-page * {
  box-sizing: border-box;
}

.contribuable-page .content {
  width: 100%;
  max-width: 100%;
  margin: 0 auto;
  padding: 28px 32px 48px;
}

.contribuable-page .page-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 28px;
}

.contribuable-page .page-heading h1 {
  margin: 0;
  font-size: 26px;
  font-weight: 600;
  letter-spacing: -0.02em;
}

.contribuable-page .page-heading p {
  margin: 4px 0 0;
  color: var(--text-muted);
}

.contribuable-page .page-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.contribuable-page .btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 40px;
  padding: 0 16px;
  border: 0;
  border-radius: 6px;
  background: var(--primary);
  color: #fff;
  font: inherit;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
}

.contribuable-page .btn-primary:hover {
  background: var(--primary-dark);
}

.contribuable-page .alert {
  margin-bottom: 16px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: 6px;
}

.contribuable-page .alert-error {
  border-color: #fecaca;
  background: #fef2f2;
  color: var(--danger);
}

.contribuable-page .alert-pending {
  border-color: #fde68a;
  background: #fffbeb;
  color: #92400e;
}

.contribuable-page .review-card,
.contribuable-page .table-card {
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: #fff;
}

.contribuable-page .review-card {
  margin-bottom: 20px;
  padding: 16px;
}

.contribuable-page .review-card h2 {
  margin: 0 0 12px;
  font-size: 16px;
  font-weight: 600;
}

.contribuable-page .review-item {
  padding: 14px 0;
  border-top: 1px solid var(--border);
}

.contribuable-page .review-item:first-of-type {
  padding-top: 0;
  border-top: 0;
}

.contribuable-page .review-item ul {
  margin: 10px 0 14px 20px;
  color: var(--text-muted);
  font-size: 13px;
}

.contribuable-page .stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 20px;
}

.contribuable-page .stat-card {
  padding: 18px 20px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: #fff;
}

.contribuable-page .stat-card-title {
  margin-bottom: 4px;
  color: var(--text-muted);
  font-size: 12px;
}

.contribuable-page .stat-card-value {
  font-size: 24px;
  font-weight: 600;
}

.contribuable-page .filter-card {
  display: flex;
  align-items: flex-end;
  gap: 16px;
  margin-bottom: 20px;
  padding: 18px 20px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: #fff;
}

.contribuable-page .filter-group {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 5px;
  min-width: 180px;
}

.contribuable-page .filter-group label {
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 500;
}

.contribuable-page .filter-group input,
.contribuable-page .filter-group select {
  width: 100%;
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: #fff;
  color: var(--text);
  font: inherit;
}

.contribuable-page .filter-group input:focus,
.contribuable-page .filter-group select:focus {
  border-color: var(--primary);
  outline: 2px solid #dbeafe;
}

.contribuable-page .btn-secondary {
  min-height: 40px;
  padding: 0 14px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: #fff;
  color: var(--text);
  font: inherit;
  cursor: pointer;
  white-space: nowrap;
}

.contribuable-page .btn-secondary:hover {
  background: #f9fafb;
}

.contribuable-page .table-wrapper {
  overflow-x: auto;
}

.contribuable-page table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  text-align: left;
}

.contribuable-page th {
  padding: 14px 18px;
  border-bottom: 1px solid var(--border);
  background: #f9fafb;
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.contribuable-page td {
  padding: 16px 18px;
  border-bottom: 1px solid var(--border);
  vertical-align: middle;
}

.contribuable-page tr:last-child td {
  border-bottom: 0;
}

.contribuable-page tbody tr:hover {
  background: #fafafa;
}

.contribuable-page .ref {
  color: var(--primary);
  font-weight: 600;
}

.contribuable-page .name {
  font-weight: 500;
}

.contribuable-page .email {
  display: block;
  margin-top: 2px;
  color: var(--text-muted);
  font-size: 12px;
}

.contribuable-page .status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: #f3f4f6;
  color: var(--text-muted);
  font-size: 12px;
  white-space: nowrap;
}

.contribuable-page .status.active {
  background: #f0fdf4;
  color: var(--success);
}

.contribuable-page .status::before {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  content: "";
}

.contribuable-page .actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.contribuable-page .btn-sm {
  min-height: 32px;
  padding: 0 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: #fff;
  color: var(--text);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
  white-space: nowrap;
}

.contribuable-page .btn-sm:hover {
  border-color: #bfdbfe;
  background: #eff6ff;
  color: var(--primary);
}

.contribuable-page .btn-sm.danger:hover {
  border-color: #fecaca;
  background: #fef2f2;
  color: var(--danger);
}

.contribuable-page .btn-sm.primary {
  border-color: var(--primary);
  background: var(--primary);
  color: #fff;
}

.contribuable-page .empty-state,
.contribuable-page .loading {
  padding: 56px 20px;
  color: var(--text-muted);
  text-align: center;
}

.contribuable-page .empty-state h3 {
  margin: 0 0 6px;
  color: var(--text);
  font-size: 16px;
  font-weight: 600;
}

.contribuable-page .empty-state p {
  margin-bottom: 16px;
}

@media (max-width: 900px) {
  .contribuable-page .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .contribuable-page .content {
    padding: 20px 16px 32px;
  }

  .contribuable-page .page-heading {
    align-items: flex-start;
    flex-direction: column;
  }

  .contribuable-page .filter-card {
    align-items: stretch;
    flex-direction: column;
  }

  .contribuable-page .filter-group {
    min-width: 0;
  }
}

      `}</style>

      <div className="contribuable-page">
        <div className="content">
          <header className="page-heading">
            <div>
              <h1>{t("Contribuables")}</h1>
              <p>{t("Consultez et gérez les contribuables de la commune.")}</p>
            </div>
            <div className="page-actions">
              {currentRole === "responsable_commune" && canCreateContribuable && (
                <button
                  type="button"
                  className="btn-primary"
                  aria-label={t("Ajouter un contribuable")}
                  onClick={() => navigate("/contribuable/create")}
                >
                  <Plus size={16} aria-hidden="true" />
                  
                  {t("Ajouter un contribuable")}
                </button>
              )}
              {canCreateContribuableType && (
                <button
                  type="button"
                  className="btn-primary"
                  aria-label={t("Ajouter un type de contribuable")}
                  onClick={() => setShowContribuableTypeModal(true)}
                >
                  <Plus size={16} aria-hidden="true" />
                  
                  {t("Ajouter un type de contribuable")}
                </button>
              )}
              {canViewContribuableTypes && (
                <button
                  type="button"
                  className="btn-primary"
                  aria-label={t("Voir la liste des types de contribuables")}
                  onClick={() => void openContribuableTypesModal()}
                >
                  <List size={16} aria-hidden="true" />
                  
                  {t("Voir la liste des types de contribuables")}
                </button>
              )}
            </div>
          </header>

          {loading ? (
            <div className="loading">{t("Chargement des contribuables...")}</div>
          ) : (
            <>                                    

              {/* Erreur */}
              {error && <div className="alert alert-error">{error}</div>}

              {!error && (
                <>
                  {canCreateContribuable && (
                    <section className="review-card">
                      <h2>
                        
                        {t("Modifications à approuver (")}{pendingChanges.length})
                      </h2>
                      {pendingChanges.length === 0 ? (
                        <p>{t("Aucune demande de modification en attente.")}</p>
                      ) : (
                        pendingChanges.map((changeRequest) => {
                          const labels: Record<string, string> = {
                            user_nom: "Nom du compte",
                            user_prenom: "Prénom du compte",
                            user_email: "E-mail du compte",
                            reference: "Référence",
                            raison_sociale: "Raison sociale",
                            cin: "CIN",
                            nif: "NIF",
                            stat: "STAT",
                            telephone: "Téléphone",
                            adresse: "Adresse",
                            fokontany_id: "Fokontany",
                            contribuables_type_id: "Type de contribuable",
                            zone_id: "Zone",
                            marche_id: "Marché",
                            activite: "Activité",
                            emplacement: "Emplacement",
                            date_inscription: "Date d'inscription",
                            statut: "Statut",
                          };

                          return (
                            <article className="review-item" key={changeRequest.id}>
                              <strong>
                                {changeRequest.user.nom}{" "}
                                {changeRequest.user.prenom || ""}
                              </strong>
                              <span className="email">{changeRequest.user.email}</span>
                              <ul>
                                {Object.entries(changeRequest.proposed_changes).map(
                                  ([field, proposedValue]) => {
                                    const currentValue = field.startsWith("user_")
                                      ? changeRequest.user[
                                          field.slice(5) as "nom" | "prenom" | "email"
                                        ]
                                      : changeRequest.user.contribuable?.[field];
                                    const displayValue = (value: unknown) =>
                                      value === null || value === undefined || value === ""
                                        ? "—"
                                        : String(value);

                                    return (
                                      <li key={field}>
                                        <strong>{labels[field] || field}</strong>:{" "}
                                        {displayValue(currentValue)} →{" "}
                                        {displayValue(proposedValue)}
                                      </li>
                                    );
                                  }
                                )}
                              </ul>
                              <div className="actions">
                                <button
                                  type="button"
                                  className="btn-sm primary"
                                  onClick={() =>
                                    handleReviewChange(changeRequest, "approve")
                                  }
                                >
                                  {t("Approuver")}
                                </button>
                                <button
                                  type="button"
                                  className="btn-sm danger"
                                  onClick={() =>
                                    handleReviewChange(changeRequest, "reject")
                                  }
                                >
                                  {t("Rejeter")}
                                </button>
                              </div>
                            </article>
                          );
                        })
                      )}
                    </section>
                  )}
                  {currentRole === "contribuables" && ownPendingChange && (
                    <div className="alert alert-pending">
                      
                      {t("Votre demande de modification est en attente de validation par le responsable de la commune.")}
                    </div>
                  )}

                  {/* Stats */}
                  <div className="stats-grid">
                    <div className="stat-card">
                      <div className="stat-card-title">{t("Total")}</div>
                      <div className="stat-card-value">{total}</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-card-title">{t("Actifs")}</div>
                      <div className="stat-card-value">{actifs}</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-card-title">{t("Inactifs")}</div>
                      <div className="stat-card-value">{inactifs}</div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-card-title">{t("Résultats")}</div>
                      <div className="stat-card-value">{resultats}</div>
                    </div>
                  </div>

                  {/* Filtres */}
                  <div className="filter-card">
                    <div className="filter-group">
                      <label htmlFor="search">{t("Rechercher")}</label>
                      <input
                        id="search"
                        type="text"
                        placeholder={t("Nom, référence, CIN, NIF, téléphone...")}
                        value={search}
                        onChange={(e) => {
                          setSearch(e.target.value);
                          setPage(1);
                        }}
                      />
                    </div>

                    <div className="filter-group">
                      <label htmlFor="status">{t("Statut")}</label>
                      <select
                        id="status"
                        value={statusFilter}
                        onChange={(e) => {
                          setStatusFilter(e.target.value);
                          setPage(1);
                        }}
                      >
                        <option value="tous">{t("Tous")}</option>
                        <option value="actifs">{t("Actifs")}</option>
                        <option value="inactifs">{t("Inactifs")}</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        setSearch("");
                        setStatusFilter("tous");
                        setPage(1);
                      }}
                    >
                      
                      {t("Réinitialiser")}
                    </button>
                  </div>

                  {/* Tableau */}
                  <div className="table-card">
                    <div className="table-wrapper">
                      {filteredContribuables.length === 0 ? (
                        <div className="empty-state">
                          <h3>{t("Aucun contribuable trouvé")}</h3>
                          <p>
                            {search || statusFilter !== "tous"
                              ? t("Aucun contribuable ne correspond aux critères sélectionnés.")
                              : t("Aucun contribuable n'est encore enregistré dans la commune.")}
                          </p>

                        </div>
                      ) : (
                        <table>
                          <thead>
                            <tr>
                              <th>{t("Référence")}</th>
                              <th>{t("Contribuable")}</th>
                              <th>{t("Type")}</th>
                              <th>CIN / NIF</th>
                              <th>{t("Téléphone")}</th>
                              <th>{t("Statut")}</th>
                              <th>{t("Actions")}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredContribuables.map((user) => {
                              const profile = user.contribuable;

                              return (
                                <tr key={user.id}>
                                  <td>
                                    <span className="ref">
                                      {getReference(user)}
                                    </span>
                                  </td>

                                  <td>
                                    <div className="name">
                                      {getDisplayName(user)}
                                    </div>
                                    <span className="email">{user.email}</span>
                                  </td>

                                  <td>{getType(user)}</td>

                                  <td>
                                    {profile?.cin && (
                                      <div>
                                        <small>CIN :</small> {profile.cin}
                                      </div>
                                    )}
                                    {profile?.nif && (
                                      <div>
                                        <small>NIF :</small> {profile.nif}
                                      </div>
                                    )}
                                    {!profile?.cin && !profile?.nif && "—"}
                                  </td>

                                  <td>{profile?.telephone || "—"}</td>

                                  <td>
                                    <span
                                      className={`status ${
                                        user.is_active ? "active" : "inactive"
                                      }`}
                                    >
                                      {user.is_active ? t("Actif") : t("Inactif")}
                                    </span>
                                  </td>

                                  <td>
                                    <div className="actions">
                                      <button
                                        type="button"
                                        className="btn-sm"
                                        onClick={() =>
                                          navigate(`/contribuable/${user.id}`)
                                        }
                                      >
                                        
                                        {t("Voir")}
                                      </button>

                                      {canGenerateQrCode && user.contribuable && (
                                        <button
                                          type="button"
                                          className="btn-sm"
                                          disabled={processingQrCodeFor !== null}
                                          aria-label={`Gérer le QR code de ${getDisplayName(user)}`}
                                          onClick={() => void handleGenerateQrCode(user)}
                                        >
                                          <QrCode size={14} aria-hidden="true" />
                                          {processingQrCodeFor === user.id
                                            ? t("Génération…")
                                            : t("Générer QR")}
                                        </button>
                                      )}

                                      {(currentRole === "responsable_commune" ||
                                        (currentRole === "contribuables" &&
                                          currentUserId === user.id &&
                                          !!user.contribuable)) && (
                                        <button
                                          type="button"
                                          className="btn-sm"
                                          onClick={() =>
                                            navigate(
                                              `/contribuable/${user.id}/edit`
                                            )
                                          }
                                        >
                                          {currentRole === "responsable_commune"
                                            ? t("Modifier")
                                            : "Proposer une modification"}
                                        </button>
                                      )}

                                      {currentRole === "responsable_commune" && (
                                      <button
                                        type="button"
                                        className={`btn-sm ${
                                          user.is_active ? "danger" : ""
                                        }`}
                                        onClick={() =>
                                          handleToggleStatus(user)
                                        }
                                      >
                                        {user.is_active
                                          ? t("Désactiver")
                                          : "Activer"}
                                      </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>
                  <PaginationControls
                    page={page}
                    hasNextPage={hasMorePages}
                    onPageChange={setPage}
                  />
                </>
              )}
            </>
          )}
        </div>
      </div>
      <Modal
        open={qrCard !== null}
        title={t("Carte fiscale avec QR code")}
        className="user-modal-panel contribuable-modal-panel taxpayer-qr-modal"
        onClose={() => setQrCard(null)}
      >
        {qrCard && (
          <main className="taxpayer-qr-page taxpayer-qr-modal-content">
            <header className="taxpayer-qr-header">
              <span className="taxpayer-qr-kicker">
                <QrCode size={16} aria-hidden="true" />  {t("Carte contribuable")}
              </span>
              <div className="taxpayer-qr-header-actions">
                <button
                  className="taxpayer-qr-regenerate"
                  disabled={processingQrCodeFor !== null}
                  onClick={() => void handleGenerateQrCode(qrCard.user)}
                  type="button"
                >
                  {processingQrCodeFor === qrCard.user.id ? (
                    <LoaderCircle
                      className="taxpayer-qr-spinner"
                      size={16}
                      aria-hidden="true"
                    />
                  ) : (
                    <QrCode size={16} aria-hidden="true" />
                  )}
                  {processingQrCodeFor === qrCard.user.id
                    ? t("Régénération…")
                    : "Renouveler le QR"}
                </button>
                <button
                  className="taxpayer-qr-print"
                  onClick={() => window.print()}
                  type="button"
                >
                  <Printer size={17} aria-hidden="true" />  {t("Imprimer la carte")}
                </button>
              </div>
            </header>
            <TaxpayerQrCard
              name={qrCardName}
              type={qrCardType}
              reference={qrCard.user.contribuable?.reference}
              qrUrl={publicQrUrl}
              showRotationNote
            />
          </main>
        )}
      </Modal>
      <Modal
        open={showContribuableTypeModal}
        title={t("Ajouter un type de contribuable")}
        className="user-modal-panel contribuable-modal-panel contribuable-create-modal"
        onClose={closeContribuableTypeModal}
      >
        <div className="contribuable-modal-content">
          <p className="user-modal-description">
            
            {t("Renseignez le nom et la description du nouveau type.")}
          </p>
          <form onSubmit={handleCreateContribuableType}>
            <div>
              <label htmlFor="contribuable-type-name">{t("Nom")}</label>
              <input
                id="contribuable-type-name"
                name="nom"
                type="text"
                value={contribuableTypeName}
                onChange={(event) => setContribuableTypeName(event.target.value)}
                maxLength={255}
                required
              />
            </div>
            <div>
              <label htmlFor="contribuable-type-description">{t("Description")}</label>
              <textarea
                id="contribuable-type-description"
                name="description"
                value={contribuableTypeDescription}
                onChange={(event) =>
                  setContribuableTypeDescription(event.target.value)
                }
              />
            </div>
            {contribuableTypeError && (
              <p className="form-error" role="alert">
                {contribuableTypeError}
              </p>
            )}
            <div>
              <button
                type="button"
                onClick={closeContribuableTypeModal}
                disabled={creatingContribuableType}
              >
                
                {t("Annuler")}
              </button>
              <button type="submit" disabled={creatingContribuableType}>
                {creatingContribuableType ? "Ajout..." : t("Ajouter le type")}
              </button>
            </div>
          </form>
        </div>
      </Modal>
      <Modal
        open={showContribuableTypesModal}
        title="Types de contribuables"
        className="user-modal-panel contribuable-modal-panel contribuable-types-list-modal"
        onClose={() => setShowContribuableTypesModal(false)}
      >
        <div className="contribuable-modal-content contribuable-types-list-content">
          {loadingContribuableTypes ? (
            <div className="contribuable-types-list-state" role="status">
              <span className="contribuable-types-list-spinner" aria-hidden="true" />
              
              {t("Chargement des types de contribuables...")}
            </div>
          ) : contribuableTypesError ? (
            <p className="contribuable-types-list-error" role="alert">
              {contribuableTypesError}
            </p>
          ) : contribuableTypes.length === 0 ? (
            <div className="contribuable-types-list-empty">
              <span className="contribuable-types-list-empty-icon">
                <List size={24} aria-hidden="true" />
              </span>
              <h3>{t("Aucun type enregistré")}</h3>
              <p>{t("Les types de contribuables ajoutés apparaîtront ici.")}</p>
            </div>
          ) : (
            <>
              <div className="contribuable-types-list-summary">
                <div>
                  <h3>{t("Référentiel des types")}</h3>
                  <p>{t("Catégories de contribuables enregistrées dans la commune.")}</p>
                </div>
                <span className="contribuable-types-list-count">
                  {contribuableTypes.length}{" "}
                  {contribuableTypes.length === 1 ? t("type") : "types"}
                </span>
              </div>
              <div className="table-wrapper contribuable-types-list-table-wrapper">
                <table className="contribuable-types-list-table">
                  <thead>
                    <tr>
                      <th scope="col">{t("Nom")}</th>
                      <th scope="col">{t("Description")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contribuableTypes.map((type) => (
                      <tr key={type.id}>
                        <td>
                          <span className="contribuable-types-list-name">
                            {type.nom}
                          </span>
                        </td>
                        <td>{type.description || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </Modal>
      <Outlet context={outletContext} />
    </>
  );
}