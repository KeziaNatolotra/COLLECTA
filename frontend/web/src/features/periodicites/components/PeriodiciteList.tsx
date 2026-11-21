import { useEffect, useState } from "react";
import api from "@/services/api";
import { useLanguage } from "@/i18n/LanguageProvider";

interface Periodicite {
    id: number;
    code: string;
    libelle: string;
    description: string | null;
    duree_jours: number | null;
    is_active: boolean;
}

function PeriodiciteList() {
  const { t } = useLanguage();
    const [periodicites, setPeriodicites] = useState<Periodicite[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchPeriodicites = async () => {
            try {
                const response = await api.get("/api/periodicites");
                setPeriodicites(response.data);
            } catch (error: any) {
                console.error(error);
                setError(t("Impossible de récupérer les périodicités."));
            } finally {
                setLoading(false);
            }
        };

        fetchPeriodicites();
    }, []);

    if (loading) {
        return null;
    }

    if (error) {
        return <p>{error}</p>;
    }

    return (
        <div>
            <h2>{t("Liste des périodicités")}</h2>

            {periodicites.length === 0 ? (
                <p>{t("Aucune périodicité trouvée.")}</p>
            ) : (
                <table>
                    <thead>
                        <tr>
                            <th>{t("Code")}</th>
                            <th>{t("Libellé")}</th>
                            <th>{t("Durée (jours)")}</th>
                            <th>{t("Statut")}</th>
                        </tr>
                    </thead>

                    <tbody>
                        {periodicites.map((p) => (
                            <tr key={p.id}>
                                <td>{p.code}</td>
                                <td>{p.libelle}</td>
                                <td>{p.duree_jours ?? "-"}</td>
                                <td>{p.is_active ? "Active" : "Inactive"}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}

export default PeriodiciteList;