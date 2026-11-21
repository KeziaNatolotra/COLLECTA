import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Building2,
  Phone,
  MapPin,
  BriefcaseBusiness,
  CalendarDays,
  ShieldCheck,
  Save,
  X,
  AlertCircle,
  Mail,
  IdCard,
  Loader2,
  MapPinned,
  Store,
  FileText,
  Tag,
} from "lucide-react";

import api from "@/services/api";
import { notify } from "@/services/alerts";
import Modal from "@/components/ui/Modal";

import "./ContribuableEdit.css";
import { useLanguage } from "@/i18n/LanguageProvider";

/* =========================================================
   TYPES
   ========================================================= */

interface ContribuableType {
  id: number;
  nom: string;
  description?: string | null;
}

interface Fokontany {
  id: number;
  nom: string;
}

interface Zone {
  id: number;
  nom: string;
}

interface Marche {
  id: number;
  nom: string;
}

interface Contribuable {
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
  surface?: number | string | null;
  nombre_unites?: number | null;
  date_inscription?: string | null;
  statut?: string | null;

  contribuableType?: ContribuableType | null;
  fokontany?: Fokontany | null;
  zone?: Zone | null;
  marche?: Marche | null;
}

interface User {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  role: string;
  is_active?: boolean;
  contribuable?: Contribuable | null;
}

interface FormData {
  raison_sociale: string;
  cin: string;
  nif: string;
  stat: string;
  telephone: string;
  adresse: string;
  fokontany_id: string;
  contribuables_type_id: string;
  zone_id: string;
  marche_id: string;
  activite: string;
  emplacement: string;
  surface: string;
  nombre_unites: string;
  date_inscription: string;
  statut: string;
}

/* =========================================================
   FORMULAIRE INITIAL
   ========================================================= */

const initialForm: FormData = {
  raison_sociale: "",
  cin: "",
  nif: "",
  stat: "",
  telephone: "",
  adresse: "",
  fokontany_id: "",
  contribuables_type_id: "",
  zone_id: "",
  marche_id: "",
  activite: "",
  emplacement: "",
  surface: "",
  nombre_unites: "",
  date_inscription: "",
  statut: "actif",
};

/* =========================================================
   UTILITAIRES
   ========================================================= */

const formatDateForInput = (
  date: string | null | undefined
): string => {
  if (!date) {
    return "";
  }

  /*
   * Laravel peut renvoyer :
   * 2026-09-26
   * 2026-09-26T00:00:00.000000Z
   * etc.
   *
   * Pour input type="date", on conserve uniquement YYYY-MM-DD.
   */
  return String(date).substring(0, 10);
};

const getInitials = (
  prenom?: string,
  nom?: string
): string => {
  const first = prenom?.trim()?.charAt(0) ?? "";
  const last = nom?.trim()?.charAt(0) ?? "";

  return `${first}${last}`.toUpperCase() || "C";
};

/* =========================================================
   COMPOSANT
   ========================================================= */

