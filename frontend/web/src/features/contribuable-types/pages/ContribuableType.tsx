import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/services/api";
import { confirmAction, notify } from "@/services/alerts";
import PaginationControls from "@/components/ui/PaginationControls";
import PageStatistics from "@/components/ui/PageStatistics";
import { useLanguage } from "@/i18n/LanguageProvider";

interface ContribuableType {
    id: number;
    nom: string;
    description: string | null;
    contribuables_count?: number;
}

export default function ContribuableType() {
  const { t } = useLanguage();
    const navigate = useNavigate();

    const [types, setTypes] = useState<ContribuableType[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [page, setPage] = useState(1);
    const [hasMorePages, setHasMorePages] = useState(false);

    const loadTypes = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/api/contribuables-types", { params: { page } });

            setTypes(response.data.contribuables_types);
            setHasMorePages(response.data.pagination?.has_more_pages === true);
        } catch (err: any) {
            console.error(err);

            if (err.response?.status === 403) {
                setError(
                    t("Vous n'avez pas la permission de consulter les types de contribuables.")
                );
            } else {
                setError(
                    t("Impossible de charger les types de contribuables.")
                );
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadTypes();
    }, [page]);

    const handleDelete = async (id: number) => {
        const confirmation = await confirmAction(
            "Supprimer ce type ?",
            t("Cette action est définitive."),
            "Supprimer",
        );

        if (!confirmation) {
            return;
        }

        try {
            await api.delete(`/api/contribuables-types/${id}`);

            setTypes((previousTypes) =>
                previousTypes.filter((type) => type.id !== id)
            );

            void notify.success(t("Type supprimé"), t("Le type de contribuables a été supprimé."));
        } catch (err: any) {
            console.error(err);

            if (err.response?.status === 409) {
                notify.error(
                    t("Suppression impossible"),
                    err.response.data.message || t("Ce type est utilisé par des contribuables."),
                );
            } else if (err.response?.status === 403) {
                notify.error(t("Accès refusé"), t("Vous n'avez pas la permission de supprimer ce type."));
            } else {
                notify.error(t("Suppression impossible"), t("Une erreur est survenue lors de la suppression."));
            }
        }
    };

    if (loading) {
        return null;
    }

    return (
        <div className="page-container">

            {/* En-tête */}
            <div className="page-header">
                <div>
                    <h1>{t("Types de contribuables")}</h1>
                    <p>
                        
                        {t("Gérez les différentes catégories de contribuables.")}
                    </p>
                </div>

                <button
                    type="button"
                    className="btn-primary"
                    onClick={() =>
                        navigate("/contribuables-types/create")
                    }
                >
                    
                    {t("+ Nouveau type")}
                </button>
            </div>

            {/* Erreur */}
            {error && (
                <div className="alert alert-error">
                    {error}
                </div>
            )}

            {!error && (
                <PageStatistics items={[
                    { label: "Types affichés", value: types.length },
                    { label: "Contribuables associés", value: types.reduce((total, type) => total + (type.contribuables_count ?? 0), 0) },
                    { label: "Types utilisés", value: types.filter((type) => (type.contribuables_count ?? 0) > 0).length },
                    { label: "Types sans contribuable", value: types.filter((type) => (type.contribuables_count ?? 0) === 0).length },
                ]} />
            )}

            {/* Tableau */}
            {!error && (
                <div className="table-container">

                    {types.length === 0 ? (
                        <div className="empty-state">
                            <h3>{t("Aucun type de contribuables")}</h3>
                            <p>
                                
                                {t("Commencez par créer votre premier type.")}
                            </p>

                            <button
                                type="button"
                                className="btn-primary"
                                onClick={() =>
                                    navigate(
                                        "/contribuables-types/create"
                                    )
                                }
                            >
                                
                                {t("Créer un type")}
                            </button>
                        </div>
                    ) : (
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>{t("Nom")}</th>
                                    <th>{t("Description")}</th>
                                    <th>{t("contribuables")}</th>
                                    <th>{t("Actions")}</th>
                                </tr>
                            </thead>

                            <tbody>
                                {types.map((type) => (
                                    <tr key={type.id}>
                                        <td>{type.id}</td>

                                        <td>
                                            <strong>{type.nom}</strong>
                                        </td>

                                        <td>
                                            {type.description ||
                                                t("Aucune description")}
                                        </td>

                                        <td>
                                            {type.contribuables_count ?? 0}
                                        </td>

                                        <td>
                                            <div className="action-buttons">

                                                <button
                                                    type="button"
                                                    className="btn-secondary"
                                                    onClick={() =>
                                                        navigate(
                                                            `/contribuables-types/${type.id}`
                                                        )
                                                    }
                                                >
                                                    
                                                    {t("Voir")}
                                                </button>

                                                <button
                                                    type="button"
                                                    className="btn-secondary"
                                                    onClick={() =>
                                                        navigate(
                                                            `/contribuables-types/${type.id}/edit`
                                                        )
                                                    }
                                                >
                                                    
                                                    {t("Modifier")}
                                                </button>

                                                <button
                                                    type="button"
                                                    className="btn-danger"
                                                    onClick={() =>
                                                        handleDelete(type.id)
                                                    }
                                                >
                                                    
                                                    {t("Supprimer")}
                                                </button>

                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            )}
            <PaginationControls
                page={page}
                hasNextPage={hasMorePages}
                onPageChange={setPage}
            />
        </div>
    );
}