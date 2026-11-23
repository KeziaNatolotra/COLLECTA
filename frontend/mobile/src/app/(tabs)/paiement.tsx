import { useFocusEffect, useRouter, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter } from 'react-native';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { api } from '@/api';
import { useCourant } from '@/courant';
import {
  ajouterOperation,
  lireFile,
  OperationHorsLigne,
} from '@/offline/queue';
import {
  lireHistoriqueSynchronise,
  OperationSynchronisee,
} from '@/offline/history';
import { lireFiche } from '@/offline/fiches';
import NetInfo from '@react-native-community/netinfo';
import { confirmerMobileMoney } from '@/offline/confirmation';
import { localeForLanguage, useLanguage } from '@/i18n';
import { useAuth } from '@/auth';
import CollecteurPaiement from '@/components/CollecteurPaiement';

interface Obligation {
  id?: number;
  date_echeance: string | null;
  montant_du: string;
  montant_paye: string;
  montant_exonere?: string;
  reste_a_payer?: string;
  statut: string;
  libelle?: string | null;
  taxe?: { libelle: string | null } | null;
}

interface Paiement {
  id: number;
  montant: number | string;
  moyen: string;
  statut: string;
  reference: string | null;
  created_at: string;
  obligation: { taxe: { libelle: string | null } };
}

interface Situation {
  valide: boolean;
  message?: string;
  contribuable: {
    nom: string;
    prenom: string | null;
    reference: string;
    raison_sociale?: string | null;
  };
  taxes?: Obligation[];
  obligations?: Obligation[];
  derniers_paiements?: Paiement[];
}

const LOGOS_OPERATEURS = {
  mvola: require('../../../assets/images/mvola.png'),
  orange_money: require('../../../assets/images/orange-money.png'),
  airtel_money: require('../../../assets/images/airtel-money.png'),
};

const formatAr = (n: number, locale: string) => `${n.toLocaleString(locale)} Ar`;
const formatJour = (s: string | null | undefined, locale: string) => {
  if (!s) return '—';
  const date = new Date(s);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString(locale);
};
const resteAPayer = (obligation: Obligation) =>
  Math.max(
    0,
    Number(obligation.reste_a_payer ?? (
      Number(obligation.montant_du) -
      Number(obligation.montant_paye) -
      Number(obligation.montant_exonere ?? 0)
    )),
  );

function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function PaiementScreen() {
  const { agent } = useAuth();

  if (agent?.role === 'agent_collecteur') {
    return <CollecteurPaiement />;
  }

  return <PaiementQrScreen />;
}

