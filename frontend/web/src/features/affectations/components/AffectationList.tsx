import { useEffect, useState } from "react";
import api from "@/services/api";
import { useLanguage } from "@/i18n/LanguageProvider";

interface Affectation {
    id: number;
    taxe: { id: number; libelle: string } | null;
    contribuable: { id: number; nom: string; prenom: string | null } | null;
    contribuable_type: { id: number; nom: string } | null;
    zone_id: number | null;
    is_active: boolean;
}

function AffectationList() {
  const { t } = useLanguage();
    const [affectations, setAffectations] = useState<Affectation[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchAffectations = async () => {
            try {
                const response = await api.get("/api/affectations");
                setAffectations(response.data);
            } catch (error: any) {
                console.error(error);
                setError(t("Impossible de récupérer les affectations."));
            } finally {
                setLoading(false);
            }
        };

        fetchAffectations();
    }, []);

    if (loading) {
        return null;
    }

    if (error) {
        return <p>{error}</p>;
    }

    return (
        <div>
            <h2>{t("Liste des affectations")}</h2>

            {affectations.length === 0 ? (
                <p>{t("Aucune affectation trouvée.")}</p>
            ) : (
                <table>
                    <thead>
                        <tr>
                            <th>{t("Taxe")}</th>
                            <th>{t("Contribuable")}</th>
                            <th>{t("Type de contribuable")}</th>
                            <th>{t("Zone")}</th>
                            <th>{t("Statut")}</th>
                        </tr>
                    </thead>

                    <tbody>
                        {affectations.map((a) => (
                            <tr key={a.id}>
                                <td>{a.taxe?.libelle ?? "-"}</td>
                                <td>
                                    {a.contribuable
                                        ? `${a.contribuable.nom} ${a.contribuable.prenom ?? ""}`
                                        : "-"}
                                </td>
                                <td>{a.contribuable_type?.nom ?? "-"}</td>
                                <td>{a.zone_id ?? "-"}</td>
                                <td>{a.is_active ? "Active" : "Inactive"}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}

export default AffectationList;