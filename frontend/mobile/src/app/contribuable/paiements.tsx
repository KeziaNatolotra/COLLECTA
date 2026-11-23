import { useCallback, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ApiError, api } from '@/api';
import { localeForLanguage, useLanguage } from '@/i18n';

const LOGOS_OPERATEURS = {
  mvola: require('../../../assets/images/mvola.png'),
  orange_money: require('../../../assets/images/orange-money.png'),
  airtel_money: require('../../../assets/images/airtel-money.png'),
};

type Obligation = {
  id: number;
  montant_du?: number | string;
  montant_paye?: number | string;
  montant_exonere?: number | string;
  reste_a_payer?: number | string;
  paiements_en_attente?: number | string;
  statut?: string;
  date_echeance?: string;
  taxe?: { libelle?: string; partiel?: boolean };
  contribuable?: { contribuable?: { telephone?: string | null } | null } | null;
};

type Paiement = {
  id: number;
  montant?: number | string;
  moyen?: string;
  statut?: string;
  created_at?: string;
  transaction?: {
    reference_externe?: string;
    operateur?: string;
    numero_telephone?: string;
  } | null;
  obligation?: { taxe?: { libelle?: string } };
  recu?: { numero_recu?: string; statut?: string; date_emission?: string } | null;
};

type ResultatPaiement = {
  status: 'success' | 'failed' | 'cancelled';
  reference: string;
  montant: number | string;
  operateur: string;
  numero_telephone: string;
  date: string;
  message: string;
  paiement: Paiement;
  recu: Paiement['recu'];
};

const formatArgent = (value: number | string | undefined, locale: string) =>
  `${Math.round(Number(value ?? 0)).toLocaleString(locale)} Ar`;

function resultatDepuisPaiement(paiement: Paiement): ResultatPaiement | null {
  const transaction = paiement.transaction;
  if (!transaction?.reference_externe || paiement.statut === 'pending') return null;

  const status: ResultatPaiement['status'] =
    paiement.statut === 'succes'
      ? 'success'
      : paiement.statut === 'annule'
        ? 'cancelled'
        : 'failed';

  return {
    status,
    reference: transaction.reference_externe,
    montant: paiement.montant ?? 0,
    operateur: transaction.operateur ?? '',
    numero_telephone: transaction.numero_telephone ?? '',
    date: paiement.recu?.date_emission ?? paiement.created_at ?? new Date().toISOString(),
    message:
      status === 'success'
        ? 'Le paiement a été confirmé. Votre reçu est disponible.'
        : status === 'cancelled'
          ? 'Le paiement a été annulé. Aucun montant n’a été débité.'
          : 'Le service de paiement a confirmé l’échec. L’obligation reste impayée.',
    paiement,
    recu: paiement.recu ?? null,
  };
}

