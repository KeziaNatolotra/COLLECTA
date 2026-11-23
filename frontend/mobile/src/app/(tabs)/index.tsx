import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState, useEffect} from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View, DeviceEventEmitter} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api } from '@/api';
import { lireFile, OperationHorsLigne } from '@/offline/queue';
import { lireFichesSynchronisees } from '@/offline/fiches';
import BlocHorsLigne from '@/offline/BlocHorsLigne';
import useRetards from '@/offline/useRetards';
import CarteControle from '@/offline/CarteControle';
import BoutonVerifierRecu from '@/offline/BoutonVerifierRecu';
import EnTeteSalutation from '@/offline/EnTeteSalutation';
import LogoCollecta from '@/offline/LogoCollecta';
import { useAuth } from '@/auth';
import { ClipboardList, TriangleAlert, ScanLine } from 'lucide-react-native';
import { localeForLanguage, useLanguage } from '@/i18n';
import {
  enregistrerValeurLocale,
  lireValeurLocale,
} from '@/offline/storage';



interface Controle {
  id: number;
  resultat: string;
  effectue_at: string;
  contribuable: {
    id: number;
    raison_sociale?: string | null;
    reference?: string | null;
    user?: {
      nom?: string | null;
      prenom?: string | null;
    } | null;
  } | null;
}

interface PaiementAccueil {
  id: number;
  montant: string | number;
  moyen: string;
  statut: string;
  transaction?: {
    operateur?: string | null;
    numero_telephone?: string | null;
    statut?: string | null;
  } | null;
  effectue_at?: string | null;
  created_at?: string | null;
  obligation?: {
    contribuable?: {
      nom?: string | null;
      prenom?: string | null;
      contribuable?: {
        reference?: string | null;
        raison_sociale?: string | null;
      } | null;
    } | null;
    taxe?: {
      nom?: string | null;
      libelle?: string | null;
    } | null;
  } | null;
}

const RESULTAT: Record<string, string> = {
  conforme: 'Conforme',
  paiement_a_effectuer: 'Paiement à effectuer',
  retard: 'En retard',
  non_identifie: 'Non identifié',
  anomalie: 'Anomalie',
};

const VERT = '#2563EB';
const VERT_FONCE = '#1E3A8A';
const TEXTE = '#0F172A';
const GRIS = '#64748B';
const ROUGE = '#c0392b';

// Laravel renvoie des microsecondes : on les retire pour que la date soit lue partout.
const lireDate = (s: string) => new Date(s);

