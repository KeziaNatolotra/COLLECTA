import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';

import { ApiError, api } from '@/api';
import { formatDateOnly } from '@/date';
import { localeForLanguage, useLanguage } from '@/i18n';
import type Svg from 'react-native-svg';
import QRCode from 'react-native-qrcode-svg';

type QrCodeContribuable = {
  code: string;
  is_active: boolean;
};

type PaiementRecu = {
  id: number;
  montant?: number | string;
  moyen?: string;
  statut?: string;
  recu?: {
    numero_recu: string;
    montant?: number | string;
    date_emission?: string | null;
    statut?: string;
    motif_annulation?: string | null;
  } | null;
  transaction?: {
    reference_externe?: string | null;
    operateur?: string | null;
    numero_telephone?: string | null;
  } | null;
  obligation?: {
    periode_debut?: string | null;
    periode_fin?: string | null;
    taxe?: { libelle?: string | null } | null;
    contribuable?: {
      nom?: string | null;
      prenom?: string | null;
      contribuable?: {
        reference?: string | null;
        qr_codes?: QrCodeContribuable[] | null;
      } | null;
    } | null;
  } | null;
  initiateur?: {
    nom?: string | null;
    prenom?: string | null;
  } | null;
};

const MOYENS: Record<string, string> = {
  mobile_money: 'Mobile Money',
  especes: 'Espèces',
  espece: 'Espèces',
  virement: 'Virement bancaire',
};

const OPERATEURS: Record<string, string> = {
  mvola: 'MVola',
  orange_money: 'Orange Money',
  airtel_money: 'Airtel Money',
};

const formatArgent = (value: number | string | undefined, locale: string) =>
  `${Math.round(Number(value ?? 0)).toLocaleString(locale)} Ar`;

const echapperHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => {
    const replacements: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };

    return replacements[character];
  });