function PaiementQrScreen() {
  const router = useRouter();
  const { t, language } = useLanguage();
  const locale = localeForLanguage(language);
  const ar = (n: number) => formatAr(n, locale);
  const jour = (s: string | null | undefined) => formatJour(s, locale);
  const { code: codeCourant, setCode } = useCourant();
  const params = useLocalSearchParams<{ code?: string | string[] }>();
  const codeParam = Array.isArray(params.code) ? params.code[0] : params.code;
  const code = codeParam || codeCourant;

  const [data, setData] = useState<Situation | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [operationsLocales, setOperationsLocales] = useState<OperationHorsLigne[]>([]);
  const [historique, setHistorique] = useState<OperationSynchronisee[]>([]);

  // Modal de paiement
  const [obligationChoisie, setObligationChoisie] = useState<Obligation | null>(null);
  const [moyen, setMoyen] = useState<'espece' | 'mobile_money' | null>('espece');
  const [operateur, setOperateur] = useState<'mvola' | 'orange_money' | 'airtel_money' | null>(null);
  const [numero, setNumero] = useState('');

  const charger = useCallback(() => {
    let actif = true;

    async function chargerDonnees() {
      if (!code) {
        setData(null);
        setError('');
        return;
      }

      setCode(code);

      try {
        const [file, anciennes] = await Promise.all([
          lireFile(),
          lireHistoriqueSynchronise(),
        ]);
        if (actif) {
          setOperationsLocales(file);
          setHistorique(anciennes);
        }
      } catch (e) {
        console.warn(
          '[Paiement] Impossible de lire les opérations locales',
          e
        );
      }

      try {
        const d = await api<Situation>(
          `/api/qr-codes-verifier/${encodeURIComponent(code)}`
        );
        if (!actif) return;
        setData(d);
        setError('');
      } catch (e: any) {
        try {
          const locale = await lireFiche<Situation>(code);
          if (!actif) return;

          if (locale?.valide) {
            setData(locale);
            setError('');
          } else {
            setData(null);
            setError(t(e?.message ?? 'Fiche locale indisponible.'));
          }
        } catch {
          if (actif) {
            setData(null);
            setError(t(e?.message ?? 'Impossible de charger la fiche.'));
          }
        }
      }
    }

    chargerDonnees();
    return () => {
      actif = false;
    };
  }, [code, setCode, t]);

  useFocusEffect(charger);
  useEffect(() => { const s = DeviceEventEmitter.addListener('COLLECTA:synchronise', () => { charger(); }); return () => s.remove(); }, [charger]);

  const fermerModal = () => {
    setObligationChoisie(null);
    setMoyen('espece');
    setOperateur(null);
    setNumero('');
  };

  const confirmerPaiement = async () => {
    if (!obligationChoisie || obligationChoisie.id == null || !moyen) return;

    if (moyen === 'mobile_money') {
      if (!operateur) {
        setError(t('Choisissez un opérateur Mobile Money.'));
        return;
      }
      if (!numero || numero.replace(/\s/g, '').length < 9) {
        setError(t('Saisissez le numéro Mobile Money du contribuable.'));
        return;
      }
    }

    setBusy(true);
    setError('');
    setMessage('');

    const reste = resteAPayer(obligationChoisie);
    const clientId = uuid();
    const maintenant = new Date().toISOString();

    try {
      const connexion = await NetInfo.fetch();
      const enLigne = connexion.isConnected === true;

      if (enLigne) {
        // Tentative en ligne
        try {
          const paiementCree = await api<any>('/api/paiements', {
            method: 'POST',
            body: {
              obligation_id: obligationChoisie.id,
              montant: reste,
              moyen,
              operateur: moyen === 'mobile_money' ? operateur : null,
              numero_telephone: moyen === 'mobile_money' ? numero.replace(/\s/g, '') : null,
              client_operation_id: clientId,
            },
          });
          try { if (moyen === 'mobile_money') await confirmerMobileMoney(paiementCree); setMessage(t('Paiement effectue avec succes.')); } catch (e: any) { setMessage(t('Paiement enregistre, en attente de confirmation.')); }
          fermerModal();
          charger();
          return;
        } catch (e: any) {
          // Si échec réseau → on bascule en hors ligne
          if (!(e?.status === 0 || e?.message?.includes('répond pas'))) {
            throw e;
          }
        }
      }

      // Mode hors ligne (ou bascule)
      await ajouterOperation({
        id: clientId,
        type: 'paiement',
        donnees: {
          client_operation_id: clientId,
          obligation_id: obligationChoisie.id,
          montant: reste,
          moyen,
          operateur: moyen === 'mobile_money' ? operateur : null,
          numero_telephone: moyen === 'mobile_money' ? numero.replace(/\s/g, '') : null,
          effectue_at: maintenant,
        },
        statut: 'en_attente',
        tentatives: 0,
      });

      const fileActualise = await lireFile();
      setOperationsLocales(fileActualise);

      setMessage(
        moyen === 'espece'
          ? t('Paiement en espèces enregistré localement. Il sera synchronisé dès le retour d’internet.')
          : t('Paiement Mobile Money enregistré localement. Il sera synchronisé dès le retour d’internet.')
      );
      fermerModal();
    } catch (e: any) {
      setError(t(e?.message ?? "Impossible d'enregistrer le paiement."));
    } finally {
      setBusy(false);
    }
  };

  if (!code) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>{t('Aucun contribuable scanné')}</Text>
        <Text style={styles.muted}>{t('Scannez d’abord le QR Code du contribuable.')}</Text>
        <Pressable style={styles.button} onPress={() => router.push('/scan')}>
          <Text style={styles.buttonText}>📷 {t('Scanner')}</Text>
        </Pressable>
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>❌ {error}</Text>
      </View>
    );
  }

  if (!data) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>{t('Chargement...')}</Text>
      </View>
    );
  }

  if (!data.valide) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>❌ {t(data.message ?? 'QR Code invalide.')}</Text>
      </View>
    );
  }

  const obligations = Array.isArray(data.taxes)
    ? data.taxes
    : Array.isArray(data.obligations)
      ? data.obligations
      : [];
  const impayees = obligations.filter(
    (o) => o.id != null && resteAPayer(o) > 0
  );

  const identifiantsObligations = new Set(
    obligations.flatMap((o) => o.id == null ? [] : [o.id])
  );

  const operationsLocalesUniques = new Map<string, OperationHorsLigne | OperationSynchronisee>();

  for (const op of [
    ...operationsLocales,
    ...historique,
  ]) {
    if (
      op.type === 'paiement' &&
      identifiantsObligations.has(op.donnees.obligation_id ?? -1)
    ) {
      operationsLocalesUniques.set(op.id, op);
    }
  }

  const paiementsServeur = (data.derniers_paiements ?? [])
    .filter((p) => p.statut === 'succes')
    .map((p) => ({
      id: `serveur-${p.id}`,
      montant: Number(p.montant),
      date: p.created_at,
      taxe: p.obligation?.taxe?.libelle ?? t('Taxe'),
      statut: 'Enregistré',
    }));

  const paiementsLocaux = Array.from(operationsLocalesUniques.values()).map((op) => {
    const obligation = obligations.find(
      (item) => item.id === op.donnees.obligation_id
    );

    return {
      id: op.id,
      montant: Number(op.donnees.montant ?? 0),
      date: op.donnees.effectue_at,
      taxe: obligation?.taxe?.libelle ?? t('Taxe'),
      statut: op.statut === 'en_attente'
        ? t('Enregistré localement — en attente de synchronisation')
        : t('Enregistré'),
    };
  });

  const dateDuJour = (date: string) => {
    const d = new Date(date);
    return Number.isNaN(d.getTime()) ? date : d.toLocaleDateString(locale);
  };

  const paiementsConnus = [
    ...paiementsServeur,
    ...paiementsLocaux.filter((local) =>
      !paiementsServeur.some((serveur) =>
        serveur.montant === local.montant &&
        serveur.taxe === local.taxe &&
        dateDuJour(serveur.date) === dateDuJour(local.date)
      )
    ),
  ].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  return (
    <>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.lastOperation}>
          <Text style={styles.sectionTitle}>{t('Historique des paiements')}</Text>

          <View style={styles.historyCard}>
            <Text style={styles.cardTitle}>
              {data.contribuable.raison_sociale ||
                [data.contribuable.nom, data.contribuable.prenom].filter(Boolean).join(' ')}
            </Text>
            <Text style={styles.muted}>
              {t('Référence')} : {data.contribuable.reference}
            </Text>

            {obligations.map((o, index) => (
              <View key={`${o.id}-${index}`}>
                <Text style={styles.cardTitle}>
                  {o.taxe?.libelle ?? o.libelle ?? t('Taxe')}
                </Text>
                <Text>{t('Échéance')} : {jour(o.date_echeance)}</Text>
                <Text style={styles.bold}>
                  {t('Reste à payer')} : {ar(resteAPayer(o))}
                </Text>
              </View>
            ))}
          </View>

          {paiementsConnus.map((paiement) => (
            <View key={paiement.id} style={styles.historyCard}>
              <Text style={styles.cardTitle}>
                {data.contribuable.nom} {data.contribuable.prenom ?? ''}
              </Text>
              <Text>{t('Paiement de')} {ar(paiement.montant)}</Text>
              <Text>{paiement.taxe}</Text>
              <Text style={styles.muted}>{jour(paiement.date)}</Text>
              <Text style={styles.ok}>{paiement.statut}</Text>
            </View>
          ))}
        </View>


        <Text style={styles.sectionTitle}>{t('Obligations et paiements')}</Text>

        {obligations.map((o, index) => {
          const reste = resteAPayer(o);
          const payable =
            o.id != null &&
            reste > 0 &&
            impayees.some((item) => item.id === o.id);

          return (
            <View key={`${o.id}-${index}`} style={styles.card}>
              <Text style={styles.cardTitle}>
                {o.taxe?.libelle ?? o.libelle ?? t('Taxe')}
              </Text>
              <Text>{t('Échéance')} : {jour(o.date_echeance)}</Text>
              <Text>
                {t('Montant dû')} : {ar(Number(o.montant_du))}
              </Text>
              <Text>
                {t('Déjà payé')} : {ar(Number(o.montant_paye))}
              </Text>
              <Text style={styles.bold}>
                {t('Reste à payer')} : {ar(reste)}
              </Text>

              {payable ? (
                <Pressable
                  style={styles.button}
                  disabled={busy}
                  onPress={() => {
                    setError('');
                    setMessage('');
                    setMoyen('espece');
                    setOperateur(null);
                    setNumero('');
                    setObligationChoisie(o);
                  }}
                >
                  <Text style={styles.buttonText}>{t('À payer')}</Text>
                </Pressable>
              ) : (
                <Text style={styles.muted}>
                  {t(reste <= 0 ? 'Déjà payé' : 'Non payable')}
                </Text>
              )}
            </View>
          );
        })}

        {message !== '' && <Text style={styles.ok}>{message}</Text>}
        {error !== '' && <Text style={styles.error}>{error}</Text>}

      </ScrollView>

      {/* ========== MODAL DE PAIEMENT ========== */}
      <Modal visible={!!obligationChoisie} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>{t('Mode de paiement')}</Text>

            {obligationChoisie && (
              <Text style={styles.muted}>
                {obligationChoisie.taxe?.libelle ?? obligationChoisie.libelle ?? t('Taxe')} —{' '}
                {ar(resteAPayer(obligationChoisie))}
              </Text>
            )}

            {/* Choix Espèces / Mobile Money */}
            <View style={styles.row}>
              <Pressable
                style={[styles.choix, moyen === 'espece' && styles.choixActif]}
                onPress={() => setMoyen('espece')}
              >
                <Text style={moyen === 'espece' ? styles.choixTexteActif : styles.choixTexte}>
                  {t('Espèces')}
                </Text>
              </Pressable>

            </View>

            {/* Détails Mobile Money */}
            {moyen === 'mobile_money' && (
              <>
                <Text style={styles.label}>{t('Opérateur')}</Text>
                <View style={styles.row}>
                  {(['mvola', 'orange_money', 'airtel_money'] as const).map((op) => (
                    <Pressable
                      key={op}
                      accessibilityRole="radio"
                      accessibilityLabel={
                        op === 'mvola' ? 'MVola' : op === 'orange_money' ? 'Orange Money' : 'Airtel Money'
                      }
                      accessibilityState={{ selected: operateur === op }}
                      style={[
                        styles.choixPetit,
                        operateur === op && styles.choixOperateurActif,
                      ]}
                      onPress={() => setOperateur(op)}
                    >
                      <Image
                        source={LOGOS_OPERATEURS[op]}
                        style={styles.logoOperateur}
                        resizeMode="contain"
                      />
                      <Text
                        style={
                          operateur === op
                            ? styles.choixOperateurTexteActif
                            : styles.choixOperateurTexte
                        }
                      >
                        {op === 'mvola'
                          ? 'MVola'
                          : op === 'orange_money'
                          ? 'Orange Money'
                          : 'Airtel'}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={styles.label}>{t('Numéro du contribuable')}</Text>
                <TextInput
                  style={styles.input}
                  placeholder="034 xx xxx xx"
                  accessibilityLabel={t('Numéro du contribuable')}
                  keyboardType="phone-pad"
                  value={numero}
                  onChangeText={setNumero}
                />
              </>
            )}

            {error !== '' && <Text style={styles.error}>{error}</Text>}

            <View style={styles.row}>
              <Pressable style={styles.btnAnnuler} onPress={fermerModal} disabled={busy}>
                <Text style={styles.btnAnnulerTexte}>{t('Annuler')}</Text>
              </Pressable>

              <Pressable
                style={[styles.btnConfirmer, (!moyen || busy) && styles.disabled]}
                onPress={confirmerPaiement}
                disabled={!moyen || busy}
              >
                <Text style={styles.buttonText}>
                  {t(busy ? 'Enregistrement...' : 'Confirmer')}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  content: { padding: 16, gap: 10, maxWidth: 480, width: '100%', alignSelf: 'center' },
  title: { fontSize: 18, fontWeight: '700' },
  muted: { color: '#64748B', textAlign: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 8, padding: 12, gap: 4 },
  cardTitle: { fontWeight: '700' },
  pending: { color: '#956B12', fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#1E3A8A' },
  lastOperation: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    gap: 10,
  },
  historyCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    padding: 12,
    gap: 4,
  },
  bold: { fontWeight: '700' },
  button: {
    backgroundColor: '#1D4ED8',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 6,
  },
  buttonText: { color: '#fff', fontWeight: '600' },
  disabled: { opacity: 0.5 },
  ok: { color: '#2563EB', fontWeight: '600' },
  error: { color: '#c0392b', textAlign: 'center' },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    gap: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  row: { flexDirection: 'row', gap: 8 },
  choix: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  choixPetit: {
    flex: 1,
    minWidth: 0,
    height: 96,
    padding: 6,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#fff',
  },
  choixOperateurActif: { backgroundColor: '#EFF6FF', borderColor: '#1D4ED8' },
  logoOperateur: { width: '100%', height: 62 },
  choixOperateurTexte: { fontSize: 11, fontWeight: '600', color: '#334155' },
  choixOperateurTexteActif: { fontSize: 11, fontWeight: '700', color: '#1D4ED8' },
  choixActif: { backgroundColor: '#1D4ED8', borderColor: '#1D4ED8' },
  choixTexte: { fontWeight: '600', color: '#334155' },
  choixTexteActif: { fontWeight: '600', color: '#fff' },
  label: { fontWeight: '600', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  btnAnnuler: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  btnAnnulerTexte: { fontWeight: '600', color: '#64748B' },
  btnConfirmer: {
    flex: 1,
    backgroundColor: '#1D4ED8',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
});
