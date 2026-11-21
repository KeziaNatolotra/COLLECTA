import { useEffect, useState } from "react";
import api from "@/services/api";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface Contribuable {
    id: number;
    reference: string;
    nom: string;
    prenom: string | null;
    raison_sociale: string | null;
    cin: string | null;
    nif: string | null;
    stat: string | null;
    telephone: string;
    adresse: string;
    activite: string | null;
    emplacement: string | null;
    date_inscription: string;
    statut: "actif" | "inactif";
    created_at: string;
}

function ContribuableList() {
  const { t, language } = useLanguage();
    const [contribuables, setContribuables] = useState<Contribuable[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchcontribuables = async () => {
            try {
                const response = await api.get("/api/contribuables");

                setContribuables(response.data.contribuables);
            } catch (error: any) {
                console.error(error);
                setError(t("Impossible de récupérer les contribuables."));
            } finally {
                setLoading(false);
            }
        };

        fetchcontribuables();
    }, []);

    if (loading) {
        return null;
    }

    if (error) {
        return <p>{error}</p>;
    }

    return (
        <div>
            <h2>{t("Liste des contribuables")}</h2>

            {contribuables.length === 0 ? (
                <p>{t("Aucun contribuables trouvé.")}</p>
            ) : (
                <table>
                    <thead>
                        <tr>
                            <th>{t("Référence")}</th>
                            <th>{t("Nom")}</th>
                            <th>{t("Prénom")}</th>
                            <th>{t("Raison sociale")}</th>
                            <th>CIN</th>
                            <th>NIF</th>
                            <th>{t("Téléphone")}</th>
                            <th>{t("Activité")}</th>
                            <th>{t("Statut")}</th>
                            <th>{t("Date d'inscription")}</th>
                        </tr>
                    </thead>

                    <tbody>
                        {contribuables.map((contribuables) => (
                            <tr key={contribuables.id}>
                                <td>{contribuables.reference}</td>
                                <td>{contribuables.nom}</td>
                                <td>{contribuables.prenom ?? "-"}</td>
                                <td>{contribuables.raison_sociale ?? "-"}</td>
                                <td>{contribuables.cin ?? "-"}</td>
                                <td>{contribuables.nif ?? "-"}</td>
                                <td>{contribuables.telephone}</td>
                                <td>{contribuables.activite ?? "-"}</td>
                                <td>
                                    {contribuables.statut === "actif"
                                        ? t("Actif")
                                        : t("Inactif")}
                                </td>
                                <td>
                                    {new Date(
                                        contribuables.date_inscription
                                    ).toLocaleDateString(localeForLanguage(language))}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}

export default ContribuableList;