function LigneRecu({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  if (!value) return null;

  return (
    <View style={s.ligne}>
      <Text style={s.libelle}>{label}</Text>
      <Text style={s.valeur}>{value}</Text>
    </View>
  );
}
function LigneQrCode({
  label,
  value,
  getRef,
}: {
  label: string;
  value?: string | null;
  getRef?: (qr: Svg | null) => void;
}) {
  if (!value) return null;

  return (
    <View style={s.ligneQr}>
      <Text style={s.libelle}>{label}</Text>
      <View style={s.qrBox}>
        <QRCode value={value} size={72} getRef={getRef} />
      </View>
    </View>
  );
}

export default function RecuScreen() {
  const { t, language } = useLanguage();
  const locale = localeForLanguage(language);
  const { paiement } = useLocalSearchParams<{ paiement?: string | string[] }>();
  const qrCodeRef = useRef<Svg | null>(null);
  const [data, setData] = useState<PaiementRecu | null>(null);
  const [loading, setLoading] = useState(true);
  const [erreur, setErreur] = useState('');
  const [generationPdf, setGenerationPdf] = useState(false);
  const [erreurPdf, setErreurPdf] = useState('');

  useEffect(() => {
    let actif = true;
    const paiementId = Array.isArray(paiement) ? paiement[0] : paiement;
    setData(null);
    setErreur('');
    setLoading(true);

    const charger = async () => {
      if (!paiementId) {
        setErreur(t('Aucun reçu disponible pour ce paiement.'));
        setLoading(false);
        return;
      }

      try {
        const resultat = await api<PaiementRecu>(
          `/api/paiements/${encodeURIComponent(paiementId)}`
        );

        if (actif) {
          if (!resultat.recu) {
            setErreur(t('Aucun reçu disponible pour ce paiement.'));
          } else {
            setData(resultat);
          }
        }
      } catch (error: unknown) {
        if (!actif) return;

        setErreur(
          error instanceof ApiError && error.status === 0
            ? t('Le reçu est disponible uniquement avec une connexion au serveur.')
            : error instanceof Error
              ? t(error.message)
              : t('Aucun reçu disponible pour ce paiement.')
        );
      } finally {
        if (actif) setLoading(false);
      }
    };

    void charger();

    return () => {
      actif = false;
    };
  }, [paiement, t]);

  const recu = data?.recu;
  const contribuable = data?.obligation?.contribuable;
  const qrContribuable = contribuable?.contribuable?.qr_codes?.find(
    (qr) => qr.is_active
  )?.code;
  const nomContribuable = [contribuable?.prenom, contribuable?.nom]
    .filter(Boolean)
    .join(' ');
  const periode = [
    data?.obligation?.periode_debut
      ? formatDateOnly(data.obligation.periode_debut)
      : null,
    data?.obligation?.periode_fin
      ? formatDateOnly(data.obligation.periode_fin)
      : null,
  ]
    .filter(Boolean)
    .join(' – ');
  const dateEmission = recu?.date_emission
    ? new Date(recu.date_emission).toLocaleString(locale)
    : null;
  const estValide = recu?.statut === 'valide';
  const statutRecu = estValide
    ? 'Payé'
    : recu?.statut === 'annule'
      ? 'Annulé'
      : 'Non validé';

  const telechargerPdf = async () => {
    if (!data || !recu) return;

    setGenerationPdf(true);
    setErreurPdf('');

    try {
      const imageQr = qrContribuable
        ? await new Promise<string>((resolve) => {
            const qr = qrCodeRef.current;
            if (!qr) {
              throw new Error(t('Le QR code du contribuable n’est pas prêt.'));
            }
            qr.toDataURL((base64) => resolve(`data:image/png;base64,${base64}`));
          })
        : null;
      const htmlLigne = (label: string, value?: string | null) =>
        value
          ? `<tr><th>${echapperHtml(label)}</th><td>${echapperHtml(value)}</td></tr>`
          : '';
      const nom = nomContribuable || null;
      const moyen = data.moyen ? t(MOYENS[data.moyen] ?? data.moyen) : null;
      const operateur = data.transaction?.operateur
        ? t(OPERATEURS[data.transaction.operateur] ?? data.transaction.operateur)
        : null;
      const lignesContribuable = [
        htmlLigne(t('Nom complet'), nom),
        htmlLigne(t('Référence'), contribuable?.contribuable?.reference),
      ].join('');
      const lignesPaiement = [
        htmlLigne(t('Taxe'), data.obligation?.taxe?.libelle),
        htmlLigne(t('Période'), periode || null),
        htmlLigne(t('Moyen de paiement'), moyen),
        htmlLigne(t('Référence transaction'), data.transaction?.reference_externe),
        htmlLigne(t('Opérateur'), operateur),
        htmlLigne(t('Téléphone'), data.transaction?.numero_telephone),
        htmlLigne(
          t('Enregistré par'),
          [data.initiateur?.prenom, data.initiateur?.nom].filter(Boolean).join(' ') || null
        ),
        htmlLigne(t('Motif d’annulation'), recu.motif_annulation),
      ].join('');
      const statutCouleur = estValide ? '#166534' : '#991B1B';
      const statutFond = estValide ? '#DCFCE7' : '#FEE2E2';
      const html = `<!doctype html>
      <html lang="${language}">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <style>
            @page { size: A4; margin: 20mm 16mm; }
            * { box-sizing: border-box; }
            body { color: #1E293B; font-family: Arial, sans-serif; font-size: 12px; }
            header { text-align: center; border-bottom: 1px solid #CBD5E1; padding-bottom: 18px; }
            .brand { color: #17386D; font-size: 24px; font-weight: 800; letter-spacing: 2px; }
            .subtitle, .muted { color: #64748B; }
            h1 { margin: 18px 0 4px; color: #0F172A; font-size: 18px; }
            .reference { margin: 18px 0; padding: 14px; text-align: center; border-bottom: 1px dashed #CBD5E1; }
            .number { display: block; margin-top: 5px; color: #17386D; font-size: 16px; font-weight: 700; }
            .status { display: inline-block; margin-top: 10px; padding: 5px 12px; border-radius: 20px; color: ${statutCouleur}; background: ${statutFond}; font-weight: 700; }
            .amount { padding: 18px; text-align: center; background: #F8FAFC; }
            .amount strong { display: block; margin-top: 5px; color: #17386D; font-size: 28px; }
            h2 { margin: 22px 0 8px; color: #17386D; font-size: 12px; letter-spacing: .5px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { padding: 9px 4px; border-bottom: 1px solid #E2E8F0; text-align: left; vertical-align: top; }
            th { width: 42%; color: #64748B; font-weight: 400; }
            td { color: #1E293B; font-weight: 600; text-align: right; overflow-wrap: anywhere; }
            .taxpayer-qr { display: flex; align-items: center; gap: 12px; margin-top: 12px; color: #64748B; }
            .taxpayer-qr img { width: 72px; height: 72px; }
            footer { margin-top: 25px; padding-top: 14px; border-top: 1px dashed #CBD5E1; text-align: center; }
          </style>
        </head>
        <body>
          <header>
            <div class="brand">COLLECTA</div>
            <div class="subtitle">${echapperHtml(t('Justificatif de paiement communal'))}</div>
            <h1>${echapperHtml(t('REÇU DE PAIEMENT'))}</h1>
            <div class="muted">${echapperHtml(t('JUSTIFICATIF DE PAIEMENT'))}</div>
          </header>
          <section class="reference">
            <span class="muted">${echapperHtml(t('Numéro du reçu'))}</span>
            <strong class="number">${echapperHtml(recu.numero_recu)}</strong>
            <span class="status">${echapperHtml(t(statutRecu))}</span>
          </section>
          <section class="amount">
            <span class="muted">${echapperHtml(t('Montant reçu'))}</span>
            <strong>${echapperHtml(formatArgent(recu.montant ?? data.montant, locale))}</strong>
            ${dateEmission ? `<div class="muted">${echapperHtml(t('Émis le'))} ${echapperHtml(dateEmission)}</div>` : ''}
          </section>
          <h2>${echapperHtml(t('CONTRIBUABLE'))}</h2>
          <table><tbody>${lignesContribuable}</tbody></table>
          ${imageQr ? `<div class="taxpayer-qr"><span>${echapperHtml(t('QR Code du contribuable'))}</span><img src="${imageQr}" alt="${echapperHtml(t('QR Code du contribuable'))}"></div>` : ''}
          <h2>${echapperHtml(t('DÉTAILS DU PAIEMENT'))}</h2>
          <table><tbody>${lignesPaiement}</tbody></table>
          <footer>
            <strong>${echapperHtml(t('Merci pour votre paiement.'))}</strong>
            <p class="muted">${echapperHtml(t('Conservez ce reçu comme justificatif de paiement.'))}</p>
          </footer>
        </body>
      </html>`;

      if (Platform.OS === 'web') {
        await Print.printToFileAsync({ html });
        return;
      }

      const fichier = await Print.printToFileAsync({ html, base64: true });
      if (!fichier.base64) {
        throw new Error(t('Impossible de générer le reçu PDF.'));
      }

      if (!(await Sharing.isAvailableAsync())) {
        throw new Error(t('Le partage de fichiers n’est pas disponible sur cet appareil.'));
      }

      const numeroSecurise = recu.numero_recu.replace(/[^a-zA-Z0-9._-]/g, '_');
      const fichierPartage = new File(
        Paths.document,
        `recu-${numeroSecurise || data.id}.pdf`
      );
      fichierPartage.create({ overwrite: true });
      fichierPartage.write(fichier.base64, { encoding: 'base64' });

      await Sharing.shareAsync(fichierPartage.uri, {
        mimeType: 'application/pdf',
        UTI: 'com.adobe.pdf',
        dialogTitle: t('Télécharger en PDF'),
      });
    } catch (error: unknown) {
      console.error('[Reçu PDF] Échec de génération ou d’enregistrement :', error);
      setErreurPdf(
        error instanceof Error
          ? `${t('Impossible de générer le reçu PDF.')} ${error.message}`
          : t('Impossible de générer le reçu PDF.')
      );
    } finally {
      setGenerationPdf(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={s.page}>
      <Stack.Screen options={{ title: t('Reçu') }} />

      {loading && <ActivityIndicator color="#1D4ED8" style={s.chargement} />}

      {!!erreur && <Text style={s.erreur}>{erreur}</Text>}

      {data && recu && (
        <>
          <Pressable
            accessibilityRole="button"
            disabled={generationPdf}
            style={[s.boutonPdf, generationPdf && s.boutonPdfDesactive]}
            onPress={() => void telechargerPdf()}
          >
            {generationPdf ? (
              <View style={s.boutonPdfEnCours}>
                <ActivityIndicator size="small" color="#FFFFFF" />
                <Text style={s.boutonPdfTexte}>
                  {t('Génération du PDF...')}
                </Text>
              </View>
            ) : (
              <Text style={s.boutonPdfTexte}>{t('Télécharger en PDF')}</Text>
            )}
          </Pressable>
          {!!erreurPdf && <Text style={s.erreurPdf}>{erreurPdf}</Text>}
          <View style={s.recu}>
            <View style={s.entete}>
              <Text style={s.marque}>COLLECTA</Text>
              <Text style={s.sousMarque}>
                {t('Justificatif de paiement communal')}
              </Text>
              <View style={s.ligneEntete} />
              <Text style={s.titre}>{t('REÇU DE PAIEMENT')}</Text>
              <Text style={s.original}>{t('JUSTIFICATIF DE PAIEMENT')}</Text>
            </View>

            <View style={s.referenceRecu}>
              <Text style={s.referenceLibelle}>{t('Numéro du reçu')}</Text>
              <Text style={s.referenceValeur}>{recu.numero_recu}</Text>
              <Text
                style={[
                  s.statut,
                  estValide ? s.statutValide : s.statutAnnule,
                ]}
              >
                {t(statutRecu)}
              </Text>
            </View>

            <View style={s.montant}>
              <Text style={s.montantLibelle}>{t('Montant reçu')}</Text>
              <Text style={s.montantValeur}>
                {formatArgent(recu.montant ?? data.montant, locale)}
              </Text>
              {!!dateEmission && (
                <Text style={s.dateEmission}>
                  {t('Émis le')} {dateEmission}
                </Text>
              )}
            </View>

            <View style={s.section}>
              <Text style={s.sectionTitre}>{t('CONTRIBUABLE')}</Text>
              <LigneRecu
                label={t('Nom complet')}
                value={nomContribuable || null}
              />
              <LigneRecu
                label={t('Référence')}
                value={contribuable?.contribuable?.reference}
              />
              <LigneQrCode
                label={t('QR Code du contribuable')}
                value={qrContribuable ?? null}
                getRef={(qr) => {
                  qrCodeRef.current = qr;
                }}
              />
            </View>

            <View style={s.section}>
              <Text style={s.sectionTitre}>{t('DÉTAILS DU PAIEMENT')}</Text>
              <LigneRecu
                label={t('Taxe')}
                value={data.obligation?.taxe?.libelle}
              />
              <LigneRecu label={t('Période')} value={periode || null} />
              <LigneRecu
                label={t('Moyen de paiement')}
                value={data.moyen ? t(MOYENS[data.moyen] ?? data.moyen) : null}
              />
              <LigneRecu
                label={t('Référence transaction')}
                value={data.transaction?.reference_externe}
              />
              <LigneRecu
                label={t('Opérateur')}
                value={
                  data.transaction?.operateur
                    ? t(
                        OPERATEURS[data.transaction.operateur] ??
                          data.transaction.operateur
                      )
                    : null
                }
              />
              <LigneRecu
                label={t('Téléphone')}
                value={data.transaction?.numero_telephone}
              />
              <LigneRecu
                label={t('Enregistré par')}
                value={
                  [data.initiateur?.prenom, data.initiateur?.nom]
                    .filter(Boolean)
                    .join(' ') || null
                }
              />

              <LigneRecu
                label={t('Motif d’annulation')}
                value={recu.motif_annulation}
              />
            </View>

            <View style={s.pied}>
              <Text style={s.piedTitre}>{t('Merci pour votre paiement.')}</Text>
              <Text style={s.piedTexte}>
                {t('Conservez ce reçu comme justificatif de paiement.')}
              </Text>
            </View>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: {
    flexGrow: 1,
    padding: 16,
    backgroundColor: '#EAF0F8',
    alignItems: 'center',
  },
  chargement: { marginTop: 40 },
  boutonPdf: {
    width: '100%',
    maxWidth: 480,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderRadius: 10,
    backgroundColor: '#1D4ED8',
  },
  ligneQr: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  qrBox: {
    padding: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  boutonPdfDesactive: { opacity: 0.7 },
  boutonPdfTexte: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  boutonPdfEnCours: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  erreurPdf: {
    width: '100%',
    maxWidth: 480,
    marginBottom: 12,
    color: '#991B1B',
    fontSize: 12,
    textAlign: 'center',
  },
  erreur: {
    width: '100%',
    maxWidth: 480,
    marginTop: 24,
    padding: 16,
    borderRadius: 12,
    color: '#991B1B',
    backgroundColor: '#FEE2E2',
    textAlign: 'center',
  },
  recu: {
    width: '100%',
    maxWidth: 480,
    overflow: 'hidden',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#D5DEE9',
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  entete: { alignItems: 'center', paddingHorizontal: 20, paddingTop: 24 },
  marque: {
    color: '#17386D',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 2,
  },
  sousMarque: { color: '#64748B', fontSize: 12, marginTop: 4 },
  ligneEntete: {
    width: '100%',
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 18,
  },
  titre: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 1,
  },
  original: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    marginTop: 5,
  },
  referenceRecu: {
    alignItems: 'center',
    padding: 16,
    marginTop: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
  },
  referenceLibelle: { color: '#64748B', fontSize: 11 },
  referenceValeur: {
    color: '#17386D',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 4,
  },
  statut: {
    overflow: 'hidden',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginTop: 9,
  },
  statutValide: { color: '#166534', backgroundColor: '#DCFCE7' },
  statutAnnule: { color: '#991B1B', backgroundColor: '#FEE2E2' },
  montant: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#F8FAFC',
  },
  montantLibelle: { color: '#64748B', fontSize: 12 },
  montantValeur: {
    color: '#17386D',
    fontSize: 30,
    fontWeight: '900',
    marginTop: 3,
  },
  dateEmission: { color: '#64748B', fontSize: 11, marginTop: 7 },
  section: { paddingHorizontal: 18, paddingTop: 18 },
  sectionTitre: {
    color: '#17386D',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  ligne: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  libelle: { flex: 1, color: '#64748B', fontSize: 12 },
  valeur: {
    flex: 1.4,
    color: '#1E293B',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'right',
  },
  pied: {
    alignItems: 'center',
    padding: 18,
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    borderStyle: 'dashed',
  },
  piedTitre: { color: '#17386D', fontSize: 13, fontWeight: '700' },
  piedTexte: {
    color: '#64748B',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 5,
  },
});
