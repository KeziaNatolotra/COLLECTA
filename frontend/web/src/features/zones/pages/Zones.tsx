import { useEffect, useState } from "react";
import {
  MapPin,
  Store,
  Building2,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { useOutletContext } from "react-router-dom";
import api from "@/services/api";
import { confirmAction, notify } from "@/services/alerts";
import PageStatistics from "@/components/ui/PageStatistics";
import "./Zones.css";
import { useLanguage } from "@/i18n/LanguageProvider";

type ResourceKey =
  | "zones"
  | "marches"
  | "fokontany"
  | "commune";

interface Zone {
  id: number;
  nom: string;
}

interface Marche {
  id: number;
  nom: string;
}

interface Fokontany {
  id: number;
  nom: string;
}

interface Commune {
  id: number;
  nom: string;
  description: string | null;
}

type Item = Zone | Marche | Fokontany | Commune;

interface ResourceConfig {
  key: ResourceKey;
  title: string;
  singular: string;
  icon: typeof MapPin;
  color: "blue" | "green" | "orange" | "purple";
}

const resources: ResourceConfig[] = [
  {
    key: "zones",
    title: "Zones",
    singular: "zone",
    icon: MapPin,
    color: "blue",
  },
  {
    key: "marches",
    title: "Marchés",
    singular: "marché",
    icon: Store,
    color: "green",
  },
  {
    key: "fokontany",
    title: "Fokontany",
    singular: "fokontany",
    icon: Building2,
    color: "orange",
  },
  {
    key: "commune",
    title: "Commune",
    singular: "commune",
    icon: Building2,
    color: "purple",
  },
];

const getErrorMessage = (error: any): string => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }

  if (error?.response?.data?.errors) {
    const errors = error.response.data.errors;

    const messages = Object.values(errors)
      .flat()
      .filter(
        (message): message is string =>
          typeof message === "string"
      );

    if (messages.length > 0) {
      return messages.join(" ");
    }
  }

  return (
    error?.message ||
    "Une erreur est survenue."
  );
};

const normalizeResponse = (data: any, key: ResourceKey): Item[] => {
  if (key === "commune") {
    return data?.commune ? [data.commune] : [];
  }

  if (Array.isArray(data)) {
    return data;
  }

  return [];
};

