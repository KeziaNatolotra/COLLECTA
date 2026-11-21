import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { api } from '@/api';
import { useAuth } from '@/auth';
import { localeForLanguage, useLanguage } from '@/i18n';

type Obligation = {
  id: number;
  montant_du?: number | string;
  montant_paye?: number | string;
  montant_exonere?: number | string;
  reste_a_payer?: number | string;
  statut?: string;
  taxe?: { libelle?: string };
};

type ContribuableDossier = {
  id: number;
  nom: string;
  prenom?: string | null;
  contribuable?: {
    id: number;
    reference?: string | null;
    raison_sociale?: string | null;
    contribuable_type?: { nom: string } | null;
  } | null;
};

type QrItem = {
  code: string;
  is_active?: boolean;
};

const nombre = (value: number | string | undefined) => {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
};

const resteObligation = (obligation: Obligation) =>
  Math.max(
    0,
    nombre(
      obligation.reste_a_payer ??
        (nombre(obligation.montant_du) -
          nombre(obligation.montant_paye) -
          nombre(obligation.montant_exonere))
    )
  );

const formatArgent = (value: number, locale: string) =>
  `${Math.round(value).toLocaleString(locale)} Ar`;

const messageErreur = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

export default function ContribuableAccueil() {
  const { agent } = useAuth();
  const { t, language } = useLanguage();
  const argent = (value: number) =>
    formatArgent(value, localeForLanguage(language));
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [dossier, setDossier] = useState<ContribuableDossier | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [actualisation, setActualisation] = useState(false);
  const [erreur, setErreur] = useState('');
  const [erreurBadge, setErreurBadge] = useState('');

  const charger = useCallback(async (rafraichir = false) => {
    if (rafraichir) setActualisation(true);
    else setLoading(true);

    setErreur('');
    setErreurBadge('');

    try {
      const [resultatObligations, resultatDossier] = await Promise.allSettled([
        api<Obligation[]>('/api/obligations'),
        agent?.id
          ? api<{ contribuable: ContribuableDossier }>(
              `/api/contribuables/${agent.id}`
            )
          : Promise.resolve(null),
      ]);

      if (resultatObligations.status === 'fulfilled') {
        setObligations(
          Array.isArray(resultatObligations.value)
            ? resultatObligations.value
            : []
        );
      } else {
        setErreur(
          t(messageErreur(
            resultatObligations.reason,
            'Impossible de charger votre situation fiscale.'
          ))
        );
      }

      if (resultatDossier.status === 'rejected') {
        setDossier(null);
        setQrCode(null);
        setErreurBadge(
          t(messageErreur(
            resultatDossier.reason,
            'Impossible de charger votre badge fiscal.'
          ))
        );
      } else {
        const contribuable = resultatDossier.value?.contribuable ?? null;
        setDossier(contribuable);

        const profileId = contribuable?.contribuable?.id;
        if (!profileId) {
          setQrCode(null);
        } else {
          try {
            const liste = await api<QrItem[]>(
              `/api/qr-codes?contribuable_id=${encodeURIComponent(String(profileId))}`
            );
            const actif = Array.isArray(liste)
              ? liste.find((item) => item.is_active)
              : undefined;
            setQrCode(actif?.code ?? null);
          } catch (error: unknown) {
            setQrCode(null);
            setErreurBadge(
              t(messageErreur(error, 'Impossible de charger le QR code.'))
            );
          }
        }
      }
    } finally {
      setLoading(false);
      setActualisation(false);
    }
  }, [agent?.id, t]);

  useFocusEffect(
    useCallback(() => {
      void charger();
    }, [charger])
  );

  const totalDu = obligations.reduce(
    (total, obligation) => total + nombre(obligation.montant_du),
    0
  );
  const reste = obligations.reduce(
    (total, obligation) => total + resteObligation(obligation),
    0
  );
  const nomComplet =
    dossier?.contribuable?.raison_sociale ||
    [dossier?.prenom ?? agent?.prenom, dossier?.nom ?? agent?.nom]
      .filter(Boolean)
      .join(' ') ||
    t('Contribuable');

  return (
    <ScrollView
      style={styles.fond}
      contentContainerStyle={styles.page}
      refreshControl={
        <RefreshControl
          refreshing={actualisation}
          onRefresh={() => void charger(true)}
        />
      }
    >
      <View style={styles.entete}>
        <Text style={styles.marque}>{t('KARATRA MPANDOA HETRA')}</Text>
        <Text style={styles.titre}>{t('Mon badge fiscal')}</Text>
      </View>

      <View style={styles.badge}>
        <View style={styles.identite}>
          <Text style={styles.nomComplet}>{nomComplet}</Text>
          <View style={styles.detailsIdentite}>
            <View style={styles.detailIdentite}>
              <Text style={styles.libelleIdentite}>{t('Référence fiscale')}</Text>
              <Text style={styles.valeurIdentite}>
                {dossier?.contribuable?.reference ?? '—'}
              </Text>
            </View>
            {!!dossier?.contribuable?.contribuable_type?.nom && (
              <View style={styles.detailIdentite}>
                <Text style={styles.libelleIdentite}>
                  {t('Type de contribuable')}
                </Text>
                <Text style={styles.valeurIdentite}>
                  {dossier.contribuable.contribuable_type.nom}
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.qrCarte}>
          <View style={styles.qrCadre}>
            {qrCode ? (
              <QRCode value={qrCode} size={92} />
            ) : (
              <Text style={styles.qrVide}>{t('QR indisponible')}</Text>
            )}
          </View>
          <Text style={styles.qrLegende}>{t('QR code fiscal')}</Text>
        </View>
      </View>

      {!!erreurBadge && (
        <View style={styles.erreurBadge}>
          <Text style={styles.erreurTexte}>{erreurBadge}</Text>
        </View>
      )}

      <View style={styles.enteteResume}>
        <Text style={styles.sectionTitre}>{t('Hetra sy adidy')}</Text>
        <View style={styles.resumeMontants}>
          <Text style={styles.resumeLibelle}>{t('Montant total')}</Text>
          <Text style={styles.resumeTotal}>{argent(totalDu)}</Text>
          <Text style={styles.resumeResteLibelle}>
            {t('Reste total à payer')} : {argent(reste)}
          </Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#2563EB"
          style={styles.chargement}
        />
      ) : (
        <>
          {!!erreur && (
            <View style={styles.erreur}>
              <Text style={styles.erreurTexte}>{erreur}</Text>
              <Pressable onPress={() => void charger()}>
                <Text style={styles.reessayer}>{t('Réessayer')}</Text>
              </Pressable>
            </View>
          )}

          {!erreur && obligations.length === 0 ? (
            <View style={styles.carteVide}>
              <Text style={styles.texteVide}>
                {t('Aucune obligation à afficher.')}
              </Text>
            </View>
          ) : (
            obligations.map((obligation) => (
              <View key={obligation.id} style={styles.obligation}>
                <Text style={styles.titreObligation}>
                  {obligation.taxe?.libelle ??
                    `${t('Obligation')} #${obligation.id}`}
                </Text>
                <View style={styles.montantsObligation}>
                  <View style={styles.colonneMontant}>
                    <Text style={styles.libelleMontant}>{t('Montant dû')}</Text>
                    <Text style={styles.valeurMontant}>
                      {argent(nombre(obligation.montant_du))}
                    </Text>
                  </View>
                  <View style={styles.colonneMontant}>
                    <Text style={styles.libelleMontant}>{t('Reste')}</Text>
                    <Text style={styles.valeurReste}>
                      {argent(resteObligation(obligation))}
                    </Text>
                  </View>
                </View>
                {!!obligation.statut && (
                  <Text style={styles.statut}>
                    {t('Statut')} : {t(obligation.statut)}
                  </Text>
                )}
              </View>
            ))
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fond: { flex: 1, backgroundColor: '#F8FAFC' },
  page: { padding: 16, paddingBottom: 32, gap: 14},
  entete: {
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  marque: {
    color: '#17386D',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  titre: { color: '#1E293B', fontSize: 20, fontWeight: '700', marginTop: 4 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D8E3F0',
  },
  identite: { flex: 1, gap: 14 },
  nomComplet: { color: '#17386D', fontSize: 20, fontWeight: '700' },
  detailsIdentite: { gap: 10 },
  detailIdentite: { gap: 2 },
  libelleIdentite: { color: '#718096', fontSize: 11 },
  valeurIdentite: { color: '#1E293B', fontSize: 13, fontWeight: '600' },
  qrCarte: {
    width: 112,
    alignItems: 'center',
    gap: 7,
    padding: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  qrCadre: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  qrVide: { color: '#94A3B8', fontSize: 11, textAlign: 'center' },
  qrLegende: { color: '#64748B', fontSize: 10, textAlign: 'center' },
  erreurBadge: {
    padding: 11,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
  },
  enteteResume: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
    paddingTop: 2,
  },
  sectionTitre: {
    flex: 1,
    color: '#1E293B',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4,
  },
  resumeMontants: { alignItems: 'flex-end' },
  resumeLibelle: { color: '#64748B', fontSize: 11 },
  resumeTotal: {
    color: '#17386D',
    fontSize: 20,
    fontWeight: '700',
    marginTop: 2,
  },
  resumeResteLibelle: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 4,
    textAlign: 'right',
  },
  chargement: { marginVertical: 28 },
  obligation: {
    padding: 14,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  titreObligation: {
    color: '#1E293B',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  montantsObligation: { flexDirection: 'row', gap: 12 },
  colonneMontant: { flex: 1, gap: 3 },
  libelleMontant: { color: '#718096', fontSize: 11 },
  valeurMontant: { color: '#1E293B', fontSize: 14, fontWeight: '600' },
  valeurReste: { color: '#17386D', fontSize: 14, fontWeight: '700' },
  statut: {
    color: '#64748B',
    fontSize: 11,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  carteVide: {
    padding: 16,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  texteVide: { color: '#64748B', lineHeight: 20 },
  erreur: {
    padding: 13,
    borderRadius: 11,
    backgroundColor: '#FEF2F2',
  },
  erreurTexte: { color: '#991B1B', fontSize: 12, lineHeight: 18 },
  reessayer: {
    color: '#1D4ED8',
    fontWeight: '700',
    marginTop: 10,
  },
});
