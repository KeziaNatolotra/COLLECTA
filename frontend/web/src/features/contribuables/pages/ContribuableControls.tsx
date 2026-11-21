import React from "react";
import { notify } from "@/services/alerts";
import { useParams } from "react-router-dom";
import { useLanguage } from "@/i18n/LanguageProvider";

const ContribuableControls: React.FC = () => {
  const { t } = useLanguage();
  const { id } = useParams();

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-2">
        
        {t("Contrôles")}
      </h1>

      <p className="text-gray-500 mb-6">
        
        {t("Contrôles du contribuable #")}{id}
      </p>

      <div className="bg-white rounded-xl shadow p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="border rounded-lg p-4">
            <p className="text-gray-500">{t("Dernier contrôle")}</p>
            <p className="font-semibold mt-2">
              15/09/2026
            </p>
          </div>

          <div className="border rounded-lg p-4">
            <p className="text-gray-500">{t("Résultat")}</p>
            <p className="font-semibold text-green-600 mt-2">
              
              {t("Conforme")}
            </p>
          </div>

          <div className="border rounded-lg p-4">
            <p className="text-gray-500">{t("Contrôles réalisés")}</p>
            <p className="font-semibold mt-2">
              3
            </p>
          </div>
        </div>

        <button
          onClick={() =>
            void notify.info(
              t("Création de contrôle"),
              t("Cette action sera disponible dans une prochaine mise à jour."),
            )
          }
          className="mt-6 px-4 py-2 bg-blue-600 text-white rounded-lg"
        >
          
          {t("+ Nouveau contrôle")}
        </button>
      </div>
    </div>
  );
};

export default ContribuableControls;