export default function PaiementsScreen() {
  const router = useRouter();
  const { obligationId: obligationParam } = useLocalSearchParams<{
    obligationId?: string | string[];
  }>();
  const { t, language } = useLanguage();
  const locale = localeForLanguage(language);
  const argent = (value: number | string | undefined) => formatArgent(value, locale);
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [paiements, setPaiements] = useState<Paiement[]>([]);
  const [obligationId, setObligationId] = useState<number | null>(null);
  const [etape, setEtape] = useState<'obligation' | 'paiement' | 'confirmation' | 'resultat'>('obligation');
  const [montant, setMontant] = useState('');
  const [operateur, setOperateur] = useState<'mvola' | 'orange_money' | 'airtel_money'>('mvola');
  const [telephone, setTelephone] = useState('');
  const [pin, setPin] = useState('');
  const [paiementActuel, setPaiementActuel] = useState<Paiement | null>(null);
  const [resultat, setResultat] = useState<ResultatPaiement | null>(null);
  const [loading, setLoading] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [actualisation, setActualisation] = useState(false);
  const [erreur, setErreur] = useState('');
  const paramTraite = useRef<string | null>(null);

  const resteDe = (obligation: Obligation) =>
    Math.max(
      0,
      Number(
        obligation.reste_a_payer ??
          (Number(obligation.montant_du ?? 0) -
            Number(obligation.montant_paye ?? 0) -
            Number(obligation.montant_exonere ?? 0)),
      ),
    );

  const charger = useCallback(async (refresh = false) => {
    if (refresh) setActualisation(true);
    else setLoading(true);
    setErreur('');
    try {
      const [obs, pays] = await Promise.all([
        api<Obligation[]>('/api/obligations'),
        api<Paiement[]>('/api/paiements'),
      ]);
      const loadedObligations = Array.isArray(obs) ? obs : [];
      setObligations(loadedObligations);
      setPaiements(Array.isArray(pays) ? pays : []);

      const id = Array.isArray(obligationParam) ? obligationParam[0] : obligationParam;
      const requestedObligation = loadedObligations.find((item) => item.id === Number(id));
      if (id && requestedObligation && paramTraite.current !== id) {
        paramTraite.current = id;
        setObligationId(requestedObligation.id);
        setMontant(String(
          requestedObligation.taxe?.partiel
            ? Math.max(
                0,
                resteDe(requestedObligation) -
                  Number(requestedObligation.paiements_en_attente ?? 0),
              )
            : resteDe(requestedObligation),
        ));
        setTelephone(requestedObligation.contribuable?.contribuable?.telephone ?? '');
        setEtape('paiement');
      }
    } catch (error: unknown) {
      setErreur(
        error instanceof Error
          ? t(error.message)
          : t('Impossible de charger vos paiements.'),
      );
    } finally {
      setLoading(false);
      setActualisation(false);
    }
  }, [obligationParam, t]);

  useFocusEffect(
    useCallback(() => {
      void charger();
    }, [charger]),
  );

  const aPayer = obligations.filter((obligation) =>
    ['a_payer', 'en_retard', 'partiellement_payee'].includes(obligation.statut ?? '') &&
    resteDe(obligation) > 0,
  );
  const selection = obligations.find((obligation) => obligation.id === obligationId) ?? null;
  const reste = selection ? resteDe(selection) : 0;
  const paiementsEnAttente = Number(selection?.paiements_en_attente ?? 0);
  const disponible = Math.max(0, reste - paiementsEnAttente);
  const autorisePaiementPartiel = selection?.taxe?.partiel === true;
  const paiementEnAttenteBloquant = paiementsEnAttente > 0 && !autorisePaiementPartiel;

  const choisirObligation = (obligation: Obligation) => {
    setObligationId(obligation.id);
    setMontant(String(
      obligation.taxe?.partiel
        ? Math.max(0, resteDe(obligation) - Number(obligation.paiements_en_attente ?? 0))
        : resteDe(obligation),
    ));
    setTelephone(obligation.contribuable?.contribuable?.telephone ?? '');
    setEtape('paiement');
    setErreur('');
  };

  const revenir = () => {
    setEtape('obligation');
    setObligationId(null);
    setMontant('');
    setErreur('');
  };

  const envoyer = async () => {
    if (!selection) {
      Alert.alert(t('Obligation'), t('Choisissez d’abord une obligation.'));
      return;
    }

    const valeur = Number(montant);
    const telephoneNormalise = telephone.trim().replace(/[\s.-]+/g, '');
    if (!/^(?:\+?261|0)3[23478]\d{7}$/.test(telephoneNormalise)) {
      setErreur(t('Saisissez un numéro Mobile Money malgache valide.'));
      return;
    }
    if (
      !Number.isFinite(valeur) ||
      valeur <= 0 ||
      valeur > disponible ||
      (!autorisePaiementPartiel && Math.round(valeur * 100) < Math.round(reste * 100))
    ) {
      setErreur(t('Le montant saisi n’est pas autorisé pour cette obligation.'));
      return;
    }
    if (paiementEnAttenteBloquant || disponible <= 0) {
      setErreur(t('Un paiement en attente réserve actuellement le solde de cette obligation.'));
      return;
    }

    setEnvoi(true);
    setErreur('');
    try {
      const paiement = await api<Paiement>('/api/paiements', {
        method: 'POST',
        body: {
          obligation_id: selection.id,
          montant: valeur,
          numero_telephone: telephoneNormalise,
          operateur,
        },
      });
      if (!paiement.transaction?.reference_externe) {
        throw new Error(t('La transaction Mobile Money n’a pas été créée.'));
      }

      setPaiementActuel(paiement);
      setPin('');
      setEtape('confirmation');
    } catch (error: unknown) {
      setErreur(error instanceof Error ? t(error.message) : t('Impossible d’initier le paiement.'));
    } finally {
      setEnvoi(false);
    }
  };

  const confirmer = async () => {
    const reference = paiementActuel?.transaction?.reference_externe;
    if (!reference || pin.length !== 4) return;

    setEnvoi(true);
    setErreur('');
    try {
      const response = await api<ResultatPaiement>(
        `/api/mock-mobile-money/${encodeURIComponent(reference)}/simulate`,
        { method: 'POST', body: { pin } },
      );
      setResultat(response);
      setPaiementActuel(response.paiement);
      setEtape('resultat');
    } catch (error: unknown) {
      if (error instanceof ApiError && error.status === 409 && paiementActuel) {
        try {
          const current = await api<Paiement>(`/api/paiements/${paiementActuel.id}`);
          const currentResult = resultatDepuisPaiement(current);
          if (currentResult) {
            setPaiementActuel(current);
            setResultat(currentResult);
            setEtape('resultat');
            return;
          }
        } catch (refreshError: unknown) {
          setErreur(
            refreshError instanceof Error
              ? t(refreshError.message)
              : t('Impossible de vérifier le statut du paiement.'),
          );
          return;
        }
      }
      setErreur(error instanceof Error ? t(error.message) : t('La confirmation Mobile Money a échoué.'));
    } finally {
      setEnvoi(false);
    }
  };

  const annuler = async () => {
    const reference = paiementActuel?.transaction?.reference_externe;
    if (!reference) {
      revenir();
      return;
    }

    setEnvoi(true);
    setErreur('');
    try {
      const response = await api<ResultatPaiement>(
        `/api/mock-mobile-money/${encodeURIComponent(reference)}/cancel`,
        { method: 'POST' },
      );
      setResultat(response);
      setPaiementActuel(response.paiement);
      setEtape('resultat');
    } catch (error: unknown) {
      setErreur(error instanceof Error ? t(error.message) : t('Impossible d’annuler la transaction.'));
    } finally {
      setEnvoi(false);
    }
  };

  const reessayer = () => {
    setPaiementActuel(null);
    setResultat(null);
    setPin('');
    setErreur('');
    setEtape('paiement');
    setMontant(String(
      selection?.taxe?.partiel ? disponible : reste,
    ));
  };

  const fermerResultat = async () => {
    setResultat(null);
    setPaiementActuel(null);
    setPin('');
    setObligationId(null);
    setMontant('');
    setEtape('obligation');
    await charger(true);
  };

  const nomOperateur = (code?: string) =>
    code === 'orange_money' ? 'Orange Money' : code === 'airtel_money' ? 'Airtel Money' : 'MVola';
  const nomStatut = (code?: string) => {
    const raw = code ?? '—';
    const translated = t(raw);
    return translated === raw
      ? raw.replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase())
      : translated;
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
        <RefreshControl
          refreshing={actualisation}
          onRefresh={() => void charger(true)}
        />
      }
    >
      <Text style={s.titre}>{t('Paiements')}</Text>
      <Text style={s.intro}>{t('Choisissez une obligation, sélectionnez un opérateur Mobile Money, puis confirmez le paiement avec votre code PIN.')}</Text>

      {!!erreur && (
        <View style={s.bandeau}>
          <Text style={s.bandeauTexte}>{erreur}</Text>
        </View>
      )}

      {etape === 'obligation' && (
        <View style={s.carte}>
          <Text style={s.sousTitre}>{t('Choisir une obligation')}</Text>
          {aPayer.length === 0 ? (
            <Text style={s.vide}>{t('Aucune obligation avec un reste à payer.')}</Text>
          ) : aPayer.map((obligation) => (
            <Pressable key={obligation.id} style={s.option} onPress={() => choisirObligation(obligation)}>
              <View style={s.optionHaut}>
                <Text style={s.optionTitre}>{obligation.taxe?.libelle ?? `Obligation #${obligation.id}`}</Text>
                <Text style={s.resteRouge}>{argent(resteDe(obligation))}</Text>
              </View>
              <Text style={s.optionDetail}>
                {t('Payé')} {argent(obligation.montant_paye)} · {nomStatut(obligation.statut)}
              </Text>
              <Text style={s.fleche}>{t('Sélectionner')} →</Text>
            </Pressable>
          ))}
        </View>
      )}

      {etape === 'paiement' && selection && (
        <View style={s.carte}>
          <Pressable onPress={revenir}>
            <Text style={s.retour}>← {t('Changer d’obligation')}</Text>
          </Pressable>
          <Text style={s.sousTitre}>{t('Détail de l’obligation')}</Text>
          <View style={s.resume}>
            <Text style={s.optionTitre}>{selection.taxe?.libelle ?? `Obligation #${selection.id}`}</Text>
            <Text style={s.optionDetail}>{t('Reste à payer')} : {argent(reste)}</Text>
            <Text style={s.optionDetail}>{t('Disponible maintenant')} : {argent(disponible)}</Text>
          </View>

          <Text style={s.label}>{t('Choisir l’opérateur')}</Text>
          <View style={s.row}>
            {([
              ['mvola', 'MVola'],
              ['orange_money', 'Orange Money'],
              ['airtel_money', 'Airtel Money'],
            ] as const).map(([code, label]) => (
              <Pressable
                key={code}
                accessibilityRole="radio"
                accessibilityLabel={t(label)}
                accessibilityState={{ selected: operateur === code }}
                style={[s.chip, operateur === code && s.chipActive]}
                onPress={() => setOperateur(code)}
              >
                <Image
                  source={LOGOS_OPERATEURS[code]}
                  style={s.logoOperateur}
                  resizeMode="contain"
                />
              </Pressable>
            ))}
          </View>

          <Text style={s.label}>{t('Numéro de téléphone')}</Text>
          <TextInput
            style={s.input}
            value={telephone}
            onChangeText={setTelephone}
            keyboardType="phone-pad"
            placeholder="034 12 345 67"
            accessibilityLabel={t('Numéro de téléphone')}
          />

          <Text style={s.label}>{t('Montant à payer (Ar)')}</Text>
          <TextInput
            style={s.input}
            value={montant}
            onChangeText={setMontant}
            keyboardType="numeric"
            editable={autorisePaiementPartiel}
          />
          <Text style={s.note}>
            {t(autorisePaiementPartiel
              ? 'Vous pouvez payer une partie du solde disponible.'
              : 'Cette taxe doit être réglée en une seule fois.')}
          </Text>
          {paiementEnAttenteBloquant && (
            <Text style={s.note}>{t('Un paiement en attente réserve actuellement une partie du solde.')}</Text>
          )}

          <Pressable
            style={[s.bouton, (envoi || disponible <= 0 || paiementEnAttenteBloquant) && s.boutonOff]}
            disabled={envoi || disponible <= 0 || paiementEnAttenteBloquant}
            onPress={() => void envoyer()}
          >
            {envoi ? <ActivityIndicator color="#fff" /> : <Text style={s.boutonTexte}>{t('Continuer')} · {nomOperateur(operateur)}</Text>}
          </Pressable>
        </View>
      )}

      {etape === 'confirmation' && paiementActuel && (
        <View style={s.carte}>
          <Text style={s.sousTitre}>{t('Transaction en attente')}</Text>
          <Text style={s.optionDetail}>{t('La demande a été envoyée à l’opérateur. Saisissez votre code PIN à 4 chiffres.')}</Text>
          <Text style={s.reference}>{paiementActuel.transaction?.reference_externe}</Text>
          <Text style={s.label}>{t('Code PIN')}</Text>
          <TextInput
            style={s.input}
            value={pin}
            onChangeText={(value) => setPin(value.replace(/\D/g, '').slice(0, 4))}
            keyboardType="numeric"
            secureTextEntry
            maxLength={4}
            accessibilityLabel={t('Code PIN')}
          />
          <Text style={s.note}>{t('PIN 0000 : refus simulé. Tout autre PIN à 4 chiffres : succès.')}</Text>
          <Pressable
            style={[s.bouton, (envoi || pin.length !== 4) && s.boutonOff]}
            disabled={envoi || pin.length !== 4}
            onPress={() => void confirmer()}
          >
            {envoi ? <ActivityIndicator color="#fff" /> : <Text style={s.boutonTexte}>{t('Confirmer le paiement')}</Text>}
          </Pressable>
          <Pressable style={s.boutonSecondaire} disabled={envoi} onPress={() => void annuler()}>
            <Text style={s.boutonSecondaireTexte}>{t('Annuler la transaction')}</Text>
          </Pressable>
        </View>
      )}

      {etape === 'resultat' && resultat && (
        <View style={s.carte}>
          <Text style={[s.sousTitre, resultat.status === 'success' ? s.succes : s.echec]}>
            {t(resultat.status === 'success'
              ? 'Paiement réussi !'
              : resultat.status === 'cancelled'
                ? 'Paiement annulé'
                : 'Paiement échoué')}
          </Text>
          <Text style={s.optionDetail}>{t(resultat.message)}</Text>
          <Text style={s.optionDetail}>{t('Montant')} : {argent(resultat.montant)}</Text>
          <Text style={s.optionDetail}>{t('Opérateur')} : {nomOperateur(resultat.operateur)}</Text>
          <Text style={s.optionDetail}>{t('Référence transaction')} : {resultat.reference}</Text>
          {!!resultat.recu?.numero_recu && (
            <Text style={s.optionDetail}>{t('Reçu')} : {resultat.recu.numero_recu}</Text>
          )}
          {resultat.status === 'success' && resultat.recu && (
            <Pressable
              style={s.boutonSecondaire}
              onPress={() => router.push({
                pathname: '/recu',
                params: { paiement: String(resultat.paiement.id) },
              })}
            >
              <Text style={s.boutonSecondaireTexte}>{t('Voir le reçu')}</Text>
            </Pressable>
          )}
          {resultat.status !== 'success' && (
            <Pressable style={s.bouton} onPress={reessayer}>
              <Text style={s.boutonTexte}>{t('Réessayer')}</Text>
            </Pressable>
          )}
          <Pressable style={s.boutonSecondaire} onPress={() => void fermerResultat()}>
            <Text style={s.boutonSecondaireTexte}>{t('Fermer')}</Text>
          </Pressable>
        </View>
      )}

      {etape === 'obligation' && (
        <>
          <Text style={s.sousTitre}>{t('Historique serveur')}</Text>
          {paiements.length === 0 ? (
            <Text style={s.vide}>{t('Aucun paiement synchronisé.')}</Text>
          ) : paiements.map((paiement) => (
            <View key={paiement.id} style={s.carte}>
              <Text style={s.optionTitre}>
                {paiement.obligation?.taxe?.libelle ?? `Paiement #${paiement.id}`}
              </Text>
              <Text style={s.optionDetail}>
                {argent(paiement.montant)} · {
                  paiement.transaction?.operateur
                    ? nomOperateur(paiement.transaction.operateur)
                    : nomStatut(paiement.moyen)
                } · {nomStatut(paiement.statut)}
              </Text>
              {!!paiement.created_at && (
                <Text style={s.date}>{new Date(paiement.created_at).toLocaleString(locale)}</Text>
              )}
              {(paiement.statut === 'succes' || paiement.statut === 'reussi') && paiement.recu && (
                <Pressable
                  onPress={() => router.push({
                    pathname: '/recu',
                    params: { paiement: String(paiement.id) },
                  })}
                >
                  <Text style={s.fleche}>{t('Voir le reçu de ce paiement')} →</Text>
                </Pressable>
              )}
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  fond: { flex: 1, backgroundColor: '#F8FAFC' },
  page: { padding: 16, paddingBottom: 40, gap: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  titre: { fontSize: 24, fontWeight: '800', color: '#0F172A' },
  intro: { color: '#64748B', lineHeight: 20 },
  bandeau: { backgroundColor: '#FFF7ED', padding: 12, borderRadius: 10 },
  bandeauTexte: { color: '#9A3412' },
  carte: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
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
  resume: { backgroundColor: '#EFF6FF', borderRadius: 10, padding: 12 },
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
  note: { color: '#64748B', fontSize: 12, lineHeight: 18 },
  row: { flexDirection: 'row', gap: 8, marginTop: 4 },
  chip: {
    flex: 1,
    minWidth: 0,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 6,
    backgroundColor: '#fff',
  },
  chipActive: { backgroundColor: '#EFF6FF', borderColor: '#1D4ED8' },
  logoOperateur: { width: '100%', height: 78 },
  bouton: {
    backgroundColor: '#1D4ED8',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  boutonOff: { opacity: 0.6 },
  boutonTexte: { color: '#fff', fontWeight: '800', fontSize: 15 },
  boutonSecondaire: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  boutonSecondaireTexte: { color: '#334155', fontWeight: '700' },
  vide: { color: '#94A3B8', fontStyle: 'italic' },
  date: { color: '#94A3B8', fontSize: 12, marginTop: 4 },
  reference: { color: '#0F172A', fontWeight: '700', letterSpacing: 0.5, marginTop: 4 },
  succes: { color: '#15803D' },
  echec: { color: '#B91C1C' },
});
