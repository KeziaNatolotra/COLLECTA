import { useEffect, useState } from "react";
import {
    AlertCircle,
    BriefcaseBusiness,
    Building2,
    CalendarDays,
    FileText,
    IdCard,
    KeyRound,
    Mail,
    MapPin,
    MapPinned,
    Phone,
    Save,
    ShieldCheck,
    Store,
    Tag,
    UserRound,
    X,
    Loader2,
} from "lucide-react";
import api from "@/services/api";
import "../pages/contribuableEdit.css";
import { useLanguage } from "@/i18n/LanguageProvider";

interface AddcontribuablesFormProps {
    onSuccess?: () => void;
    onCancel?: () => void;
}

interface ContribuablesType {
    id: number;
    nom: string;
}

interface ReferenceOption {
    id: number;
    nom: string;
}

function AddcontribuablesForm({
    onSuccess,
    onCancel,
}: AddcontribuablesFormProps) {
  const { t } = useLanguage();

    const [formData, setFormData] = useState({
        nom: "",
        prenom: "",
        email: "",
        password: "",
        password_confirmation: "",
        raison_sociale: "",
        cin: "",
        nif: "",
        stat: "",
        telephone: "",
        adresse: "",
        activite: "",
        emplacement: "",
        date_inscription: "",
        statut: "actif",
        contribuables_type_id: "",
        fokontany_id: "",
        zone_id: "",
        marche_id: "",
    });

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const [contribuablesTypes, setContribuablesTypes] = useState<
        ContribuablesType[]
    >([]);
    const [fokontanyOptions, setFokontanyOptions] = useState<ReferenceOption[]>([]);
    const [zoneOptions, setZoneOptions] = useState<ReferenceOption[]>([]);
    const [marcheOptions, setMarcheOptions] = useState<ReferenceOption[]>([]);
    const [loadingOptions, setLoadingOptions] = useState(true);

    const handleChange = (
        e: React.ChangeEvent<
            HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >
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
                nom: formData.nom,

                prenom: formData.prenom || null,

                email: formData.email,

                password: formData.password,

                password_confirmation: formData.password_confirmation,

                raison_sociale: formData.raison_sociale || null,

                cin: formData.cin || null,

                nif: formData.nif || null,

                stat: formData.stat || null,

                telephone: formData.telephone,

                adresse: formData.adresse,

                activite: formData.activite || null,

                emplacement: formData.emplacement || null,

                date_inscription: formData.date_inscription,

                statut: formData.statut,

                contribuables_type_id: Number(
                    formData.contribuables_type_id
                ),

                fokontany_id: formData.fokontany_id
                    ? Number(formData.fokontany_id)
                    : null,

                zone_id: formData.zone_id
                    ? Number(formData.zone_id)
                    : null,

                marche_id: formData.marche_id
                    ? Number(formData.marche_id)
                    : null,
            };

            const response = await api.post(
                "/api/contribuables",
                data
            );

            console.log(
                "Contribuable créé :",
                response.data
            );

            setMessage(
                t("Contribuable créé avec succès.")
            );

            setFormData({
                nom: "",
                prenom: "",
                email: "",
                password: "",
                password_confirmation: "",
                raison_sociale: "",
                cin: "",
                nif: "",
                stat: "",
                telephone: "",
                adresse: "",
                activite: "",
                emplacement: "",
                date_inscription: "",
                statut: "actif",
                contribuables_type_id: "",
                fokontany_id: "",
                zone_id: "",
                marche_id: "",
            });

            if (onSuccess) {
                setTimeout(() => {
                    onSuccess();
                }, 500);
            }

        } catch (error: any) {

            console.error(
                "Erreur création contribuable :",
                error
            );

            if (error.response?.status === 422) {

                const errors =
                    error.response.data?.errors;

                if (errors?.nom) {
                    setError(errors.nom[0]);

                } else if (errors?.email) {
                    setError(errors.email[0]);

                } else if (errors?.password) {
                    setError(errors.password[0]);

                } else if (errors?.password_confirmation) {
                    setError(
                        errors.password_confirmation[0]
                    );

                } else if (errors?.telephone) {
                    setError(errors.telephone[0]);

                } else if (errors?.adresse) {
                    setError(errors.adresse[0]);

                } else if (errors?.date_inscription) {
                    setError(errors.date_inscription[0]);

                } else if (errors?.contribuables_type_id) {
                    setError(
                        errors.contribuables_type_id[0]
                    );

                } else {
                    setError(
                        "Les informations saisies sont invalides."
                    );
                }

            } else {

                setError(
                    error.response?.data?.message ||
                    t("Une erreur est survenue lors de la création.")
                );
            }

        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {

        const fetchOptions = async () => {

            try {
                const [typesResponse, fokontanyResponse, zonesResponse, marchesResponse] =
                    await Promise.all([
                        api.get<ContribuablesType[]>("/api/contribuables-types"),
                        api.get<ReferenceOption[]>("/api/fokontany"),
                        api.get<ReferenceOption[]>("/api/zones"),
                        api.get<ReferenceOption[]>("/api/marches"),
                    ]);

                if (
                    !Array.isArray(typesResponse.data) ||
                    !Array.isArray(fokontanyResponse.data) ||
                    !Array.isArray(zonesResponse.data) ||
                    !Array.isArray(marchesResponse.data)
                ) {
                    throw new Error(t("Les options du formulaire sont invalides."));
                }

                setContribuablesTypes(typesResponse.data);
                setFokontanyOptions(fokontanyResponse.data);
                setZoneOptions(zonesResponse.data);
                setMarcheOptions(marchesResponse.data);

            } catch (caughtError) {

                console.error(
                    "Erreur lors du chargement des options du formulaire :",
                    caughtError
                );

                setError(
                    t("Impossible de récupérer les types, fokontany, zones et marchés.")
                );

            } finally {

                setLoadingOptions(false);
            }
        };

        fetchOptions();

    }, []);

    return (
        <div className="page-container add-contribuable-page">
            <header className="edit-page-header">
                <div className="edit-page-header-main">
                    <div className="edit-page-icon">
                        <Building2 size={22} />
                    </div>
                    <div>
                        <span className="breadcrumb-text">{t("Contribuables")}</span>
                        <h1>{t("Ajouter un contribuable")}</h1>
                        <p>{t("La référence sera générée automatiquement.")}</p>
                    </div>
                </div>
            </header>

            {message && (
                <div className="form-alert form-alert-success" role="status">
                    <ShieldCheck size={19} />
                    <div>
                        <strong>{t("Succès")}</strong>
                        <span>{message}</span>
                    </div>
                </div>
            )}

            {error && (
                <div className="form-alert" role="alert">
                    <AlertCircle size={19} />
                    <div>
                        <strong>{t("Attention")}</strong>
                        <span>{error}</span>
                    </div>
                </div>
            )}

            <form className="contribuable-add-form" onSubmit={handleSubmit}>
                <section className="edit-card">
                    <div className="edit-card-header">
                        <div className="section-icon blue">
                            <UserRound size={19} />
                        </div>
                        <div>
                            <h2>{t("Informations du compte")}</h2>
                            <p>{t("Identifiants de connexion du contribuable.")}</p>
                        </div>
                    </div>
                    <div className="form-grid">
                        <div className="form-group">
                            <label htmlFor="nom">{t("Nom *")}</label>
                            <div className="input-wrapper">
                                <UserRound size={17} />
                                <input
                                    id="nom"
                                    type="text"
                                    name="nom"
                                    value={formData.nom}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="form-group">
                            <label htmlFor="prenom">{t("Prénom")}</label>
                            <div className="input-wrapper">
                                <UserRound size={17} />
                                <input
                                    id="prenom"
                                    type="text"
                                    name="prenom"
                                    value={formData.prenom}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                        <div className="form-group">
                            <label htmlFor="email">{t("Email *")}</label>
                            <div className="input-wrapper">
                                <Mail size={17} />
                                <input
                                    id="email"
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder={t("exemple@email.com")}
                                    required
                                />
                            </div>
                        </div>
                        <div className="form-group">
                            <label htmlFor="password">{t("Mot de passe *")}</label>
                            <div className="input-wrapper">
                                <KeyRound size={17} />
                                <input
                                    id="password"
                                    type="password"
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    minLength={8}
                                    required
                                />
                            </div>
                        </div>
                        <div className="form-group full-width">
                            <label htmlFor="password_confirmation">
                                
                                {t("Confirmer le mot de passe *")}
                            </label>
                            <div className="input-wrapper">
                                <KeyRound size={17} />
                                <input
                                    id="password_confirmation"
                                    type="password"
                                    name="password_confirmation"
                                    value={formData.password_confirmation}
                                    onChange={handleChange}
                                    minLength={8}
                                    required
                                />
                            </div>
                        </div>
                    </div>
                </section>

                <section className="edit-card">
                    <div className="edit-card-header">
                        <div className="section-icon blue">
                            <IdCard size={19} />
                        </div>
                        <div>
                            <h2>{t("Identification")}</h2>
                            <p>{t("Informations principales du contribuable.")}</p>
                        </div>
                    </div>
                    <div className="form-grid">
                        <div className="form-group">
                            <label htmlFor="contribuables-type">
                                
                                {t("Type de contribuable *")}
                            </label>
                            <div className="select-wrapper">
                                <Tag size={17} />
                                <select
                                    id="contribuables-type"
                                    name="contribuables_type_id"
                                    value={formData.contribuables_type_id}
                                    onChange={handleChange}
                                    required
                                    disabled={loadingOptions}
                                >
                                    <option value="">{t("Sélectionner un type")}</option>
                                    {contribuablesTypes.map((type) => (
                                        <option key={type.id} value={type.id}>
                                            {type.nom}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="form-group">
                            <label htmlFor="raison_sociale">{t("Raison sociale")}</label>
                            <div className="input-wrapper">
                                <Building2 size={17} />
                                <input
                                    id="raison_sociale"
                                    type="text"
                                    name="raison_sociale"
                                    value={formData.raison_sociale}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                        <div className="form-group">
                            <label htmlFor="cin">CIN</label>
                            <div className="input-wrapper">
                                <IdCard size={17} />
                                <input
                                    id="cin"
                                    type="text"
                                    name="cin"
                                    value={formData.cin}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                        <div className="form-group">
                            <label htmlFor="nif">NIF</label>
                            <div className="input-wrapper">
                                <FileText size={17} />
                                <input
                                    id="nif"
                                    type="text"
                                    name="nif"
                                    value={formData.nif}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                        <div className="form-group">
                            <label htmlFor="stat">STAT</label>
                            <div className="input-wrapper">
                                <FileText size={17} />
                                <input
                                    id="stat"
                                    type="text"
                                    name="stat"
                                    value={formData.stat}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                        <div className="form-group">
                            <label htmlFor="telephone">{t("Téléphone *")}</label>
                            <div className="input-wrapper">
                                <Phone size={17} />
                                <input
                                    id="telephone"
                                    type="text"
                                    name="telephone"
                                    value={formData.telephone}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                    </div>
                </section>

                <section className="edit-card">
                    <div className="edit-card-header">
                        <div className="section-icon green">
                            <MapPin size={19} />
                        </div>
                        <div>
                            <h2>{t("Localisation")}</h2>
                            <p>{t("Localisation administrative et commerciale.")}</p>
                        </div>
                    </div>
                    <div className="form-grid">
                        <div className="form-group full-width">
                            <label htmlFor="adresse">{t("Adresse *")}</label>
                            <div className="textarea-wrapper">
                                <MapPin size={17} />
                                <textarea
                                    id="adresse"
                                    name="adresse"
                                    value={formData.adresse}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="form-group">
                            <label htmlFor="fokontany">{t("Fokontany")}</label>
                            <div className="select-wrapper">
                                <MapPinned size={17} />
                                <select
                                    id="fokontany"
                                    name="fokontany_id"
                                    value={formData.fokontany_id}
                                    onChange={handleChange}
                                    disabled={loadingOptions}
                                >
                                    <option value="">{t("Sélectionner un fokontany")}</option>
                                    {fokontanyOptions.map((option) => (
                                        <option key={option.id} value={option.id}>
                                            {option.nom}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="form-group">
                            <label htmlFor="zone">{t("Zone")}</label>
                            <div className="select-wrapper">
                                <MapPinned size={17} />
                                <select
                                    id="zone"
                                    name="zone_id"
                                    value={formData.zone_id}
                                    onChange={handleChange}
                                    disabled={loadingOptions}
                                >
                                    <option value="">{t("Sélectionner une zone")}</option>
                                    {zoneOptions.map((option) => (
                                        <option key={option.id} value={option.id}>
                                            {option.nom}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="form-group">
                            <label htmlFor="marche">{t("Marché")}</label>
                            <div className="select-wrapper">
                                <Store size={17} />
                                <select
                                    id="marche"
                                    name="marche_id"
                                    value={formData.marche_id}
                                    onChange={handleChange}
                                    disabled={loadingOptions}
                                >
                                    <option value="">{t("Sélectionner un marché")}</option>
                                    {marcheOptions.map((option) => (
                                        <option key={option.id} value={option.id}>
                                            {option.nom}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="form-group">
                            <label htmlFor="emplacement">{t("Emplacement")}</label>
                            <div className="input-wrapper">
                                <Store size={17} />
                                <input
                                    id="emplacement"
                                    type="text"
                                    name="emplacement"
                                    value={formData.emplacement}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                    </div>
                </section>

                <section className="edit-card">
                    <div className="edit-card-header">
                        <div className="section-icon orange">
                            <BriefcaseBusiness size={19} />
                        </div>
                        <div>
                            <h2>{t("Activité")}</h2>
                            <p>{t("Informations concernant votre activité.")}</p>
                        </div>
                    </div>
                    <div className="form-grid">
                        <div className="form-group full-width">
                            <label htmlFor="activite">{t("Activité")}</label>
                            <div className="input-wrapper">
                                <BriefcaseBusiness size={17} />
                                <input
                                    id="activite"
                                    type="text"
                                    name="activite"
                                    value={formData.activite}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                        <div className="form-group">
                            <label htmlFor="date_inscription">
                                
                                {t("Date d'inscription *")}
                            </label>
                            <div className="input-wrapper">
                                <CalendarDays size={17} />
                                <input
                                    id="date_inscription"
                                    type="date"
                                    name="date_inscription"
                                    value={formData.date_inscription}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>
                        <div className="form-group">
                            <label htmlFor="statut">{t("Statut")}</label>
                            <div className="select-wrapper">
                                <ShieldCheck size={17} />
                                <select
                                    id="statut"
                                    name="statut"
                                    value={formData.statut}
                                    onChange={handleChange}
                                >
                                    <option value="actif">{t("Actif")}</option>
                                    <option value="inactif">{t("Inactif")}</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="form-actions">
                    {onCancel && (
                        <button
                            type="button"
                            className="btn-secondary"
                            onClick={onCancel}
                            disabled={loading}
                        >
                            <X size={17} />
                            
                            {t("Annuler")}
                        </button>
                    )}
                    <button
                        type="submit"
                        className="btn-primary"
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <Loader2 size={17} className="spin-icon" />
                                {t("Enregistrement...")}
                            </>
                        ) : (
                            <>
                                <Save size={17} />
                                
                                {t("Ajouter le contribuable")}
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default AddcontribuablesForm;