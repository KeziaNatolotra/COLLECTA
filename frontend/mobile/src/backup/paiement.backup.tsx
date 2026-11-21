import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api } from '@/api';
import { useCourant } from '@/courant';

interface Obligation {
  id: number;
  date_echeance: string;
  montant_du: string;
  montant_paye: string;
  statut: string;
  taxe: { libelle: string };
}

interface Paiement {
  id: number;
  obligation_id: number;
  statut: string;
}

interface Situation {
  valide: boolean;
  message?: string;
  contribuable: { nom: string; prenom: string | null; reference: string };
  obligations: Obligation[];
  derniers_paiements: Paiement[];
}

const ar = (n: number) => `${n.toLocaleString('fr-FR')} Ar`;
const jour = (s: string) => new Date(s).toLocaleDateString('fr-FR');

export default function PaiementScreen() {
  const router = useRouter();
  const { code } = useCourant();
  const [data, setData] = useState<Situation | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<number | null>(null);

  const charger = useCallback(() => {
    if (!code) {
      setData(null);
      return;
    }
    api<Situation>(`/api/qr-codes-verifier/${encodeURIComponent(code)}`)
      .then((d) => {
        setData(d);
        setError('');
      })
      .catch((e) => setError(e?.message ?? 'Erreur.'));
  }, [code]);

  useFocusEffect(charger);

  const payer = async (obligationId: number) => {
    setMessage('');
    setError('');
    setBusy(obligationId);
    try {
      await api('/api/paiements', { method: 'POST', body: { obligation_id: obligationId } });
      setMessage('Paiement initié. En attente de confirmation Mobile Money.');
      charger();
    } catch (e: any) {
      setError(e?.message ?? "Impossible d'initier le paiement.");
    } finally {
      setBusy(null);
    }
  };

  if (!code) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Aucun contribuable scanné</Text>
        <Text style={styles.muted}>Scannez d'abord le QR Code du contribuable.</Text>
        <Pressable style={styles.button} onPress={() => router.push('/scan')}>
          <Text style={styles.buttonText}>📷 Scanner</Text>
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
        <Text style={styles.muted}>Chargement...</Text>
      </View>
    );
  }

  if (!data.valide) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>❌ {data.message ?? 'QR Code invalide.'}</Text>
      </View>
    );
  }

  const impayees = data.obligations.filter(
    (o) => o.statut === 'a_payer' || o.statut === 'partiellement_paye'
  );

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>
        {data.contribuable.nom} {data.contribuable.prenom ?? ''}
      </Text>
      <Text style={styles.muted}>{data.contribuable.reference}</Text>

      {message !== '' && <Text style={styles.ok}>{message}</Text>}
      {error !== '' && <Text style={styles.error}>{error}</Text>}

      {impayees.length === 0 && <Text style={styles.muted}>Aucune obligation à payer. ✅</Text>}

      {impayees.map((o) => {
        const reste = Number(o.montant_du) - Number(o.montant_paye);
        const enAttente = data.derniers_paiements.some(
          (p) => p.obligation_id === o.id && p.statut === 'pending'
        );
        return (
          <View key={o.id} style={styles.card}>
            <Text style={styles.cardTitle}>{o.taxe.libelle}</Text>
            <Text>Échéance : {jour(o.date_echeance)}</Text>
            <Text style={styles.bold}>Reste à payer : {ar(reste)}</Text>
            {enAttente ? (
              <Text style={styles.wait}>Paiement en attente de confirmation</Text>
            ) : (
              <Pressable
                style={[styles.button, busy === o.id && styles.disabled]}
                disabled={busy !== null}
                onPress={() => payer(o.id)}>
                <Text style={styles.buttonText}>
                  {busy === o.id ? 'Envoi...' : `Payer ${ar(reste)}`}
                </Text>
              </Pressable>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  content: { padding: 16, gap: 10, maxWidth: 480, width: '100%', alignSelf: 'center' },
  title: { fontSize: 18, fontWeight: '700' },
  muted: { color: '#6B7A72', textAlign: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 8, padding: 12, gap: 4 },
  cardTitle: { fontWeight: '700' },
  bold: { fontWeight: '700' },
  button: { backgroundColor: '#0D3B36', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 6 },
  buttonText: { color: '#fff', fontWeight: '600' },
  disabled: { opacity: 0.5 },
  ok: { color: '#2F6E48', fontWeight: '600' },
  error: { color: '#c0392b' },
  wait: { color: '#B98B2E', fontWeight: '600', marginTop: 6 },
});
