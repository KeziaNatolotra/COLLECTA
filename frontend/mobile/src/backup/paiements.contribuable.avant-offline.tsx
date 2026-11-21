import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { api } from '@/api';

type Obligation = {
  id: number;
  montant_du?: number | string;
  montant_paye?: number | string;
  reste_a_payer?: number | string;
  statut?: string;
  periode_debut?: string;
  periode_fin?: string;
  taxe?: { libelle?: string };
};

type Paiement = {
  id: number;
  montant?: number | string;
  moyen?: string;
  statut?: string;
  created_at?: string;
  obligation?: { taxe?: { libelle?: string } };
};

const argent = (v: number | string | undefined) =>
  `${Math.round(Number(v ?? 0)).toLocaleString('fr-FR')} Ar`;

const lisible = (v?: string) =>
  (v ?? '—').replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase());

export default function PaiementsScreen() {
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [paiements, setPaiements] = useState<Paiement[]>([]);
  const [obligationId, setObligationId] = useState<number | null>(null);
  const [etape, setEtape] = useState<'obligation' | 'paiement'>('obligation');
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
      setObligations(Array.isArray(obs) ? obs : []);
      setPaiements(Array.isArray(pays) ? pays : []);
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

  const resteDe = (o?: Obligation | null) => {
    if (!o) return 0;
    if (o.reste_a_payer !== undefined && o.reste_a_payer !== null && o.reste_a_payer !== '') {
      return Number(o.reste_a_payer);
    }
    return Math.max(0, Number(o.montant_du ?? 0) - Number(o.montant_paye ?? 0));
  };
  const aPayer = obligations.filter((o) => resteDe(o) > 0 && !['annulee', 'payee', 'exoneree'].includes(String(o.statut ?? '')));
  const selection = obligations.find((o) => o.id === obligationId) ?? null;
  const reste = resteDe(selection);

  const choisirObligation = (o: Obligation) => {
    setObligationId(o.id);
    setMontant(String(Number(o.reste_a_payer ?? 0)));
    setEtape('paiement');
  };

  const revenir = () => {
    setEtape('obligation');
    setObligationId(null);
    setMontant('');
  };

  const envoyer = async () => {
    const valeur = Number(montant);
    if (!obligationId) {
      Alert.alert('Obligation', 'Choisissez d’abord une obligation.');
      return;
    }
    if (!Number.isFinite(valeur) || valeur <= 0 || valeur > reste) {
      Alert.alert('Montant invalide', `Maximum autorisé : ${argent(reste)}.`);
      return;
    }
    if (moyen === 'mobile_money' && !telephone.trim()) {
      Alert.alert('Téléphone', 'Indiquez le numéro Mobile Money.');
      return;
    }

    setEnvoi(true);
    try {
      const body: Record<string, unknown> = {
        obligation_id: obligationId,
        montant: valeur,
        moyen,
      };
      if (moyen === 'mobile_money') {
        body.operateur = operateur;
        body.numero_telephone = telephone.trim().replace(/[\s.-]+/g, '');
      }

      const resultat = await api<Paiement>('/api/paiements', {
        method: 'POST',
        body,
      });

      Alert.alert(
        'Paiement enregistré',
        `Statut : ${lisible(resultat?.statut)}. Vous pouvez suivre l’évolution dans l’historique.`
      );
      setMontant('');
      setTelephone('');
      setEtape('obligation');
      setObligationId(null);
      await charger(true);
    } catch (e: unknown) {
      Alert.alert('Échec', e instanceof Error ? e.message : 'Paiement non envoyé.');
    } finally {
      setEnvoi(false);
    }
  };

  if (loading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return (
    <ScrollView
      style={s.fond}
      contentContainerStyle={s.page}
      refreshControl={
        <RefreshControl refreshing={actualisation} onRefresh={() => void charger(true)} />
      }
    >
      <Text style={s.titre}>Paiements</Text>
      <Text style={s.intro}>
        Choisissez d’abord l’obligation à régler, puis validez le paiement (comme sur le portail web).
      </Text>

      {!!erreur && (
        <View style={s.erreur}>
          <Text style={s.erreurTexte}>{erreur}</Text>
        </View>
      )}

      {/* Étapes */}
      <View style={s.etapes}>
        <View style={[s.etape, etape === 'obligation' && s.etapeActive]}>
          <Text style={[s.etapeNum, etape === 'obligation' && s.etapeNumActive]}>1</Text>
          <Text style={s.etapeLabel}>Obligation</Text>
        </View>
        <View style={s.etapeLigne} />
        <View style={[s.etape, etape === 'paiement' && s.etapeActive]}>
          <Text style={[s.etapeNum, etape === 'paiement' && s.etapeNumActive]}>2</Text>
          <Text style={s.etapeLabel}>Paiement</Text>
        </View>
      </View>

      {etape === 'obligation' && (
        <View style={s.carte}>
          <Text style={s.sousTitre}>Choisir une obligation</Text>
          {aPayer.length === 0 ? (
            <Text style={s.vide}>Aucune obligation avec un reste à payer.</Text>
          ) : (
            aPayer.map((o) => (
              <Pressable key={o.id} style={s.option} onPress={() => choisirObligation(o)}>
                <View style={s.optionHaut}>
                  <Text style={s.optionTitre}>{o.taxe?.libelle ?? `Obligation #${o.id}`}</Text>
                  <Text style={s.resteRouge}>{argent(o.reste_a_payer)}</Text>
                </View>
                <Text style={s.optionDetail}>
                  Payé {argent(o.montant_paye)} · {lisible(o.statut)}
                  {o.periode_debut ? ` · ${o.periode_debut}` : ''}
                  {o.periode_fin ? ` → ${o.periode_fin}` : ''}
                </Text>
                <Text style={s.fleche}>Sélectionner →</Text>
              </Pressable>
            ))
          )}
        </View>
      )}

      {etape === 'paiement' && selection && (
        <View style={s.carte}>
          <Pressable onPress={revenir}>
            <Text style={s.retour}>← Changer d’obligation</Text>
          </Pressable>

          <Text style={s.sousTitre}>Détail de l’obligation</Text>
          <View style={s.resume}>
            <Text style={s.optionTitre}>{selection.taxe?.libelle ?? `Obligation #${selection.id}`}</Text>
            <Text style={s.optionDetail}>
              Payé {argent(selection.montant_paye)} · Reste{' '}
              <Text style={s.resteRouge}>{argent(reste)}</Text>
            </Text>
          </View>

          <Text style={s.label}>Montant (Ar)</Text>
          <TextInput
            style={s.input}
            value={montant}
            onChangeText={setMontant}
            keyboardType="numeric"
            placeholder={`Max. ${reste}`}
          />

          <Text style={s.label}>Moyen de paiement</Text>
          <View style={s.row}>
            <Pressable
              style={[s.chip, moyen === 'mobile_money' && s.chipActive]}
              onPress={() => setMoyen('mobile_money')}
            >
              <Text style={[s.chipTexte, moyen === 'mobile_money' && s.chipTexteActive]}>
                Mobile Money
              </Text>
            </Pressable>
            <Pressable
              style={[s.chip, moyen === 'espece' && s.chipActive]}
              onPress={() => setMoyen('espece')}
            >
              <Text style={[s.chipTexte, moyen === 'espece' && s.chipTexteActive]}>Espèces</Text>
            </Pressable>
          </View>

          {moyen === 'mobile_money' && (
            <>
              <Text style={s.label}>Opérateur</Text>
              <View style={s.row}>
                {(
                  [
                    ['mvola', 'MVola'],
                    ['orange_money', 'Orange'],
                    ['airtel_money', 'Airtel'],
                  ] as const
                ).map(([code, nom]) => (
                  <Pressable
                    key={code}
                    style={[s.chip, operateur === code && s.chipActive]}
                    onPress={() => setOperateur(code)}
                  >
                    <Text style={[s.chipTexte, operateur === code && s.chipTexteActive]}>{nom}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={s.label}>Numéro de téléphone</Text>
              <TextInput
                style={s.input}
                value={telephone}
                onChangeText={setTelephone}
                keyboardType="phone-pad"
                placeholder="034xxxxxxx"
              />
            </>
          )}

          <Pressable
            style={[s.bouton, envoi && s.boutonOff]}
            disabled={envoi}
            onPress={() => void envoyer()}
          >
            {envoi ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={s.boutonTexte}>Payer {argent(Number(montant) || 0)}</Text>
            )}
          </Pressable>
        </View>
      )}

      <Text style={s.sousTitre}>Historique des paiements</Text>
      {paiements.length === 0 ? (
        <Text style={s.vide}>Aucun paiement enregistré.</Text>
      ) : (
        paiements.map((p) => (
          <View key={p.id} style={s.carte}>
            <Text style={s.optionTitre}>
              {p.obligation?.taxe?.libelle ?? `Paiement #${p.id}`}
            </Text>
            <Text style={s.optionDetail}>
              {argent(p.montant)} · {lisible(p.moyen)} · {lisible(p.statut)}
            </Text>
            {!!p.created_at && (
              <Text style={s.date}>{new Date(p.created_at).toLocaleString('fr-FR')}</Text>
            )}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  fond: { flex: 1, backgroundColor: '#F8FAFC' },
  page: { padding: 16, paddingBottom: 40, gap: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  titre: { fontSize: 24, fontWeight: '800', color: '#0F172A' },
  intro: { color: '#64748B', lineHeight: 20, marginBottom: 4 },
  etapes: { flexDirection: 'row', alignItems: 'center', marginVertical: 8 },
  etape: { alignItems: 'center', gap: 4 },
  etapeActive: {},
  etapeNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E2E8F0',
    textAlign: 'center',
    lineHeight: 28,
    fontWeight: '700',
    color: '#64748B',
    overflow: 'hidden',
  },
  etapeNumActive: { backgroundColor: '#1D4ED8', color: '#fff' },
  etapeLabel: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  etapeLigne: { flex: 1, height: 2, backgroundColor: '#E2E8F0', marginHorizontal: 8 },
  carte: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  sousTitre: { fontSize: 17, fontWeight: '700', color: '#0F172A', marginTop: 4 },
  option: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    marginTop: 8,
    backgroundColor: '#F8FAFC',
  },
  optionHaut: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  optionTitre: { fontWeight: '700', color: '#0F172A', flexShrink: 1 },
  optionDetail: { color: '#64748B', fontSize: 13, marginTop: 4 },
  resteRouge: { color: '#DC2626', fontWeight: '800' },
  fleche: { color: '#1D4ED8', fontWeight: '700', marginTop: 8 },
  retour: { color: '#1D4ED8', fontWeight: '700', marginBottom: 8 },
  resume: {
    backgroundColor: '#EFF6FF',
    borderRadius: 10,
    padding: 12,
    marginBottom: 4,
  },
  label: { fontWeight: '600', color: '#334155', marginTop: 10 },
  input: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
    fontSize: 16,
    color: '#0F172A',
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chip: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#fff',
  },
  chipActive: { backgroundColor: '#1D4ED8', borderColor: '#1D4ED8' },
  chipTexte: { fontWeight: '600', color: '#334155', fontSize: 13 },
  chipTexteActive: { color: '#fff' },
  bouton: {
    backgroundColor: '#1D4ED8',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    marginTop: 14,
  },
  boutonOff: { opacity: 0.6 },
  boutonTexte: { color: '#fff', fontWeight: '800', fontSize: 16 },
  vide: { color: '#94A3B8', fontStyle: 'italic' },
  date: { color: '#94A3B8', fontSize: 12, marginTop: 4 },
  erreur: { backgroundColor: '#FEF2F2', padding: 12, borderRadius: 10 },
  erreurTexte: { color: '#B91C1C' },
});
