import { useEffect, useState } from "react";
import api from "@/services/api";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

interface Taxe {
    id: number;
    code: string;
    libelle: string;
    description: string | null;
    montant: string;
    periodicite: string;
    date_debut: string;
    date_fin: string | null;
    is_active: boolean;
}

function TaxeList() {
  const { t, language } = useLanguage();
    const [taxes, setTaxes] = useState<Taxe[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchTaxes = async () => {
            try {
                const response = await api.get("/api/taxes");

                setTaxes(response.data);
            } catch (error: any) {
                console.error(error);
                setError(t("Impossible de récupérer les taxes."));
            } finally {
                setLoading(false);
            }
        };

        fetchTaxes();
    }, []);

    if (loading) {
        return null;
    }

    if (error) {
        return <p>{error}</p>;
    }

    return (
        <div>
            <h2>{t("Liste des taxes")}</h2>

            {taxes.length === 0 ? (
                <p>{t("Aucune taxe trouvée.")}</p>
            ) : (
                <table>
                    <thead>
                        <tr>
                            <th>{t("Code")}</th>
                            <th>{t("Libellé")}</th>
                            <th>{t("Montant")}</th>
                            <th>{t("Périodicité")}</th>
                            <th>{t("Date début")}</th>
                            <th>{t("Date fin")}</th>
                            <th>{t("Statut")}</th>
                        </tr>
                    </thead>

                    <tbody>
                        {taxes.map((taxe) => (
                            <tr key={taxe.id}>
                                <td>{taxe.code}</td>
                                <td>{taxe.libelle}</td>
                                <td>{taxe.montant} Ar</td>
                                <td>{taxe.periodicite}</td>
                                <td>
                                    {new Date(
                                        taxe.date_debut
                                    ).toLocaleDateString(localeForLanguage(language))}
                                </td>
                                <td>
                                    {taxe.date_fin
                                        ? new Date(
                                              taxe.date_fin
                                          ).toLocaleDateString(localeForLanguage(language))
                                        : "-"}
                                </td>
                                <td>
                                    {taxe.is_active ? "Active" : "Inactive"}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}

export default TaxeList;