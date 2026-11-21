import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "@/services/api";
import { useLanguage } from "@/i18n/LanguageProvider";

interface ContribuableUser {
    id: number;
    nom: string;
    prenom?: string | null;
    email: string;
    role: string;
    is_active: boolean;

    contribuable?: {
        id: number;
        reference: string;
        raison_sociale?: string | null;
    } | null;
}

const ContribuablePayments: React.FC = () => {
  const { t } = useLanguage();
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [contribuable, setContribuable] =
        useState<ContribuableUser | null>(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        loadContribuable();
    }, [id]);

    const loadContribuable = async () => {
        if (!id) {
            setError(t("Identifiant du contribuable manquant."));
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError("");

            const response = await api.get(
                `/api/contribuables/${id}`
            );

            console.log(
                "Paiements - réponse API :",
                response.data
            );

            if (!response.data.contribuable) {
                setError(t("Contribuable introuvable."));
                return;
            }

            setContribuable(response.data.contribuable);
        } catch (err: any) {
            console.error(
                "Erreur paiements :",
                err.response?.status,
                err.response?.data || err
            );

            if (err.response?.status === 401) {
                setError(
                    t("Votre session a expiré. Veuillez vous reconnecter.")
                );
            } else if (err.response?.status === 404) {
                setError(t("Contribuable introuvable."));
            } else {
                setError(
                    err.response?.data?.message ||
                        t("Impossible de charger les informations du contribuable.")
                );
            }
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="page-container">
                <div className="loading">
                    
                    {t("Chargement...")}
                </div>
            </div>
        );
    }

    if (!contribuable) {
        return (
            <div className="page-container">
                <div className="error-message">
                    {error}
                </div>

                <button
                    type="button"
                    className="btn-secondary"
                    onClick={() =>
                        navigate("/contribuable")
                    }
                >
                    
                    {t("Retour aux contribuables")}
                </button>
            </div>
        );
    }

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <button
                        type="button"
                        className="btn-link"
                        onClick={() =>
                            navigate(
                                `/contribuable/${id}`
                            )
                        }
                    >
                        
                        {t("← Retour au contribuable")}
                    </button>

                    <h1>{t("Historique des paiements")}</h1>

                    <p>
                        {contribuable.nom}{" "}
                        {contribuable.prenom || ""}
                    </p>
                </div>
            </div>

            {/* Informations */}
            <div className="card">
                <div className="card-header">
                    <h2>{t("Informations du contribuable")}</h2>
                </div>

                <div className="info-grid">
                    <div className="info-item">
                        <span>{t("Nom")}</span>
                        <strong>
                            {contribuable.nom}
                        </strong>
                    </div>

                    <div className="info-item">
                        <span>{t("Prénom")}</span>
                        <strong>
                            {contribuable.prenom || "—"}
                        </strong>
                    </div>

                    <div className="info-item">
                        <span>{t("Email")}</span>
                        <strong>
                            {contribuable.email}
                        </strong>
                    </div>

                    <div className="info-item">
                        <span>{t("Référence")}</span>
                        <strong>
                            {contribuable.contribuable
                                ?.reference || "—"}
                        </strong>
                    </div>
                </div>
            </div>

            {/* Paiements */}
            <div className="card">
                <div className="card-header">
                    <div>
                        <h2>{t("Paiements")}</h2>

                        <p>
                            
                            {t("Historique des paiements du contribuable.")}
                        </p>
                    </div>
                </div>

                <div className="empty-state">
                    <h3>{t("Aucun paiement")}</h3>

                    <p>
                        
                        {t("Aucun paiement n'est encore enregistré pour ce contribuable.")}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ContribuablePayments;