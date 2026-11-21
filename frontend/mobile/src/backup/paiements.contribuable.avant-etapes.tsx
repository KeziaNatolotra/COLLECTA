import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { api } from '@/api';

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
  montant_paye?: number | string;
  moyen?: string;
  statut?: string;
  reference_externe?: string;
  created_at?: string;
  obligation_id?: number;
  obligation?: {
    id?: number;
    taxe?: { libelle?: string };
  };
};

const argent = (v: number | string | undefined) =>
  `${Math.round(Number(v ?? 0)).toLocaleString('fr-FR')} Ar`;

const lisible = (v?: string) =>
  (v ?? 'Non précisé')
    .replaceAll('_', ' ')
    .replace(/^./, (c) => c.toUpperCase());

export default function PaiementsScreen() {
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [paiements, setPaiements] = useState<Paiement[]>([]);
  const [obligationId, setObligationId] = useState<number | null>(null);
  const [montant, setMontant] = useState('');
  const [moyen, setMoyen] = useState<'espece' | 'mobile_money'>('mobile_money');
  const [operateur, setOperateur] = useState<'mvola' | 'orange_money' | 'airtel_money'>('mvola');
  const [telephone, setTelephone] = useState('');
  const [loading, setLoading] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [actualisation, setActualisation] = useState(false);
  const [erreur, setErreur] = useState('');

  const charger = useCallback(async (refresh = false) => {
    if (refresh) setActualisation(true);
    else setLoading(true);
    setErreur('');

    try {
      const [obs, pays] = await Promise.all([
        api<Obligation[]>('/api/obligations'),
        api<Paiement[]>('/api/paiements'),
      ]);
      const listeObs = Array.isArray(obs) ? obs : [];
      setObligations(listeObs);
      setPaiements(Array.isArray(pays) ? pays : []);
      setObligationId((ancien) =>
        ancien !== null && listeObs.some((o) => o.id === ancien)
          ? ancien
          : listeObs.find((o) => Number(o.reste_a_payer ?? 0) > 0)?.id ?? null
      );
    } catch (e: unknown) {
      setErreur(e instanceof Error ? e.message : 'Chargement impossible.');
    } finally {
      setLoading(false);
      setActualisation(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void charger();
    }, [charger])
  );

  const selection = obligations.find((o) => o.id === obligationId);
  const reste = Number(selection?.reste_a_payer ?? 0);

  const envoyer = async () => {
    const valeur = Number(montant);
    if (!obligationId) {
      Alert.alert('Choisir une obligation', 'Sélectionnez une obligation à régler.');
      return;
    }
    if (!Number.isFinite(valeur) || valeur <= 0 || valeur > reste) {
      Alert.alert('Montant invalide', `Saisissez un montant positif, au maximum ${argent(reste)}.`);
      return;
    }
    if (moyen === 'mobile_money' && !telephone.trim()) {
      Alert.alert('Téléphone requis', 'Saisissez le numéro associé à votre Mobile Money.');
      return;
    }

    setEnvoi(true);
    try {
      const resultat = await api<Paiement>('/api/paiements', {
        method: 'POST',
        body: JSON.stringify({
          obligation_id: obligationId,
          montant: valeur,
          moyen,
          ...(moyen === 'mobile_money'
            ? { operateur, telephone: telephone.trim() }
            : {}),
        }),
      });

      Alert.alert(
        'Demande enregistrée',
        `Votre paiement a été envoyé au système. Statut : ${lisible(resultat?.statut)}. Actualisez la liste pour vérifier son évolution.`
      );
      setMontant('');
      await charger(true);
    } catch (e: unknown) {
      Alert.alert(
        'Paiement non envoyé',
        e instanceof Error ? e.message : 'Une erreur est survenue.'
      );
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <ScrollView
      style={styles.fond}
      contentContainerStyle={styles.page}
      refreshControl={
        <RefreshControl refreshing={actualisation} onRefresh={() => void charger(true)} />
      }
    >
      <Text style={styles.titre}>Mes paiements</Text>
      <Text style={styles.intro}>
        Consultez l’historique et enregistrez une demande de paiement pour une obligation.
      </Text>

      {loading ? (
        <ActivityIndicator size="large" color="#2563EB" style={styles.chargement} />
      ) : (
        <>
          {!!erreur && (
            <View style={styles.erreur}>
              <Text style={styles.erreurTexte}>{erreur}</Text>
              <Text style={styles.lien} onPress={() => void charger()}>
                Réessayer
              </Text>
            </View>
          )}

          <View style={styles.carte}>
            <Text style={styles.sousTitre}>Nouvelle demande</Text>
            <Text style={styles.label}>Choisir une obligation</Text>

            {obligations.filter((o) => Number(o.reste_a_payer ?? 0) > 0).length === 0 ? (
              <Text style={styles.texte}>
                Aucune obligation avec un reste à payer n’est disponible.
              </Text>
            ) : (
              obligations
                .filter((o) => Number(o.reste_a_payer ?? 0) > 0)
                .map((o) => (
                  <TouchableOpacity
                    key={o.id}
                    style={[styles.option, obligationId === o.id && styles.optionActive]}
                    onPress={() => {
                      setObligationId(o.id);
                      setMontant(String(Number(o.reste_a_payer ?? 0)));
                    }}
                  >
                    <Text style={styles.optionTitre}>
                      {o.taxe?.libelle ?? `Obligation n° ${o.id}`}
                    </Text>
                    <Text style={styles.optionDetail}>
                      Reste à payer : {argent(o.reste_a_payer)}
                    </Text>
                  </TouchableOpacity>
                ))
            )}

            <Text style={styles.label}>Montant (Ar)</Text>
            <TextInput
              style={styles.input}
              value={montant}
              onChangeText={setMontant}
              keyboardType="numeric"
              placeholder="Ex. 2000"
            />

            <Text style={styles.label}>Moyen de paiement</Text>
            <View style={styles.choixLigne}>
              <TouchableOpacity
                style={[styles.choix, moyen === 'mobile_money' && styles.optionActive]}
                onPress={() => setMoyen('mobile_money')}
              >
                <Text style={styles.choixTexte}>Mobile Money</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.choix, moyen === 'espece' && styles.optionActive]}
                onPress={() => setMoyen('espece')}
              >
                <Text style={styles.choixTexte}>Espèces</Text>
              </TouchableOpacity>
            </View>

            {moyen === 'mobile_money' && (
              <>
                <Text style={styles.label}>Opérateur</Text>
                <View style={styles.choixLigne}>
                  {([
                    ['mvola', 'MVola'],
                    ['orange_money', 'Orange Money'],
                    ['airtel_money', 'Airtel Money'],
                  ] as const).map(([code, nom]) => (
                    <TouchableOpacity
                      key={code}
                      style={[styles.choix, operateur === code && styles.optionActive]}
                      onPress={() => setOperateur(code)}
                    >
                      <Text style={styles.choixTexte}>{nom}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={styles.label}>Numéro de téléphone</Text>
                <TextInput
                  style={styles.input}
                  value={telephone}
                  onChangeText={setTelephone}
                  keyboardType="phone-pad"
                  placeholder="Ex. 034 00 000 00"
                />
              </>
            )}

            {!!selection && (
              <Text style={styles.reste}>
                Reste à payer : {argent(reste)}
              </Text>
            )}

            <TouchableOpacity
              style={[styles.bouton, envoi && styles.boutonDesactive]}
              disabled={envoi || obligations.length === 0}
              onPress={() => void envoyer()}
            >
              <Text style={styles.boutonTexte}>
                {envoi ? 'Envoi en cours…' : 'Envoyer la demande'}
              </Text>
            </TouchableOpacity>
            <Text style={styles.note}>
              Une demande enregistrée n’est pas nécessairement un paiement confirmé.
            </Text>
          </View>

          <Text style={styles.sousTitre}>Historique des paiements</Text>
          {paiements.length === 0 ? (
            <View style={styles.carte}>
              <Text style={styles.texte}>Aucun paiement enregistré.</Text>
            </View>
          ) : (
            paiements.map((p) => (
              <View key={p.id} style={styles.carte}>
                <Text style={styles.optionTitre}>
                  {p.obligation?.taxe?.libelle ??
                    `Paiement n° ${p.id}`}
                </Text>
                <View style={styles.ligne}>
                  <Text style={styles.label}>Montant</Text>
                  <Text style={styles.valeur}>{argent(p.montant ?? p.montant_paye)}</Text>
                </View>
                <View style={styles.ligne}>
                  <Text style={styles.label}>Moyen</Text>
                  <Text style={styles.valeur}>{lisible(p.moyen)}</Text>
                </View>
                <View style={styles.ligne}>
                  <Text style={styles.label}>Statut</Text>
                  <Text style={styles.valeur}>{lisible(p.statut)}</Text>
                </View>
                {!!p.reference_externe && (
                  <Text style={styles.reference}>Référence : {p.reference_externe}</Text>
                )}
                {!!p.created_at && (
                  <Text style={styles.date}>{p.created_at.slice(0, 10)}</Text>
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
  page: { padding: 18, paddingBottom: 36 },
  titre: { color: '#0F172A', fontSize: 24, fontWeight: '700', marginTop: 8 },
  intro: { color: '#64748B', fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 18 },
  chargement: { marginTop: 40 },
  carte: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: '#E2E8F0' },
  sousTitre: { color: '#0F172A', fontSize: 18, fontWeight: '700', marginBottom: 12 },
  label: { color: '#475569', fontSize: 13, fontWeight: '600', marginTop: 12, marginBottom: 7 },
  option: { padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 8 },
  optionActive: { backgroundColor: '#DBEAFE', borderColor: '#2563EB' },
  optionTitre: { color: '#0F172A', fontSize: 15, fontWeight: '700' },
  optionDetail: { color: '#475569', fontSize: 13, marginTop: 4 },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, color: '#0F172A' },
  choixLigne: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choix: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, padding: 10 },
  choixTexte: { color: '#0F172A', fontSize: 12, fontWeight: '600' },
  reste: { color: '#1D4ED8', fontSize: 14, fontWeight: '700', marginTop: 14 },
  bouton: { backgroundColor: '#1D4ED8', borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 18 },
  boutonDesactive: { opacity: 0.5 },
  boutonTexte: { color: '#FFFFFF', fontWeight: '700' },
  note: { color: '#64748B', fontSize: 12, lineHeight: 18, marginTop: 10 },
  texte: { color: '#64748B', lineHeight: 21 },
  ligne: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 8 },
  valeur: { color: '#0F172A', fontSize: 13, fontWeight: '600', flexShrink: 1 },
  reference: { color: '#64748B', fontSize: 12, marginTop: 8 },
  date: { color: '#64748B', fontSize: 12, marginTop: 5 },
  erreur: { backgroundColor: '#FEE2E2', borderRadius: 12, padding: 14, marginBottom: 14 },
  erreurTexte: { color: '#991B1B' },
  lien: { color: '#1D4ED8', fontWeight: '700', marginTop: 8 },
});
