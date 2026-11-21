import React from "react";
import { notify } from "@/services/alerts";
import { localeForLanguage, useLanguage } from "@/i18n/LanguageProvider";

const ContribuableReceipts: React.FC = () => {
  const { t, language } = useLanguage();
  const receipts = [
    {
      number: "REC-2026-00001",
      date: "18/09/2026",
      payment: "PAY-2026-00001",
      amount: 100000,
    },
    {
      number: "REC-2026-00002",
      date: "10/09/2026",
      payment: "PAY-2026-00002",
      amount: 20000,
    },
  ];

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-2">
        
        {t("Reçus")}
      </h1>

      <p className="text-gray-500 mb-6">
        
        {t("Reçus de paiement du contribuable")}
      </p>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b text-left">
              <th className="p-3">{t("N° reçu")}</th>
              <th className="p-3">{t("Date")}</th>
              <th className="p-3">{t("Paiement")}</th>
              <th className="p-3">{t("Montant")}</th>
              <th className="p-3">{t("Action")}</th>
            </tr>
          </thead>

          <tbody>
            {receipts.map((receipt) => (
              <tr key={receipt.number} className="border-b">
                <td className="p-3">{receipt.number}</td>
                <td className="p-3">{receipt.date}</td>
                <td className="p-3">{receipt.payment}</td>
                <td className="p-3">
                  {receipt.amount.toLocaleString(localeForLanguage(language))} Ar
                </td>
                <td className="p-3">
                  <button
                    onClick={() =>
                      void notify.info(
                        t("Téléchargement indisponible"),
                        `Le fichier ${receipt.number} n’est pas encore disponible.`,
                      )
                    }
                    className="text-blue-600 hover:underline"
                  >
                    
                    {t("Télécharger")}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ContribuableReceipts;