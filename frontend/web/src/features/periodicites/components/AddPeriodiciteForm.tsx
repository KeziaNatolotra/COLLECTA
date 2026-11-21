import { useState } from "react";
import api from "@/services/api";
import { useLanguage } from "@/i18n/LanguageProvider";

interface AddPeriodiciteFormProps {
    onSuccess?: () => void;
    onCancel?: () => void;
}

function AddPeriodiciteForm({ onSuccess, onCancel }: AddPeriodiciteFormProps) {
  const { t } = useLanguage();
    const [formData, setFormData] = useState({
        code: "",
        libelle: "",
        description: "",
        duree_jours: "",
    });

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        setMessage("");
        setError("");
        setLoading(true);

        try {
            const data = {
                code: formData.code,
                libelle: formData.libelle,
                description: formData.description || null,
                duree_jours: formData.duree_jours
                    ? Number(formData.duree_jours)
                    : null,
            };

            await api.post("/api/periodicites", data);

            setMessage(t("Périodicité créée avec succès."));

            setFormData({
                code: "",
                libelle: "",
                description: "",
                duree_jours: "",
            });

            if (onSuccess) {
                setTimeout(() => {
                    onSuccess();
                }, 500);
            }
        } catch (error: any) {
            console.error(error);

            if (error.response?.status === 422) {
                const errors = error.response.data?.errors;

                if (errors?.code) {
                    setError(errors.code[0]);
                } else {
                    setError(t("Les informations saisies sont invalides."));
                }
            } else {
                setError(t("Une erreur est survenue lors de la création."));
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <h2>{t("Ajouter une périodicité")}</h2>

            {message && <p>{message}</p>}
            {error && <p>{error}</p>}

            <form onSubmit={handleSubmit}>
                <div>
                    <label>{t("Code")}</label>
                    <input
                        type="text"
                        name="code"
                        value={formData.code}
                        onChange={handleChange}
                        placeholder={t("Ex : bimensuelle")}
                        required
                    />
                </div>

                <div>
                    <label>{t("Libellé")}</label>
                    <input
                        type="text"
                        name="libelle"
                        value={formData.libelle}
                        onChange={handleChange}
                        required
                    />
                </div>

                <div>
                    <label>{t("Description")}</label>
                    <textarea
                        name="description"
                        value={formData.description}
                        onChange={handleChange}
                    />
                </div>

                <div>
                    <label>{t("Durée (jours, optionnel)")}</label>
                    <input
                        type="number"
                        name="duree_jours"
                        value={formData.duree_jours}
                        onChange={handleChange}
                        min="1"
                    />
                </div>

                <div>
                    <button type="submit" disabled={loading}>
                        {loading ? t("Enregistrement...") : t("Ajouter la périodicité")}
                    </button>

                    {onCancel && (
                        <button type="button" onClick={onCancel} disabled={loading}>
                            
                            {t("Annuler")}
                        </button>
                    )}
                </div>
            </form>
        </div>
    );
}

export default AddPeriodiciteForm;