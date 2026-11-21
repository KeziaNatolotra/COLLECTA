import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState, useEffect} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View, DeviceEventEmitter} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { api } from '@/api';
import { lireFile, OperationHorsLigne } from '@/offline/queue';
import { lireFichesSynchronisees } from '@/offline/fiches';
import BlocHorsLigne from '@/offline/BlocHorsLigne';
import useRetards from '@/offline/useRetards';
import BoutonVerifierRecu from '@/offline/BoutonVerifierRecu';
import LogoCollecta from '@/offline/LogoCollecta';
import { useAuth } from '@/auth';
import { ClipboardList, TriangleAlert, ScanLine } from 'lucide-react-native';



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
  const retards = useRetards();
  const router = useRouter();
  const [controles, setControles] = useState<Controle[]>([]);
  const [paiements, setPaiements] = useState<PaiementAccueil[]>([]);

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

  const [operationsEnAttente, setOperationsEnAttente] = useState<OperationHorsLigne[]>([]);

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
            throw new Error('Format de réponse des contrôles inattendu.');
          }

          setControles(data);
          setError('');
          await AsyncStorage.setItem(CLE_CONTROLES, JSON.stringify(data));
          console.log('[ACCUEIL] Liste actualisée après synchronisation :', data.length);
        } catch (e) {
          console.warn('[ACCUEIL] Actualisation après synchronisation échouée :', e);
        }
      }
    );

    return () => subscription.remove();
  }, []);


  const [error, setError] = useState('');
  const CLE_CONTROLES = '@COLLECTA/controles_synchronises';

  const ouvrirFicheControle = async (controle: Controle) => {
    try {
      const fiches = await lireFichesSynchronisees();
      const fiche = fiches.find(
        (f) => f.contribuable.id === controle.contribuable?.id
      );

      if (!fiche) {
        Alert.alert(
          'Fiche indisponible',
          "Cette fiche n'est pas encore enregistrée sur ce téléphone. Connectez-vous et scannez le QR Code du contribuable pour pouvoir la consulter hors ligne."
        );
        return;
      }

      router.push({ pathname: '/fiche', params: { code: fiche.code } });
    } catch {
      Alert.alert(
        'Erreur',
        'Impossible de lire les fiches enregistrées sur le téléphone.'
      );
    }
  };

  const ouvrirHistoriquePaiement = async (paiement: PaiementAccueil) => {
    try {
      const reference =
        paiement.obligation?.contribuable?.contribuable?.reference;

      if (!reference) {
        Alert.alert(
          'Contribuable introuvable',
          "La référence du contribuable n'est pas disponible pour ce paiement."
        );
        return;
      }

      const fiches = await lireFichesSynchronisees();
      const fiche = fiches.find(
        (f) => f.contribuable.reference === reference
      );

      if (!fiche) {
        Alert.alert(
          'Fiche indisponible',
          "Scannez le QR Code de ce contribuable sur ce téléphone avant d'ouvrir son historique de paiements."
        );
        return;
      }

      router.push({
        pathname: '/(tabs)/paiement',
        params: { code: fiche.code },
      });
    } catch {
      Alert.alert('Erreur', "Impossible d'ouvrir l'historique des paiements.");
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
            setError(e instanceof Error ? e.message : 'Impossible de lire les opérations locales.');
          }
        }
        let controlesEnCache: Controle[] = [];

        try {
          const contenu = await AsyncStorage.getItem(CLE_CONTROLES);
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
            throw new Error('Format de réponse des contrôles inattendu.');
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
            await AsyncStorage.setItem(CLE_CONTROLES, JSON.stringify(data));
          } catch (e) {
            console.warn('Impossible de sauvegarder les contrôles localement.', e);
          }
        } catch (e) {
          if (actif) {
            if (controlesEnCache.length > 0) {
              setError('');
            } else {
              setError(e instanceof Error ? e.message : 'Impossible de charger les opérations.');
            }
          }
        }
      };

      charger();

      return () => {
        actif = false;
      };
    }, [agent])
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
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <LogoCollecta avecNom />
            <BlocHorsLigne />
            <BoutonVerifierRecu />
          </View>
          <Pressable onPress={logout}>
            <Text style={styles.logout}>Déconnexion</Text>
          </Pressable>
        </View>

        <View style={styles.row}>
          <View style={styles.stat}>
            <ClipboardList color={VERT} size={22} />
            <Text style={styles.statValue}>{duJour.length}</Text>
            <Text style={styles.muted}>Contrôles du jour</Text>
          </View>
          <View style={styles.stat}>
            <TriangleAlert color={ROUGE} size={22} />
            <Text style={styles.statValue}>{enRetard}</Text>
            <Text style={styles.muted}>En retard</Text>
          </View>
        </View>

        <Pressable style={styles.scanButton} onPress={() => router.push('/scan')}>
          <ScanLine color="#FFFFFF" size={32} />
          <Text style={styles.scanTitle}>Scanner un contribuable</Text>
          <Text style={styles.scanSub}>Identifier et consulter sa situation</Text>
        </Pressable>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Dernières opérations</Text>

          {error ? <Text style={styles.error}>{error}</Text> : null}
          {!error && dernieres.length === 0 && (
            <Text style={styles.muted}>Aucune opération pour le moment.</Text>
          )}

          {dernieres.map((c) => (
            <Pressable
              key={c.id}
              style={styles.item}
              onPress={() => ouvrirFicheControle(c)}
            >
              <View style={styles.itemText}>
                <Text style={styles.itemTitle}>
                  Contrôle — {c.contribuable?.raison_sociale ||
                    [c.contribuable?.user?.nom, c.contribuable?.user?.prenom]
                      .filter(Boolean).join(' ') ||
                    c.contribuable?.reference ||
                    'Contribuable'}
                </Text>
                <Text style={styles.muted}>
                  {RESULTAT[c.resultat] ?? c.resultat} · {lireDate(c.effectue_at).toLocaleString('fr-FR')}
                </Text>
              </View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Synchronisé</Text>
              </View>
            </Pressable>
          ))}

          {paiements.slice(0, 3).map((p) => {
            const compte = p.obligation?.contribuable;
            const profil = compte?.contribuable;
            const nom = profil?.raison_sociale ||
              [compte?.nom, compte?.prenom].filter(Boolean).join(' ') ||
              profil?.reference ||
              'Contribuable';
            const date = p.effectue_at || p.created_at;
            const statut = p.statut === 'pending'
              ? 'En attente de confirmation'
              : p.statut === 'confirmed' || p.statut === 'completed'
                ? 'Confirmé'
                : p.statut;

            return (
              <Pressable
                key={`paiement-${p.id}`}
                style={styles.item}
                onPress={() => ouvrirHistoriquePaiement(p)}
              >
                <View style={styles.itemText}>
                  <Text style={styles.itemTitle}>Paiement — {nom}</Text>
                  <Text style={styles.muted}>
                    {Number(p.montant).toLocaleString('fr-FR')} Ar
                    {' · '}
                    {date ? lireDate(date).toLocaleString('fr-FR') : 'Date indisponible'}
                  </Text>
                  <Text style={styles.muted}>{statut}</Text>
                </View>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>Paiement</Text>
                </View>
              </Pressable>
            );
          })}

          <View style={styles.divider} />

          <View style={styles.item}>
            <View style={styles.itemText}>
              <Text style={styles.cardTitle}>Synchronisation</Text>
              <Text style={styles.muted}>
                {operationsEnAttente.length === 0
                  ? 'Aucune opération en attente'
                  : `${operationsEnAttente.length} opération(s) en attente`}
              </Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {operationsEnAttente.length === 0 ? 'À jour' : 'À synchroniser'}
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
