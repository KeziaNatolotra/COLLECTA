import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { notify } from "@/services/alerts";
import Modal from "@/components/ui/Modal";
import { useLanguage } from "@/i18n/LanguageProvider";

const ContribuableEdit: React.FC = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { id } = useParams();
  const closeModal = () => navigate(`/contribuable/${id}`);

  const [form, setForm] = useState({
    nom: "RAKOTO",
    prenom: "Jean",
    telephone: "034 12 345 67",
    email: "rakoto@email.com",
    adresse: "Anosibe, Antananarivo",
    cin: "101 234 567 890",
    nif: "",
    stat: "",
    fokontany: "Anosibe",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    console.log("Modification :", id, form);

    void notify.info(
      t("Fonctionnalité indisponible"),
      t("La modification du contribuable n’est pas encore reliée au serveur."),
    );

    navigate(`/contribuable/${id}`);
  };

  return (
    <Modal
      open
      title={t("Modifier le contribuable")}
      className="user-modal-panel contribuable-modal-panel contribuable-obligations-modal"
      onClose={closeModal}
    >
      <div className="contribuable-modal-content">
        <p className="user-modal-description">
          
          {t("Modifier les informations du contribuable")}
        </p>
        <form onSubmit={handleSubmit} className="contribuable-obligations-form">
          <div className="contribuable-obligations-grid">
            {[
              ["nom", "Nom"],
              ["prenom", "Prénom"],
              ["telephone", "Téléphone"],
              ["email", "Email"],
              ["cin", "CIN"],
              ["nif", "NIF"],
              ["stat", "STAT"],
              ["fokontany", "Fokontany"],
              ["adresse", "Adresse"],
            ].map(([name, label]) => (
              <label key={name} className="contribuable-obligations-field">
                {t(label)}
                <input
                  name={name}
                  value={form[name as keyof typeof form]}
                  onChange={handleChange}
                />
              </label>
            ))}
          </div>

          <div className="contribuable-obligations-actions">
            <button type="button" onClick={closeModal}>
              
              {t("Annuler")}
            </button>

            <button type="submit">
              
              {t("Enregistrer les modifications")}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};

export default ContribuableEdit;