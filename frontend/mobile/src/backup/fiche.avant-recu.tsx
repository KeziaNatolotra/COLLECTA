import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, DeviceEventEmitter, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api } from '@/api';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

import { useRouter } from 'expo-router';
import { Pressable } from 'react-native';

import { sauvegarderFiche, lireFiche } from '@/offline/fiches';
import { useCourant } from '@/courant';


interface Obligation {
  id: number;
  periode_debut: string;
  periode_fin: string | null;
  date_echeance: string;
  montant_du: string;
  montant_paye: string;
  statut: string;
  taxe: { libelle: string };
}

interface Paiement {
  id: number;
  montant: string;
  statut: string;
  created_at: string;
  obligation: { taxe: { libelle: string } };
}

interface Situation {
  valide: boolean;
  message?: string;
  contribuable: {
  id: number;
  nom: string;
  prenom: string | null;
  reference: string;
  activite: string | null;
};
  obligations: Obligation[];
  derniers_paiements: Paiement[];
}

const STATUT_OBLIGATION: Record<string, string> = {
  a_payer: 'À payer',
  partiellement_payee: 'Partiellement payé',
  payee: 'Payé',
  exonere: 'Exonéré',
  annule: 'Annulé',
  en_retard: 'En retard',
};

const STATUT_PAIEMENT: Record<string, string> = {
  pending: 'En attente',
  succes: 'Confirmé',
  reussi: 'Confirmé',
  echec: 'Échoué',
};

const VERT = '#2563EB';
const JAUNE = '#B98B2E';
const ROUGE = '#c0392b';
const GRIS = '#7A7264';

const ar = (n: number) => `${n.toLocaleString('fr-FR')} Ar`;
const jour = (s: string) => new Date(s).toLocaleDateString('fr-FR');
const reste = (o: Obligation) => Number(o.montant_du) - Number(o.montant_paye);

const periode = (o: Obligation) => {
  const debut = jour(o.periode_debut);
  return !o.periode_fin || jour(o.periode_fin) === debut ? debut : `${debut} → ${jour(o.periode_fin)}`;
};

const enRetard = (o: Obligation) =>
  (o.statut === 'a_payer' || o.statut === 'partiellement_payee') &&
  new Date(o.date_echeance) < new Date(new Date().toDateString());

const couleurObligation = (o: Obligation) => {
  if (enRetard(o)) return ROUGE;
  if (o.statut === 'payee') return VERT;
  if (o.statut === 'a_payer' || o.statut === 'partiellement_payee') return JAUNE;
  return GRIS;
};

const couleurPaiement = (statut: string) =>
  statut === 'succes' || statut === 'reussi' ? VERT : statut === 'pending' ? JAUNE : ROUGE;

function Badge({ texte, couleur }: { texte: string; couleur: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: couleur }]}>
      <Text style={styles.badgeText}>{texte}</Text>
    </View>
  );
}