const ContribuableEdit: React.FC = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const closeModal = () => navigate("/contribuable");

  /* =======================================================
     STATES
     ======================================================= */

  const [user, setUser] = useState<User | null>(null);

  const [profile, setProfile] =
    useState<Contribuable | null>(null);

  const [types, setTypes] = useState<ContribuableType[]>([]);
  const [fokontanys, setFokontanys] = useState<Fokontany[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [marches, setMarches] = useState<Marche[]>([]);

  const [form, setForm] =
    useState<FormData>(initialForm);

  const [loading, setLoading] =
    useState<boolean>(true);

  const [saving, setSaving] =
    useState<boolean>(false);

  const [error, setError] =
    useState<string>("");

  /* =======================================================
     CHARGEMENT DES DONNÉES
     ======================================================= */

  useEffect(() => {
    const loadData = async () => {
      if (!id) {
        setError(t("Identifiant du contribuable manquant."));
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const [
          profileResponse,
          fokontanyResponse,
          zoneResponse,
          marcheResponse,
          typeResponse,
        ] = await Promise.all([
          api.get(`/api/contribuables/${id}`),
          api.get("/api/fokontany"),
          api.get("/api/zones"),
          api.get("/api/marches"),
          api.get("/api/contribuables-types"),
        ]);

        /* =================================================
           UTILISATEUR CONNECTÉ
           ================================================= */

        const userData: User | null =
          profileResponse.data?.contribuable ?? null;

        setUser(userData);

        /* =================================================
           PROFIL CONTRIBUABLE

           IMPORTANT :
           Le backend peut retourner :

           {
             user: {
               contribuable: {...}
             },
             contribuable: {...}
           }

           On accepte les deux formes.
           ================================================= */

        const profileData: Contribuable | null =
          userData?.contribuable ?? null;

        setProfile(profileData);

        /* =================================================
           INITIALISATION DU FORMULAIRE

           SI LE PROFIL EXISTE
           ================================================= */

        if (profileData) {
          setForm({
            raison_sociale:
              profileData.raison_sociale ?? "",

            cin:
              profileData.cin ?? "",

            nif:
              profileData.nif ?? "",

            stat:
              profileData.stat ?? "",

            telephone:
              profileData.telephone ?? "",

            adresse:
              profileData.adresse ?? "",

            fokontany_id:
              profileData.fokontany_id != null
                ? String(profileData.fokontany_id)
                : "",

            contribuables_type_id:
              profileData.contribuables_type_id != null
                ? String(profileData.contribuables_type_id)
                : "",

            zone_id:
              profileData.zone_id != null
                ? String(profileData.zone_id)
                : "",

            marche_id:
              profileData.marche_id != null
                ? String(profileData.marche_id)
                : "",

            activite:
              profileData.activite ?? "",

            emplacement:
              profileData.emplacement ?? "",

            surface:
              profileData.surface != null
                ? String(profileData.surface)
                : "",

            nombre_unites:
              profileData.nombre_unites != null
                ? String(profileData.nombre_unites)
                : "",

            date_inscription:
              formatDateForInput(
                profileData.date_inscription
              ),

            statut:
              profileData.statut ?? "actif",
          });
        } else {
          /*
           * IMPORTANT :
           * L'utilisateur peut avoir le rôle
           * "contribuable" mais ne pas encore avoir
           * de ligne dans la table contribuables.
           *
           * Dans ce cas, on affiche un formulaire vide.
           * Le backend créera ensuite le profil.
           */
          setForm(initialForm);
        }

        /* =================================================
           FOKONTANYS
           ================================================= */

        const fokontanyData =
          fokontanyResponse.data?.fokontanys ??
          fokontanyResponse.data?.data ??
          fokontanyResponse.data ??
          [];

        setFokontanys(
          Array.isArray(fokontanyData)
            ? fokontanyData
            : []
        );

        /* =================================================
           ZONES
           ================================================= */

        const zoneData =
          zoneResponse.data?.zones ??
          zoneResponse.data?.data ??
          zoneResponse.data ??
          [];

        setZones(
          Array.isArray(zoneData)
            ? zoneData
            : []
        );

        /* =================================================
           MARCHÉS
           ================================================= */

        const marcheData =
          marcheResponse.data?.marches ??
          marcheResponse.data?.data ??
          marcheResponse.data ??
          [];

        setMarches(
          Array.isArray(marcheData)
            ? marcheData
            : []
        );

        /* =================================================
           TYPES CONTRIBUABLE
           ================================================= */

        const typeData =
          typeResponse.data?.contribuables_types ??
          typeResponse.data?.types ??
          typeResponse.data?.data ??
          typeResponse.data ??
          [];

        setTypes(
          Array.isArray(typeData)
            ? typeData
            : []
        );
      } catch (err: any) {
        console.error(
          "Erreur chargement profil contribuable :",
          err
        );

        setError(
          err?.response?.data?.message ??
            t("Impossible de charger les informations du contribuable.")
        );
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id]);

  /* =======================================================
     MODIFICATION CHAMPS
     ======================================================= */

  const handleChange = (
    event:
      | React.ChangeEvent<HTMLInputElement>
      | React.ChangeEvent<HTMLSelectElement>
      | React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    /*
     * Supprimer le message d'erreur pendant
     * la modification.
     */
    if (error) {
      setError("");
    }
  };

  /* =======================================================
     VALIDATION
     ======================================================= */

  const validateForm = (): boolean => {
    if (!form.contribuables_type_id) {
      setError(
        t("Veuillez sélectionner un type de contribuable.")
      );

      return false;
    }

    return true;
  };

  /* =======================================================
     ENREGISTREMENT
     ======================================================= */

  const handleSubmit = async (
    event: React.FormEvent
  ) => {
    event.preventDefault();

    if (saving) {
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        raison_sociale:
          form.raison_sociale.trim() || null,

        cin:
          form.cin.trim() || null,

        nif:
          form.nif.trim() || null,

        stat:
          form.stat.trim() || null,

        telephone:
          form.telephone.trim() || null,

        adresse:
          form.adresse.trim() || null,

        fokontany_id:
          form.fokontany_id
            ? Number(form.fokontany_id)
            : null,

        contribuables_type_id:
          form.contribuables_type_id
            ? Number(form.contribuables_type_id)
            : null,

        zone_id:
          form.zone_id
            ? Number(form.zone_id)
            : null,

        marche_id:
          form.marche_id
            ? Number(form.marche_id)
            : null,

        activite:
          form.activite.trim() || null,

        emplacement:
          form.emplacement.trim() || null,

        surface:
          form.surface !== "" ? Number(form.surface) : null,

        nombre_unites:
          form.nombre_unites !== "" ? Number(form.nombre_unites) : null,

        date_inscription:
          form.date_inscription || null,

        statut:
          form.statut || "actif",
      };

      const response = await api.put(
        `/api/contribuables/${id}`,
        payload
      );

      if (response.data?.pending_approval) {
        void notify.info(
          t("Demande envoyée"),
          response.data.message ||
            t("Votre demande de modification a été envoyée pour approbation.")
        );
        closeModal();
        return;
      }

      /* =================================================
         RÉCUPÉRER LE PROFIL APRÈS ENREGISTREMENT
         ================================================= */

      const updatedProfile: Contribuable | null =
        response.data?.contribuable?.contribuable ?? null;

      if (updatedProfile) {
        setProfile(updatedProfile);
      } else {
        /*
         * Même si le backend ne retourne pas directement
         * le profil, on met à jour l'état local avec
         * les valeurs envoyées.
         */
        setProfile((previous) => ({
          ...(previous ?? {}),
          ...payload,
        } as Contribuable));
      }

      /*
       * Retour après succès.
       */
      setTimeout(() => {
        closeModal();
      }, 1000);
    } catch (err: any) {
      console.error(
        "Erreur enregistrement contribuable :",
        err?.response?.data ?? err
      );

      /* ================================================
         ERREUR DE VALIDATION LARAVEL 422
         ================================================ */

      const validationErrors = err?.response?.data?.errors;
      const validationMessages =
        validationErrors && typeof validationErrors === "object"
          ? Object.values(validationErrors)
              .flat()
              .filter((message): message is string => typeof message === "string")
          : [];
      const errorMessage =
        validationMessages[0] ??
        err?.response?.data?.message ??
        "Une erreur est survenue lors de l'enregistrement.";

      setError(errorMessage);
      void notify.error(t("Échec de l’enregistrement"), errorMessage);
    } finally {
      setSaving(false);
    }
  };

  /* =======================================================
     ANNULER
     ======================================================= */

  const handleCancel = () => {
    closeModal();
  };

  /* =======================================================
     LOADING
     ======================================================= */

  if (loading) {
    return (
      <Modal
        open
        title={t("Modifier le contribuable")}
        className="user-modal-panel contribuable-modal-panel contribuable-edit-modal"
        onClose={closeModal}
      >
        <div className="page-container">
          <div className="loading">
            <Loader2 size={20} className="spin-icon" />
            <span>{t("Chargement des informations...")}</span>
          </div>
        </div>
      </Modal>
    );
  }

  /* =======================================================
     UTILISATEUR INDISPONIBLE
     ======================================================= */

  if (!user) {
    return (
      <Modal
        open
        title={t("Modifier le contribuable")}
        className="user-modal-panel contribuable-modal-panel contribuable-edit-modal"
        onClose={closeModal}
      >
        <div className="page-container">
          <div className="empty-state">
            <div className="empty-state-icon">
              <AlertCircle size={27} />
            </div>
            <h2>{t("Contribuable introuvable")}</h2>
            <p>{t("Impossible de récupérer les informations du contribuable.")}</p>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleCancel}
            >
              <X size={16} />
              
              {t("Retour")}
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  /* =======================================================
     AFFICHAGE
     ======================================================= */

  return (
    <Modal
      open
      title={
        profile
          ? t("Modifier le contribuable")
          : t("Compléter le profil contribuable")
      }
      className="user-modal-panel contribuable-modal-panel contribuable-edit-modal"
      onClose={closeModal}
    >
    <div className="page-container">

      {/* ===================================================
          EN-TÊTE
          =================================================== */}

      <div className="edit-page-header">
        <div className="profile-summary">

          <div className="profile-avatar">
            {getInitials(
              user.prenom,
              user.nom
            )}
          </div>

          <div className="profile-summary-info">

            <strong>
              {user.prenom} {user.nom}
            </strong>

            <span>
              <Mail size={13} />
              {user.email}
            </span>

          </div>

        </div>

      </div>

      {/* ===================================================
          ERREUR
          =================================================== */}

      {error && (
        <div className="form-alert">

          <AlertCircle size={19} />

          <div>

            <strong>
              
              {t("Attention")}
            </strong>

            <span>
              {error}
            </span>

          </div>

        </div>
      )}

      {/* ===================================================
          INFORMATIONS DU COMPTE
          =================================================== */}

      <div className="edit-card">

        <div className="edit-card-header">

          <div className="section-icon blue">
            <ShieldCheck size={19} />
          </div>

          <div>
            <h2>
              
              {t("Informations du compte")}
            </h2>

            <p>
              
              {t("Informations liées à votre compte utilisateur.")}
            </p>
          </div>

        </div>

        <div className="account-grid">

          <div className="account-item">

            <span>
              
              {t("Nom")}
            </span>

            <strong>
              {user.nom || t("Non renseigné")}
            </strong>

          </div>

          <div className="account-item">

            <span>
              
              {t("Prénom")}
            </span>

            <strong>
              {user.prenom || t("Non renseigné")}
            </strong>

          </div>

          <div className="account-item">

            <span>
              
              {t("Email")}
            </span>

            <strong>
              {user.email || t("Non renseigné")}
            </strong>

          </div>

          <div className="account-item">

            <span>
              
              {t("Rôle")}
            </span>

            <strong className="role-badge">

              <ShieldCheck size={13} />

              {user.role === "contribuable"
                ? t("Contribuable")
                : user.role}

            </strong>

          </div>

        </div>

      </div>

      {/* ===================================================
          IDENTIFICATION
          =================================================== */}

      <div className="edit-card">

        <div className="edit-card-header">

          <div className="section-icon blue">
            <IdCard size={19} />
          </div>

          <div>
            <h2>
              {t("Identification")}
            </h2>

            <p>
              
              {t("Informations principales du contribuable.")}
            </p>
          </div>

        </div>

        <div className="form-grid">

          <div className="form-group">
            <label>{t("Référence")}</label>
            <p>
              {profile?.reference ?? t("Générée automatiquement à la création")}
            </p>
          </div>

          {/* TYPE */}

          <div className="form-group">

            <label htmlFor="contribuables_type_id">
              
              {t("Type de contribuable *")}
            </label>

            <div className="select-wrapper">

              <Tag size={17} />

              <select
                id="contribuables_type_id"
                name="contribuables_type_id"
                value={
                  form.contribuables_type_id
                }
                onChange={handleChange}
                disabled={
                  saving || types.length === 0
                }
              >

                <option value="">
                  
                  {t("Sélectionner un type")}
                </option>

                {types.map((type) => (
                  <option
                    key={type.id}
                    value={type.id}
                  >
                    {type.nom}
                  </option>
                ))}

              </select>

            </div>

          </div>

          {/* RAISON SOCIALE */}

          <div className="form-group full-width">

            <label htmlFor="raison_sociale">
              
              {t("Raison sociale")}
            </label>

            <div className="input-wrapper">

              <Building2 size={17} />

              <input
                id="raison_sociale"
                name="raison_sociale"
                type="text"
                value={form.raison_sociale}
                onChange={handleChange}
                placeholder={t("Nom de l'entreprise ou du commerce")}
                disabled={saving}
              />

            </div>

          </div>

          {/* CIN */}

          <div className="form-group">

            <label htmlFor="cin">
              CIN
            </label>

            <div className="input-wrapper">

              <IdCard size={17} />

              <input
                id="cin"
                name="cin"
                type="text"
                value={form.cin}
                onChange={handleChange}
                placeholder={t("Numéro CIN")}
                disabled={saving}
              />

            </div>

          </div>

          {/* NIF */}

          <div className="form-group">

            <label htmlFor="nif">
              NIF
            </label>

            <div className="input-wrapper">

              <FileText size={17} />

              <input
                id="nif"
                name="nif"
                type="text"
                value={form.nif}
                onChange={handleChange}
                placeholder={t("Numéro NIF")}
                disabled={saving}
              />

            </div>

          </div>

          {/* STAT */}

          <div className="form-group">

            <label htmlFor="stat">
              STAT
            </label>

            <div className="input-wrapper">

              <FileText size={17} />

              <input
                id="stat"
                name="stat"
                type="text"
                value={form.stat}
                onChange={handleChange}
                placeholder={t("Numéro STAT")}
                disabled={saving}
              />

            </div>

          </div>

          {/* TÉLÉPHONE */}

          <div className="form-group">

            <label htmlFor="telephone">
              
              {t("Téléphone")}
            </label>

            <div className="input-wrapper">

              <Phone size={17} />

              <input
                id="telephone"
                name="telephone"
                type="text"
                value={form.telephone}
                onChange={handleChange}
                placeholder={t("Ex : 034 00 000 00")}
                disabled={saving}
              />

            </div>

          </div>

        </div>

      </div>

      {/* ===================================================
          LOCALISATION
          =================================================== */}

      <div className="edit-card">

        <div className="edit-card-header">

          <div className="section-icon green">
            <MapPin size={19} />
          </div>

          <div>
            <h2>
              {t("Localisation")}
            </h2>

            <p>
              {t("Localisation administrative et commerciale.")}
            </p>
          </div>

        </div>

        <div className="form-grid">

          {/* ADRESSE */}

          <div className="form-group full-width">

            <label htmlFor="adresse">
              
              {t("Adresse")}
            </label>

            <div className="textarea-wrapper">

              <MapPin size={17} />

              <textarea
                id="adresse"
                name="adresse"
                value={form.adresse}
                onChange={handleChange}
                placeholder={t("Adresse complète")}
                disabled={saving}
              />

            </div>

          </div>

          {/* FOKONTANY */}

          <div className="form-group">

            <label htmlFor="fokontany_id">
              {t("Fokontany")}
            </label>

            <div className="select-wrapper">

              <MapPinned size={17} />

              <select
                id="fokontany_id"
                name="fokontany_id"
                value={form.fokontany_id}
                onChange={handleChange}
                disabled={saving}
              >

                <option value="">
                  
                  {t("Sélectionner un fokontany")}
                </option>

                {fokontanys.map(
                  (fokontany) => (
                    <option
                      key={fokontany.id}
                      value={fokontany.id}
                    >
                      {fokontany.nom}
                    </option>
                  )
                )}

              </select>

            </div>

          </div>

          {/* ZONE */}

          <div className="form-group">

            <label htmlFor="zone_id">
              
              {t("Zone")}
            </label>

            <div className="select-wrapper">

              <MapPinned size={17} />

              <select
                id="zone_id"
                name="zone_id"
                value={form.zone_id}
                onChange={handleChange}
                disabled={saving}
              >

                <option value="">
                  
                  {t("Sélectionner une zone")}
                </option>

                {zones.map((zone) => (
                  <option
                    key={zone.id}
                    value={zone.id}
                  >
                    {zone.nom}
                  </option>
                ))}

              </select>

            </div>

          </div>

          {/* MARCHÉ */}

          <div className="form-group">

            <label htmlFor="marche_id">
              
              {t("Marché")}
            </label>

            <div className="select-wrapper">

              <Store size={17} />

              <select
                id="marche_id"
                name="marche_id"
                value={form.marche_id}
                onChange={handleChange}
                disabled={saving}
              >

                <option value="">
                  
                  {t("Sélectionner un marché")}
                </option>

                {marches.map((marche) => (
                  <option
                    key={marche.id}
                    value={marche.id}
                  >
                    {marche.nom}
                  </option>
                ))}

              </select>

            </div>

          </div>

          {/* EMPLACEMENT */}

          <div className="form-group">

            <label htmlFor="emplacement">
              {t("Emplacement")}
            </label>

            <div className="input-wrapper">

              <Store size={17} />

              <input
                id="emplacement"
                name="emplacement"
                type="text"
                value={form.emplacement}
                onChange={handleChange}
                placeholder={t("Ex : Stand 12")}
                disabled={saving}
              />

            </div>

          </div>

          <div className="form-group">

            <label htmlFor="surface">
              
              {t("Surface (m²)")}
            </label>

            <div className="input-wrapper">

              <input
                id="surface"
                name="surface"
                type="number"
                min="0"
                step="0.01"
                value={form.surface}
                onChange={handleChange}
                disabled={saving}
              />

            </div>

          </div>

          <div className="form-group">

            <label htmlFor="nombre_unites">
              
              {t("Nombre d’unités")}
            </label>

            <div className="input-wrapper">

              <input
                id="nombre_unites"
                name="nombre_unites"
                type="number"
                min="0"
                step="1"
                value={form.nombre_unites}
                onChange={handleChange}
                disabled={saving}
              />

            </div>

          </div>

        </div>

      </div>

      {/* ===================================================
          ACTIVITÉ
          =================================================== */}

      <div className="edit-card">

        <div className="edit-card-header">

          <div className="section-icon orange">
            <BriefcaseBusiness size={19} />
          </div>

          <div>
            <h2>
              
              {t("Activité")}
            </h2>

            <p>
              
              {t("Informations concernant votre activité.")}
            </p>
          </div>

        </div>

        <div className="form-grid">

          {/* ACTIVITÉ */}

          <div className="form-group full-width">

            <label htmlFor="activite">
              
              {t("Activité")}
            </label>

            <div className="input-wrapper">

              <BriefcaseBusiness size={17} />

              <input
                id="activite"
                name="activite"
                type="text"
                value={form.activite}
                onChange={handleChange}
                placeholder={t("Ex : Vente de produits alimentaires")}
                disabled={saving}
              />

            </div>

          </div>

          {/* DATE */}

          <div className="form-group">

            <label htmlFor="date_inscription">
              
              {t("Date d'inscription")}
            </label>

            <div className="input-wrapper">

              <CalendarDays size={17} />

              <input
                id="date_inscription"
                name="date_inscription"
                type="date"
                value={form.date_inscription}
                onChange={handleChange}
                disabled={saving}
              />

            </div>

          </div>

          {/* STATUT */}

          <div className="form-group">

            <label htmlFor="statut">
              
              {t("Statut")}
            </label>

            <div className="select-wrapper">

              <ShieldCheck size={17} />

              <select
                id="statut"
                name="statut"
                value={form.statut}
                onChange={handleChange}
                disabled={saving}
              >

                <option value="actif">
                  
                  {t("Actif")}
                </option>

                <option value="inactif">
                  
                  {t("Inactif")}
                </option>

                <option value="suspendu">
                  {t("Suspendu")}
                </option>

              </select>

            </div>

          </div>

        </div>

      </div>

      {/* ===================================================
          ACTIONS
          =================================================== */}

      <div className="form-actions">

        <button
          type="button"
          className="btn-secondary"
          onClick={handleCancel}
          disabled={saving}
        >
          <X size={17} />

          

          {t("Annuler")}
        </button>

        <button
          type="button"
          className="btn-primary"
          onClick={handleSubmit}
          disabled={saving}
        >

          <span
            className={
              saving
                ? "button-content button-content-hidden"
                : "button-content button-content-visible"
            }
          >
            <Save size={17} />
            
            {t("Enregistrer")}
          </span>

          <span
            className={
              saving
                ? "button-content button-content-visible"
                : "button-content button-content-hidden"
            }
          >
            <Loader2
              size={17}
              className="spin-icon"
            />

            {t("Enregistrement...")}
          </span>

        </button>

      </div>

    </div>
    </Modal>
  );
};

export default ContribuableEdit;