export default function HomeScreen() {
  const { agent, loading, logout } = useAuth();
  const { t, language } = useLanguage();
  const retards = useRetards();
  const router = useRouter();
  const [controles, setControles] = useState<Controle[]>([]);
  const [paiements, setPaiements] = useState<PaiementAccueil[]>([]);
  const [operationsEnAttente, setOperationsEnAttente] = useState<OperationHorsLigne[]>([]);
  const [error, setError] = useState('');
  const CLE_CONTROLES = '@COLLECTA/controles_synchronises';

  useEffect(() => {
    let actif = true;

    const chargerPaiements = async () => {
      try {
        const reponse = await api<any>('/api/paiements');
        const data = Array.isArray(reponse)
          ? reponse
          : Array.isArray(reponse?.data)
            ? reponse.data
            : [];

        if (actif) setPaiements(data);
      } catch (e) {
        console.warn('[ACCUEIL] Chargement des paiements impossible :', e);
      }
    };

    void chargerPaiements();

    const subscription = DeviceEventEmitter.addListener(
      'COLLECTA:synchronise',
      () => { void chargerPaiements(); }
    );

    return () => {
      actif = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(
      'COLLECTA:controles-synchronises',
      async () => {
        try {
          const reponse = await api<any>('/api/controles');
          console.log('[ACCUEIL] Réponse API après synchronisation :', JSON.stringify(reponse).slice(0, 2500));
          const data = Array.isArray(reponse)
            ? reponse
            : Array.isArray(reponse?.data)
              ? reponse.data
              : null;

          if (!data) {
            throw new Error(t('Format de réponse des contrôles inattendu.'));
          }

          setControles(data);
          setError('');
          await enregistrerValeurLocale(CLE_CONTROLES, JSON.stringify(data));
          console.log('[ACCUEIL] Liste actualisée après synchronisation :', data.length);
        } catch (e) {
          console.warn('[ACCUEIL] Actualisation après synchronisation échouée :', e);
        }
      }
    );

    return () => subscription.remove();
  }, [t]);


  const ouvrirFicheControle = async (controle: Controle) => {
    try {
      const fiches = await lireFichesSynchronisees();
      const fiche = fiches.find(
        (f) => f.contribuable.id === controle.contribuable?.id
      );

      if (!fiche) {
        Alert.alert(
          t('Fiche indisponible'),
          t("Cette fiche n'est pas encore enregistrée sur ce téléphone. Connectez-vous et scannez le QR Code du contribuable pour pouvoir la consulter hors ligne.")
        );
        return;
      }

      router.push({ pathname: '/fiche', params: { code: fiche.code } });
    } catch {
      Alert.alert(
        t('Erreur'),
        t('Impossible de lire les fiches enregistrées sur le téléphone.')
      );
    }
  };

  const ouvrirHistoriquePaiement = async (paiement: PaiementAccueil) => {
    try {
      const reference =
        paiement.obligation?.contribuable?.contribuable?.reference;

      if (!reference) {
        Alert.alert(
          t('Contribuable introuvable'),
          t("La référence du contribuable n'est pas disponible pour ce paiement.")
        );
        return;
      }

      const fiches = await lireFichesSynchronisees();
      const fiche = fiches.find(
        (f) => f.contribuable.reference === reference
      );

      if (!fiche) {
        Alert.alert(
          t('Fiche indisponible'),
          t("Scannez le QR Code de ce contribuable sur ce téléphone avant d'ouvrir son historique de paiements.")
        );
        return;
      }

      router.push({
        pathname: '/(tabs)/paiement',
        params: { code: fiche.code },
      });
    } catch {
      Alert.alert(t('Erreur'), t("Impossible d'ouvrir l'historique des paiements."));
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (!agent) return;

      let actif = true;

      const charger = async () => {
        try {
          const locales = await lireFile();
          if (actif) setOperationsEnAttente(locales);
        } catch (e) {
          if (actif) {
            setError(e instanceof Error ? t(e.message) : t('Impossible de lire les opérations locales.'));
          }
        }
        let controlesEnCache: Controle[] = [];

        try {
          const contenu = await lireValeurLocale(CLE_CONTROLES);
          if (contenu) {
            controlesEnCache = JSON.parse(contenu) as Controle[];
            if (actif) setControles(controlesEnCache);
          }
        } catch {
          controlesEnCache = [];
        }

        try {
          const reponse = await api<{ data: Controle[] }>('/api/controles');
          console.log('[ACCUEIL] Réponse API au chargement :', JSON.stringify(reponse).slice(0, 2500));
          if (!actif) return;

          const data = Array.isArray(reponse) ? reponse : reponse.data;
          if (!Array.isArray(data)) {
            throw new Error(t('Format de réponse des contrôles inattendu.'));
          }

          console.log('[ACCUEIL] Contrôles reçus :', JSON.stringify(data.map((c) => ({
            id: c.id,
            resultat: c.resultat,
            effectue_at: c.effectue_at,
            contribuable: c.contribuable,
          }))));
          setControles(data);
          setError('');

          try {
            await enregistrerValeurLocale(CLE_CONTROLES, JSON.stringify(data));
          } catch (e) {
            console.warn('Impossible de sauvegarder les contrôles localement.', e);
          }
        } catch (e) {
          if (actif) {
            if (controlesEnCache.length > 0) {
              setError('');
            } else {
              setError(e instanceof Error ? t(e.message) : t('Impossible de charger les opérations.'));
            }
          }
        }
      };

      charger();

      return () => {
        actif = false;
      };
    }, [agent, t, setError])
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!agent) return <Redirect href="/login" />;

  const aujourdhui = new Date().toDateString();
  const duJour = controles.filter((c) => lireDate(c.effectue_at).toDateString() === aujourdhui);
  const enRetard = retards;
  const dernieres = controles.slice(0, 3);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.fixedHeader}>
        <EnTeteSalutation />
        <BlocHorsLigne afficherZone afficherLien={false} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View>
          <BlocHorsLigne afficherZone={false} afficherLien />
          <BoutonVerifierRecu />
        </View>

        <View style={styles.row}>
          <View style={styles.stat}>
            <ClipboardList color={VERT} size={22} />
            <Text style={styles.statValue}>{duJour.length}</Text>
            <Text style={styles.muted}>{t('Contrôles du jour')}</Text>
          </View>
          <View style={styles.stat}>
            <TriangleAlert color={ROUGE} size={22} />
            <Text style={styles.statValue}>{enRetard}</Text>
            <Text style={styles.muted}>{t('En retard')}</Text>
          </View>
        </View>

        <Pressable style={styles.scanButton} onPress={() => router.push('/scan')}>
          <ScanLine color="#FFFFFF" size={32} />
          <Text style={styles.scanTitle}>{t('Scanner un contribuable')}</Text>
          <Text style={styles.scanSub}>{t('Identifier et consulter sa situation')}</Text>
        </Pressable>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('Dernières opérations')}</Text>

          {error ? <Text style={styles.error}>{error}</Text> : null}
          {!error && dernieres.length === 0 && (
            <Text style={styles.muted}>{t('Aucune opération pour le moment.')}</Text>
          )}

          {dernieres.map((c) => (
            <CarteControle key={c.id} controle={c} />
          ))}

          {paiements.slice(0, 3).map((p) => {
            const compte = p.obligation?.contribuable;
            const profil = compte?.contribuable;
            const nom = profil?.raison_sociale ||
              [compte?.nom, compte?.prenom].filter(Boolean).join(' ') ||
              profil?.reference ||
              t('Contribuable');
            const date = p.effectue_at || p.created_at;

            const moyenPaiement = p.moyen === 'espece'
              ? t('Espèces')
              : p.moyen === 'mobile_money'
                ? ({
                    mvola: 'MVola',
                    orange_money: 'Orange Money',
                    airtel_money: 'Airtel Money',
                  }[p.transaction?.operateur ?? ''] || t('Mobile Money'))
                : p.moyen;

            const statut = p.statut === 'pending'
              ? t('En attente de confirmation')
              : p.statut === 'confirmed' || p.statut === 'completed' || p.statut === 'succes'
                ? t('Confirmé')
                : t(p.statut);

            return (
              <Pressable
                key={`paiement-${p.id}`}
                style={styles.item}
                onPress={() => ouvrirHistoriquePaiement(p)}
              >
                <View style={styles.itemText}>
                  <Text style={styles.itemTitle}>{t('Paiement')} — {nom}</Text>
                  <Text style={styles.muted}>
                    {Number(p.montant).toLocaleString(localeForLanguage(language))} Ar
                    {' · '}
                    {date ? lireDate(date).toLocaleString(localeForLanguage(language)) : t('Date indisponible')}
                  </Text>
                  <Text style={styles.muted}>{t('Moyen')} : {moyenPaiement}</Text>
                  <Text style={styles.muted}>{t('Statut')} : {statut}</Text>
                </View>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{t('Paiement')}</Text>
                </View>
              </Pressable>
            );
          })}

          <View style={styles.divider} />

          <View style={styles.item}>
            <View style={styles.itemText}>
              <Text style={styles.cardTitle}>{t('Synchronisation')}</Text>
              <Text style={styles.muted}>
                {operationsEnAttente.length === 0
                  ? t('Aucune opération en attente')
                  : `${operationsEnAttente.length} ${t('opération(s) en attente')}`}
              </Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {t(operationsEnAttente.length === 0 ? 'À jour' : 'À synchroniser')}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#EFF6FF' },
  fixedHeader: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 8,
    backgroundColor: '#F0F0F0',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, gap: 14, maxWidth: 480, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  brand: { color: VERT, fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  hello: { color: VERT_FONCE, fontSize: 24, fontWeight: '700' },
  muted: { color: GRIS, fontSize: 13 },
  logout: { color: GRIS, fontSize: 13, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 12 },
  stat: { flex: 1, backgroundColor: '#fff', borderRadius: 14, padding: 14, gap: 2 },
  statValue: { color: TEXTE, fontSize: 28, fontWeight: '700' },
  scanButton: {
    backgroundColor: VERT,
    borderRadius: 14,
    paddingVertical: 28,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 4,
  },
  scanTitle: { color: '#fff', fontSize: 20, fontWeight: '700' },
  scanSub: { color: '#DBEAFE', fontSize: 13 },
  card: { backgroundColor: '#fff', borderRadius: 14, padding: 14, gap: 10 },
  cardTitle: { color: TEXTE, fontSize: 16, fontWeight: '700' },
  item: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  itemText: { flex: 1, gap: 2 },
  itemTitle: { color: TEXTE, fontSize: 14, fontWeight: '600' },
  divider: { height: 1, backgroundColor: '#DBEAFE' },
  badge: { backgroundColor: '#DBEAFE', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { color: VERT, fontSize: 12, fontWeight: '600' },
  error: { color: ROUGE, fontSize: 13 },
});
