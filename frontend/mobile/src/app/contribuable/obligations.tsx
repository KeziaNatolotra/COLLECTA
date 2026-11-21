import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { api } from '@/api';
import { useAuth } from '@/auth';
import { formatDateOnly } from '@/date';
import { localeForLanguage, useLanguage } from '@/i18n';

type Obligation = {
  id: number;
  montant_du?: number | string;
  montant_paye?: number | string;
  reste_a_payer?: number | string;
  statut?: string;
  date_echeance?: string;
  periode_debut?: string;
  periode_fin?: string;
  paiements_en_attente?: number | string;
  montant_exonere?: number | string;
  taxe?: { libelle?: string; partiel?: boolean };
};

const formatArgent = (valeur: number | string | undefined, locale: string) =>
  `${Math.round(Number(valeur ?? 0)).toLocaleString(locale)} Ar`;

const statutLisible = (statut?: string) => {
  switch ((statut ?? '').toLowerCase()) {
    case 'en_retard':
      return 'En retard';
    case 'payee':
    case 'payée':
      return 'Payée';
    case 'partiellement_payee':
      return 'Partiellement payée';
    case 'en_attente':
      return 'En attente';
    case 'a_payer':
      return 'À payer';
    case 'exoneree':
      return 'Exonérée';
    case 'annulee':
      return 'Annulée';
    default:
      return statut || 'Non précisé';
  }
};