export default function FicheScreen() {
  const router = useRouter();
  const { setCode } = useCourant();
  const { code } = useLocalSearchParams<{ code: string }>();
  const [horsLigne, setHorsLigne] = useState(false);
  const [data, setData] = useState<Situation | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
const [recharge, setRecharge] = useState(0);
useEffect(() => { const s = DeviceEventEmitter.addListener('COLLECTA:synchronise', () => setRecharge((n) => n + 1)); return () => s.remove(); }, []);

  
useEffect(() => {
  let actif = true;

  async function chargerFiche() {
    setData(null);
    setError('');
    setHorsLigne(false);
    setLoading(true);

    const codeQR = Array.isArray(code) ? code[0] : code;

    if (!codeQR) {
      setError('Aucun QR Code fourni.');
      setLoading(false);
      return;
    }

    try {
      console.log('[QR] Code reçu :', codeQR);
      console.log('[QR] Appel du serveur Laravel...');

      const fiche = await api<Situation>(
        `/api/qr-codes-verifier/${encodeURIComponent(codeQR)}`
      );

      if (!actif) return;

      console.log('[QR] Réponse reçue :', fiche.valide);

      if (!fiche.valide) {
        setError(fiche.message || 'Ce QR code est invalide ou inactif.');
        return;
      }

      setData(fiche);

      try {
        await sauvegarderFiche(codeQR, fiche);
      } catch (e) {
        console.warn('[QR] Cache local indisponible :', e);
      }
    } catch (e: any) {
      if (!actif) return;

      console.warn('[QR] Serveur indisponible, tentative de chargement local.');

      try {
        const locale = await lireFiche<Situation>(codeQR);
        if (!actif) return;

        if (locale?.valide) {
          setData(locale);
          setHorsLigne(true);
        } else {
          setError(
            e?.status === 401 || e?.status === 403
              ? 'Session expirée ou accès refusé. Déconnectez-vous puis reconnectez-vous.'
              : e?.status === 0
                ? 'Impossible de joindre Laravel. Vérifiez le réseau et l’adresse API.'
                : e?.message || 'Impossible de charger la fiche.'
          );
        }
      } catch {
        if (actif) {
          setError(e?.message || 'Impossible de charger la fiche.');
        }
      }
    } finally {
      if (actif) setLoading(false);
    }
  }

  chargerFiche();

  return () => {
    actif = false;
  };
}, [code, recharge]);

  if (error) {
    return (
      <ThemedView style={styles.center}>
        <Text style={styles.invalid}>❌ {error}</Text>
      </ThemedView>
    );
  }

  if (!data && loading) {
    return (
      <ThemedView style={styles.center}>
        <ActivityIndicator />
        <Text>Chargement de la fiche...</Text>
      </ThemedView>
    );
  }

  if (!data) {
    return (
      <ThemedView style={styles.center}>
        <Text style={styles.invalid}>
          Aucune fiche n'a pu être chargée. {error || "Vérifiez la connexion et la session de l'agent."}
        </Text>
      </ThemedView>
    );
  }

  if (!data.valide) {
    return (
      <ThemedView style={styles.center}>
        <Text style={styles.invalid}>❌ {data.message ?? 'QR Code invalide.'}</Text>
      </ThemedView>
    );
  }

  const aPayer = data.obligations
    .filter((o) => o.statut === 'a_payer' || o.statut === 'partiellement_payee')
    .reduce((somme, o) => somme + reste(o), 0);

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
       {horsLigne && (
  <Text style={styles.offlineBanner}>
    ⚠️ Mode hors ligne : ces données peuvent être anciennes.
  </Text>
)} 
        <ThemedText type="subtitle">
          {data.contribuable.nom} {data.contribuable.prenom ?? ''}
        </ThemedText>
        <ThemedText type="small">
          {data.contribuable.reference} · {data.contribuable.activite ?? '-'}
        </ThemedText>

        <Pressable
          style={[styles.summary, { backgroundColor: aPayer > 0 ? JAUNE : VERT }]}
          disabled={aPayer <= 0}
          onPress={() => {
            const codeQR = Array.isArray(code) ? code[0] : code;
            if (!codeQR) return;
            setCode(codeQR);
            router.push({
              pathname: '/(tabs)/paiement',
              params: { code: codeQR },
            });
          }}
        >
          <Text style={styles.summaryText}>
            {aPayer > 0 ? `À PAYER : ${ar(aPayer)}` : 'À JOUR'}
          </Text>
        </Pressable>

        <Pressable
          style={styles.controlButton}
          onPress={() =>
            router.push({
              pathname: '/(tabs)/controles',
              params: {
                contribuableId: String(data.contribuable.id),
                code: Array.isArray(code) ? code[0] : code,
                nom: data.contribuable.nom,
                reference: data.contribuable.reference,
              },
            })
          }
        >
          <Text style={styles.controlButtonText}>
            Enregistrer un contrôle
          </Text>
        </Pressable>

        <ThemedText type="subtitle">Obligations</ThemedText>
        {data.obligations.length === 0 && <ThemedText>Aucune obligation.</ThemedText>}
        {data.obligations.map((o) => (
          <View key={`obligation-${o.id ?? "sans-id"}`} style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.cardTitle}>{o.taxe?.libelle ?? "Taxe non précisée"}</Text>
              <Badge
                texte={enRetard(o) ? 'En retard' : STATUT_OBLIGATION[o.statut] ?? o.statut}
                couleur={couleurObligation(o)}
              />
            </View>
            <Text>Période : {periode(o)}</Text>
            <Text>Échéance : {jour(o.date_echeance)}</Text>
            <Text>
              Dû : {ar(Number(o.montant_du))} · Payé : {ar(Number(o.montant_paye))}
            </Text>
            <Text style={styles.bold}>Reste à payer : {ar(reste(o))}</Text>
          </View>
        ))}

        <ThemedText type="subtitle">Derniers paiements</ThemedText>
        {data.derniers_paiements.length === 0 && <ThemedText>Aucun paiement.</ThemedText>}
        {data.derniers_paiements.map((p) => (
          <View key={`paiement-${p.id ?? "sans-id"}`} style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.cardTitle}>{p.obligation.taxe.libelle}</Text>
              <Badge
                texte={STATUT_PAIEMENT[p.statut] ?? p.statut}
                couleur={couleurPaiement(p.statut)}
              />
            </View>
            <Text>
              {ar(Number(p.montant))} · {jour(p.created_at)}
            </Text>
          </View>
        ))}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  content: { padding: 16, gap: 10, maxWidth: 480, width: '100%', alignSelf: 'center' },
  invalid: { color: ROUGE, fontSize: 16, textAlign: 'center' },
  summary: { padding: 16, borderRadius: 8, alignItems: 'center' },
  summaryText: { color: '#fff', fontSize: 20, fontWeight: '700' },
  card: { backgroundColor: '#fff', borderRadius: 8, padding: 12, gap: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { fontWeight: '700', flexShrink: 1 },
  bold: { fontWeight: '700' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  controlButton: {
    backgroundColor: '#1E3A8A',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  controlButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  offlineBanner: {
  backgroundColor: '#FFF3CD',
  color: '#856404',
  padding: 10,
  borderRadius: 8,
  overflow: 'hidden',
},
});