function Zones() {
  const { t } = useLanguage();
  const { user } = useOutletContext<{
    user?: { role?: string };
  }>();
  const canManageCommune = user?.role === "administrateur";
  const [activeResource, setActiveResource] =
    useState<ResourceKey>("zones");

  const [data, setData] = useState<
    Record<ResourceKey, Item[]>
  >({
    zones: [],
    marches: [],
    fokontany: [],
    commune: [],
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] =
    useState<Item | null>(null);

  const [nom, setNom] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] =
    useState("");

  const currentResource =
    resources.find(
      (resource) =>
        resource.key === activeResource
    )!;

  const currentItems =
    data[activeResource];

  /* =========================================================
     CHARGEMENT
  ========================================================= */

  const loadResource = async (
    key: ResourceKey
  ) => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        `/api/${key}`,
        {
          withCredentials: true,
        }
      );

      const items = normalizeResponse(response.data, key);

      setData((previous) => ({
        ...previous,
        [key]: items,
      }));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const loadAll = async () => {
    try {
      setLoading(true);
      setError("");

      const responses =
        await Promise.all(
          resources.map(
            async (resource) => {
              const response =
                await api.get(
                  `/api/${resource.key}`,
                  {
                    withCredentials: true,
                  }
                );

              return {
                key: resource.key,
                items: normalizeResponse(response.data, resource.key),
              };
            }
          )
        );

      setData((previous) => {
        const next = {
          ...previous,
        };

        responses.forEach(
          ({ key, items }) => {
            next[key] = items;
          }
        );

        return next;
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  /* =========================================================
     FORMULAIRE
  ========================================================= */

  const resetForm = () => {
    setNom("");
    setDescription("");
    setEditingItem(null);
  };

  const openCreate = () => {
    resetForm();
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const openEdit = (item: Item) => {
    setEditingItem(item);
    setNom(item.nom);
    setDescription("description" in item ? item.description ?? "" : "");

    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    resetForm();
  };

  /* =========================================================
     CRÉATION / MODIFICATION
  ========================================================= */

  const handleSubmit = async (
    event: React.FormEvent
  ) => {
    event.preventDefault();

    const cleanNom = nom.trim();

    if (!cleanNom) {
      setError(t("Le nom est obligatoire."));
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        nom: cleanNom,
        ...(activeResource === "commune"
          ? { description: description.trim() || null }
          : {}),
      };

      if (editingItem) {
        await api.put(
          activeResource === "commune"
            ? "/api/commune"
            : `/api/${activeResource}/${editingItem.id}`,
          payload,
          {
            withCredentials: true,
          }
        );

        setSuccess(
          `${currentResource.singular} modifié avec succès.`
        );
      } else {
        await api.post(
          activeResource === "commune"
            ? "/api/commune"
            : `/api/${activeResource}`,
          payload,
          {
            withCredentials: true,
          }
        );

        setSuccess(
          `${currentResource.singular} créé avec succès.`
        );
      }

      setModalOpen(false);
      resetForm();

      await loadResource(activeResource);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  /* =========================================================
     SUPPRESSION
  ========================================================= */

  const handleDelete = async (
    item: Item
  ) => {
    const confirmed = await confirmAction(
      `Supprimer ${currentResource.singular.toLowerCase()} ?`,
      `« ${item.nom} » sera supprimé définitivement.`,
      "Supprimer",
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      await api.delete(
        `/api/${activeResource}/${item.id}`,
        {
          withCredentials: true,
        }
      );

      setSuccess(
        `${currentResource.singular} supprimé avec succès.`
      );
      void notify.success(
        `${currentResource.singular} supprimé`,
        item.nom,
      );

      await loadResource(
        activeResource
      );
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  /* =========================================================
     CHANGEMENT DE RÉFÉRENTIEL
  ========================================================= */

  const changeResource = (
    key: ResourceKey
  ) => {
    setActiveResource(key);
    setError("");
    setSuccess("");
  };

  /* =========================================================
     RENDU
  ========================================================= */

  return (
    <div className="zones-page">

      {/* =====================================================
          EN-TÊTE
      ===================================================== */}

      <div className="zones-page-header">

        <div className="zones-page-header-content">

          <span className="zones-page-eyebrow">
            
            {t("Référentiels")}
          </span>

          <h1>{t("Zones, marchés et commune")}</h1>

          <p>
            
            {t("Gestion des zones, marchés, fokontany et de la commune.")}
          </p>

        </div>

        {!(activeResource === "commune" && currentItems.length > 0) &&
          (activeResource !== "commune" || canManageCommune) && <button
          type="button"
          className="zones-primary-button"
          onClick={openCreate}
        >
          <Plus
            size={17}
            aria-hidden="true"
          />

          <span>
            
            {t("Ajouter")}
          </span>
        </button>}

      </div>

      {/* =====================================================
          MESSAGES
      ===================================================== */}

      {error && (
        <div className="zones-error">
          <AlertCircle
            size={19}
            aria-hidden="true"
          />

          <span>
            {error}
          </span>

          <button
            type="button"
            className="zones-message-close"
            onClick={() =>
              setError("")
            }
          >
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="zones-success">
          <span>
            {success}
          </span>

          <button
            type="button"
            className="zones-message-close"
            onClick={() =>
              setSuccess("")
            }
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* =====================================================
          CARTES RÉFÉRENTIELS
      ===================================================== */}

      <div className="zones-reference-grid">

        {resources.map(
          (resource) => {
            const Icon =
              resource.icon;

            const active =
              activeResource ===
              resource.key;

            return (
              <button
                type="button"
                key={resource.key}
                className={`zones-reference-card ${
                  active
                    ? "active"
                    : ""
                }`}
                onClick={() =>
                  changeResource(
                    resource.key
                  )
                }
              >

                <div
                  className={`zones-reference-icon ${resource.color}`}
                >
                  <Icon
                    size={21}
                    aria-hidden="true"
                  />
                </div>

                <div className="zones-reference-content">

                  <strong>
                    {resource.title}
                  </strong>

                  <span>
                    {data[
                      resource.key
                    ].length}{" "}
                    
                    {t("élément")}
                    {data[
                      resource.key
                    ].length > 1
                      ? "s"
                      : ""}
                  </span>

                </div>

              </button>
            );
          }
        )}

      </div>

      {/* =====================================================
          SECTION PRINCIPALE
      ===================================================== */}

      <section className="zones-card">

        {/* ---------------------------------------------------
            HEADER
        --------------------------------------------------- */}

        <div className="zones-card-header">

          <div className="zones-card-header-main">

            <div
              className={`zones-section-icon ${currentResource.color}`}
            >
              <currentResource.icon
                size={20}
                aria-hidden="true"
              />
            </div>

            <div>

              <span className="zones-card-eyebrow">
                
                {t("Gestion")}
              </span>

              <h2>
                {currentResource.title}
              </h2>

              <p>
                
                {t("Gestion des")}{" "}
                {currentResource.title.toLowerCase()}.
              </p>

            </div>

          </div>

          <button
            type="button"
            className="zones-secondary-button"
            onClick={() =>
              loadResource(
                activeResource
              )
            }
            disabled={loading}
          >
            <RefreshCw
              size={16}
              className={
                loading
                  ? "zones-spin"
                  : ""
              }
            />

            <span>
              {t("Actualiser")}
            </span>
          </button>

        </div>

        {!loading && !error && (
          <PageStatistics items={[
            { label: "Éléments affichés", value: currentItems.length },
            ...(activeResource === "commune"
              ? [{
                label: "Avec description",
                value: currentItems.filter((item) => "description" in item && Boolean(item.description?.trim())).length,
              }]
              : []),
          ]} />
        )}

        {/* ---------------------------------------------------
            TABLEAU
        --------------------------------------------------- */}

        {loading ? null : currentItems.length ===
          0 ? (

          <div className="zones-empty">

            <div className="zones-empty-icon">
              <currentResource.icon
                size={24}
                aria-hidden="true"
              />
            </div>

            <div className="zones-empty-content">

              <h3>
                
                {t("Aucun")}{" "}
                {
                  currentResource.singular
                }
              </h3>

              <p>
                
                {t("Aucun élément n'est actuellement enregistré dans ce référentiel.")}
              </p>

              {(activeResource !== "commune" || canManageCommune) && <button
                type="button"
                className="zones-primary-button"
                onClick={openCreate}
              >
                <Plus
                  size={16}
                />

                

                {t("Ajouter")}
              </button>}

            </div>

          </div>

        ) : (

          <div className="zones-table-wrapper">

            <table className="zones-table">

              <thead>
                <tr>

                  <th>
                    
                    {t("Nom")}
                  </th>

                  {activeResource === "commune" && (
                    <th>{t("Description")}</th>
                  )}

                  <th className="zones-actions-column">
                    
                    {t("Actions")}
                  </th>

                </tr>
              </thead>

              <tbody>

                {currentItems.map(
                  (item) => (
                    <tr key={item.id}>

                      <td>
                        <strong className="zones-item-name">
                          {item.nom}
                        </strong>
                      </td>

                      {activeResource === "commune" && (
                        <td>
                          {"description" in item && item.description
                            ? item.description
                            : "—"}
                        </td>
                      )}

                      <td>
                        <div className="zones-actions">

                          {(activeResource !== "commune" || canManageCommune) && <button
                            type="button"
                            className="zones-edit-button"
                            onClick={() =>
                              openEdit(
                                item
                              )
                            }
                            title={t("Modifier")}
                          >
                            <Pencil
                              size={16}
                              aria-hidden="true"
                            />

                            <span>
                              
                              {t("Modifier")}
                            </span>
                          </button>}

                          {activeResource !== "commune" && <button
                            type="button"
                            className="zones-delete-button"
                            onClick={() =>
                              handleDelete(
                                item
                              )
                            }
                            title={t("Supprimer")}
                          >
                            <Trash2
                              size={16}
                              aria-hidden="true"
                            />

                            <span>
                              
                              {t("Supprimer")}
                            </span>
                          </button>}

                        </div>
                      </td>

                    </tr>
                  )
                )}

              </tbody>

            </table>

          </div>

        )}

        {/* ---------------------------------------------------
            FOOTER
        --------------------------------------------------- */}

        {!loading &&
          currentItems.length >
            0 && (
            <div className="zones-card-footer">

              <span>
                {currentItems.length}{" "}
                
                {t("élément")}
                {currentItems.length >
                1
                  ? "s"
                  : ""}{" "}
                
                {t("enregistré")}
                {currentItems.length >
                1
                  ? "s"
                  : ""}
              </span>

              {!(activeResource === "commune" && currentItems.length > 0) &&
                (activeResource !== "commune" || canManageCommune) && <button
                type="button"
                className="zones-footer-add-button"
                onClick={openCreate}
              >
                <Plus
                  size={15}
                />

                

                {t("Ajouter")}
              </button>
              }

            </div>
          )}

      </section>

      {/* =====================================================
          MODALE
      ===================================================== */}

      {modalOpen && (
        <div className="zones-modal-overlay">

          <div className="zones-modal">

            {/* ------------------------------------------------
                MODAL HEADER
            ------------------------------------------------ */}

            <div className="zones-modal-header">

              <div className="zones-modal-title">

                <div
                  className={`zones-modal-icon ${currentResource.color}`}
                >
                  <currentResource.icon
                    size={20}
                  />
                </div>

                <div>

                  <h2>
                    {editingItem
                      ? `Modifier ${currentResource.singular}`
                      : `Ajouter ${currentResource.singular}`}
                  </h2>

                  <p>
                    {currentResource.title}
                  </p>

                </div>

              </div>

              <button
                type="button"
                className="zones-modal-close"
                onClick={closeModal}
                disabled={saving}
              >
                <X
                  size={19}
                />
              </button>

            </div>

            {/* ------------------------------------------------
                FORMULAIRE
            ------------------------------------------------ */}

            <form
              onSubmit={
                handleSubmit
              }
            >

              <div className="zones-modal-body">

                {error && (
                  <div className="zones-modal-error">

                    <AlertCircle
                      size={18}
                    />

                    <span>
                      {error}
                    </span>

                  </div>
                )}

                <div className="zones-form-field">

                  <label htmlFor="zone-nom">
                    
                    {t("Nom")}{" "}
                    <span>
                      *
                    </span>
                  </label>

                  <input
                    id="zone-nom"
                    type="text"
                    value={nom}
                    onChange={(event) =>
                      setNom(
                        event.target.value
                      )
                    }
                    placeholder={
                      activeResource ===
                      "zones"
                        ? t("Ex. Zone Nord")
                        : activeResource ===
                          "marches"
                        ? t("Ex. Marché Analakely")
                        : activeResource ===
                          "fokontany"
                        ? t("Ex. Analakely")
                        : t("Ex. Commune urbaine")
                    }
                    disabled={saving}
                    autoFocus
                  />

                </div>

                {activeResource === "commune" && (
                  <div className="zones-form-field">
                    <label htmlFor="commune-description">
                      
                      {t("Description")}
                    </label>
                    <textarea
                      id="commune-description"
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                      rows={4}
                      maxLength={5000}
                      placeholder={t("Description de la commune")}
                      disabled={saving}
                    />
                  </div>
                )}

              </div>

              {/* ------------------------------------------------
                  MODAL FOOTER
              ------------------------------------------------ */}

              <div className="zones-modal-footer">

                <button
                  type="button"
                  className="zones-modal-cancel"
                  onClick={
                    closeModal
                  }
                  disabled={saving}
                >
                  
                  {t("Annuler")}
                </button>

                <button
                  type="submit"
                  className="zones-modal-save"
                  disabled={saving}
                >

                  {saving ? (
                    <>
                      <RefreshCw
                        size={16}
                        className="zones-spin"
                      />

                      {t("Enregistrement...")}
                    </>
                  ) : (
                    <>
                      <Save
                        size={16}
                      />

                      {editingItem
                        ? t("Enregistrer")
                        : t("Créer")}
                    </>
                  )}

                </button>

              </div>

            </form>

          </div>

        </div>
      )}

    </div>
  );
}

export default Zones;