export default function ObligationsScreen() {
  const router = useRouter();
  const { permissions } = useAuth();
  const { t, language } = useLanguage();
  const argent = (value: number | string | undefined) =>
    formatArgent(value, localeForLanguage(language));
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [loading, setLoading] = useState(true);
  const [actualisation, setActualisation] = useState(false);
  const [erreur, setErreur] = useState('');
  const [recherche, setRecherche] = useState('');

  const charger = useCallback(async (rafraichir = false) => {
    if (rafraichir) setActualisation(true);
    else setLoading(true);

    setErreur('');

    try {
      const resultat = await api<Obligation[]>('/api/obligations');
      setObligations(Array.isArray(resultat) ? resultat : []);
    } catch (e: unknown) {
      setErreur(
        e instanceof Error
          ? t(e.message)
          : t('Impossible de charger vos obligations.')
      );
    } finally {
      setLoading(false);
      setActualisation(false);
    }
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      void charger();
    }, [charger])
  );

  const resteTotal = obligations.reduce(
    (total, obligation) =>
      total + Math.max(
        0,
        Number(obligation.reste_a_payer ??
          (Number(obligation.montant_du ?? 0) -
            Number(obligation.montant_paye ?? 0) -
            Number(obligation.montant_exonere ?? 0))),
      ),
    0
  );
  const obligationsFiltrees = obligations.filter((obligation) =>
    (obligation.taxe?.libelle ?? `Obligation ${obligation.id}`)
      .toLocaleLowerCase(language === 'mg' ? 'mg-MG' : 'fr-FR')
      .includes(recherche.trim().toLocaleLowerCase(language === 'mg' ? 'mg-MG' : 'fr-FR'))
  );
  const peutPayer = permissions.includes('paiements.initiate');
  const ouvrirPaiement = (obligation: Obligation) => {
    router.push({
      pathname: '/contribuable/paiements',
      params: { obligationId: String(obligation.id) },
    });
  };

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
      <Text style={styles.titre}>{t('Mes obligations fiscales')}</Text>
      <Text style={styles.intro}>
        {t('Consultez les montants dus et l’état de vos obligations.')}
      </Text>
      <TextInput
        style={styles.recherche}
        value={recherche}
        onChangeText={setRecherche}
        placeholder={t('Rechercher par taxe')}
        accessibilityLabel={t('Rechercher une obligation')}
      />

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
              <Text
                style={styles.reessayer}
                onPress={() => void charger()}
              >
                {t('Réessayer')}
              </Text>
            </View>
          )}

          {!erreur && (
            <View style={styles.resume}>
              <Text style={styles.resumeLabel}>{t('Reste total à payer')}</Text>
              <Text style={styles.resumeMontant}>
                {argent(resteTotal)}
              </Text>
              <Text style={styles.resumeNote}>
                {obligations.length} {t('obligation(s) enregistrée(s)')}
              </Text>
            </View>
          )}

          {obligationsFiltrees.length === 0 && !erreur ? (
            <View style={styles.carte}>
              <Text style={styles.vide}>
                {obligations.length === 0
                  ? t('Aucune obligation à afficher pour le moment.')
                  : t('Aucune obligation ne correspond à cette recherche.')}
              </Text>
            </View>
          ) : (
            obligationsFiltrees.map((obligation) => {
              const reste = Math.max(
                0,
                Number(obligation.reste_a_payer ??
                  (Number(obligation.montant_du ?? 0) -
                    Number(obligation.montant_paye ?? 0) -
                    Number(obligation.montant_exonere ?? 0))),
              );
              const paiementsEnAttente = Number(obligation.paiements_en_attente ?? 0);
              const statutPayable = ['a_payer', 'en_retard', 'partiellement_payee']
                .includes(obligation.statut ?? '');
              const canPay = peutPayer &&
                statutPayable &&
                reste > paiementsEnAttente &&
                (obligation.taxe?.partiel === true || paiementsEnAttente === 0);

              return (
              <View key={obligation.id} style={styles.carte}>
                <Text style={styles.nomTaxe}>
                  {obligation.taxe?.libelle ??
                    `Obligation n° ${obligation.id}`}
                </Text>

                <View style={styles.ligne}>
                  <Text style={styles.label}>{t('Montant dû')}</Text>
                  <Text style={styles.valeur}>
                    {argent(obligation.montant_du)}
                  </Text>
                </View>

                <View style={styles.ligne}>
                  <Text style={styles.label}>{t('Déjà payé')}</Text>
                  <Text style={styles.valeur}>
                    {argent(obligation.montant_paye)}
                  </Text>
                </View>

                <View style={styles.ligne}>
                  <Text style={styles.label}>{t('Reste à payer')}</Text>
                  <Text style={styles.reste}>
                    {argent(reste)}
                  </Text>
                </View>

                <View style={styles.separateur} />

                <Text style={styles.statut}>
                  {t('Statut')} : {t(statutLisible(obligation.statut))}
                </Text>

                {!!obligation.date_echeance && (
                  <Text style={styles.echeance}>
                    {t('Échéance')} : {formatDateOnly(obligation.date_echeance)}
                  </Text>
                )}
                {!!(obligation.periode_debut || obligation.periode_fin) && (
                  <Text style={styles.echeance}>
                    {t('Période')} : {formatDateOnly(obligation.periode_debut)} – {formatDateOnly(obligation.periode_fin)}
                  </Text>
                )}
                {canPay && (
                  <Pressable
                    style={styles.boutonPayer}
                    onPress={() => ouvrirPaiement(obligation)}
                  >
                    <Text style={styles.boutonPayerTexte}>{t('Payer')}</Text>
                  </Pressable>
                )}
              </View>
              );
            })
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fond: { flex: 1, backgroundColor: '#F8FAFC' },
   
  page: { padding: 18, paddingBottom: 32 },
  titre: {
    color: '#0F172A',
    fontSize: 23,
    fontWeight: '700',
  },
  intro: {
    color: '#64748B',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 18,
  },
  recherche: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: '#0F172A',
    marginBottom: 14,
  },
  chargement: { marginTop: 40 },
  resume: {
    backgroundColor: '#1D4ED8',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  resumeLabel: { color: '#DBEAFE', fontSize: 14 },
  resumeMontant: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: '700',
    marginTop: 8,
  },
  resumeNote: { color: '#DBEAFE', fontSize: 12, marginTop: 8 },
  carte: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  nomTaxe: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 14,
  },
  ligne: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 10,
  },
  label: { color: '#64748B', fontSize: 13, flex: 1 },
  valeur: { color: '#0F172A', fontSize: 13, fontWeight: '500' },
  reste: { color: '#1D4ED8', fontSize: 13, fontWeight: '700' },
  separateur: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 6,
  },
  statut: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  echeance: { color: '#64748B', fontSize: 12, marginTop: 7 },
  boutonPayer: {
    backgroundColor: '#1D4ED8',
    borderRadius: 9,
    alignItems: 'center',
    padding: 11,
    marginTop: 10,
  },
  boutonPayerTexte: { color: '#FFFFFF', fontWeight: '700' },
  vide: { color: '#64748B', lineHeight: 21 },
  erreur: {
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  erreurTexte: { color: '#991B1B' },
  reessayer: {
    color: '#1D4ED8',
    fontWeight: '700',
    marginTop: 10,
  },
});
