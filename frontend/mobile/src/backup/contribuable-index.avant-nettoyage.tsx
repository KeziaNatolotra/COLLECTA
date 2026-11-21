import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api } from '@/api';
import { useAuth } from '@/auth';

type Obligation = {
  id: number;
  montant_du?: number | string;
  montant_paye?: number | string;
  reste_a_payer?: number | string;
  statut?: string;
  taxe?: { libelle?: string };
};

type Paiement = {
  id: number;
  montant?: number | string;
  statut?: string;
  moyen?: string;
};

const argent = (n: number) =>
  `${Math.round(n).toLocaleString('fr-FR')} Ar`;

export default function ContribuableAccueil() {
  const { agent, logout } = useAuth();
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [paiements, setPaiements] = useState<Paiement[]>([]);
  const [loading, setLoading] = useState(true);
  const [erreur, setErreur] = useState('');

  const charger = useCallback(async () => {
    setLoading(true);
    setErreur('');
    try {
      const [obs, pays] = await Promise.all([
        api<Obligation[]>('/api/obligations'),
        api<Paiement[]>('/api/paiements'),
      ]);
      setObligations(Array.isArray(obs) ? obs : []);
      setPaiements(Array.isArray(pays) ? pays : []);
    } catch (e: any) {
      setErreur(e?.message ?? 'Impossible de charger votre situation fiscale.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void charger();
    }, [charger])
  );

  const reste = obligations.reduce(
    (total, o) => total + Number(o.reste_a_payer ?? 0),
    0
  );

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.sousTitre}>Bienvenue</Text>
      <Text style={styles.nom}>
        {agent?.prenom ? `${agent.prenom} ` : ''}{agent?.nom ?? ''}
      </Text>
      <Text style={styles.description}>
        Retrouvez ici votre situation fiscale et vos dernières opérations.
      </Text>

      {loading ? (
        <ActivityIndicator size="large" color="#2563EB" />
      ) : (
        <>
          {!!erreur && (
            <View style={styles.erreur}>
              <Text style={styles.erreurTexte}>{erreur}</Text>
            </View>
          )}

          <View style={styles.carte}>
            <Text style={styles.libelle}>Reste à payer</Text>
            <Text style={styles.montant}>{argent(reste)}</Text>
            <Text style={styles.note}>
              Calculé à partir des obligations renvoyées par le serveur.
            </Text>
          </View>

          <View style={styles.statistiques}>
            <View style={styles.stat}>
              <Text style={styles.chiffre}>{obligations.length}</Text>
              <Text style={styles.libelle}>Obligations</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.chiffre}>{paiements.length}</Text>
              <Text style={styles.libelle}>Paiements</Text>
            </View>
          </View>

          <Text style={styles.section}>Mes obligations</Text>
          {obligations.length === 0 ? (
            <Text style={styles.vide}>Aucune obligation à afficher.</Text>
          ) : obligations.slice(0, 5).map((o) => (
            <View key={o.id} style={styles.ligne}>
              <Text style={styles.titreLigne}>
                {o.taxe?.libelle ?? `Obligation #${o.id}`}
              </Text>
              <Text style={styles.detail}>
                Reste : {argent(Number(o.reste_a_payer ?? 0))}
              </Text>
              <Text style={styles.detail}>Statut : {o.statut ?? 'Non précisé'}</Text>
            </View>
          ))}

          <Text style={styles.section}>Derniers paiements</Text>
          {paiements.length === 0 ? (
            <Text style={styles.vide}>Aucun paiement à afficher.</Text>
          ) : paiements.slice(0, 5).map((p) => (
            <View key={p.id} style={styles.ligne}>
              <Text style={styles.titreLigne}>Paiement #{p.id}</Text>
              <Text style={styles.detail}>{argent(Number(p.montant ?? 0))}</Text>
              <Text style={styles.detail}>Statut : {p.statut ?? 'Non précisé'}</Text>
            </View>
          ))}

          <Text style={styles.actualiser} onPress={() => void charger()}>
            Actualiser ma situation
          </Text>
        </>
      )}

      <Text style={styles.deconnexion} onPress={() => void logout()}>
        Se déconnecter
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, paddingBottom: 36, backgroundColor: '#F8FAFC', flexGrow: 1 },
  sousTitre: { color: '#64748B', fontSize: 14, marginTop: 8 },
  nom: { color: '#0F172A', fontSize: 25, fontWeight: '700', marginTop: 4 },
  description: { color: '#64748B', lineHeight: 21, marginTop: 8, marginBottom: 22 },
  carte: { backgroundColor: '#1D4ED8', borderRadius: 16, padding: 20, marginBottom: 14 },
  libelle: { color: '#64748B', fontSize: 13 },
  montant: { color: '#FFFFFF', fontSize: 28, fontWeight: '700', marginTop: 8 },
  note: { color: '#DBEAFE', fontSize: 11, marginTop: 8 },
  statistiques: { flexDirection: 'row', gap: 12, marginBottom: 22 },
  stat: { flex: 1, backgroundColor: '#FFFFFF', padding: 16, borderRadius: 12 },
  chiffre: { color: '#0F172A', fontSize: 22, fontWeight: '700', marginBottom: 5 },
  section: { color: '#0F172A', fontSize: 18, fontWeight: '700', marginTop: 10, marginBottom: 10 },
  ligne: { backgroundColor: '#FFFFFF', padding: 14, borderRadius: 12, marginBottom: 8 },
  titreLigne: { color: '#0F172A', fontWeight: '600', marginBottom: 5 },
  detail: { color: '#64748B', fontSize: 13, marginTop: 3 },
  vide: { color: '#64748B', marginBottom: 10 },
  erreur: { backgroundColor: '#FEE2E2', padding: 12, borderRadius: 10, marginBottom: 14 },
  erreurTexte: { color: '#991B1B' },
  actualiser: { color: '#1D4ED8', fontWeight: '600', textAlign: 'center', padding: 18 },
  deconnexion: { color: '#B91C1C', textAlign: 'center', padding: 14, marginTop: 12 },
});
