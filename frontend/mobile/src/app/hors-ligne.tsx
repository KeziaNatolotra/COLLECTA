import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  DeviceEventEmitter,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { localeForLanguage, useLanguage } from '@/i18n';
import { lireFile, type OperationHorsLigne } from '@/offline/queue';
import {
  lireDonneesHorsLigne,
  type DonneesHorsLigne,
} from '@/offline/telechargement';

type ContribuableHorsLigne = DonneesHorsLigne['contribuables'][number];
type ObligationHorsLigne = ContribuableHorsLigne['fiche']['obligations'][number];
type Onglet =
  | 'retards'
  | 'penalites'
  | 'controles'
  | 'rapports'
  | 'contribuables'
  | 'paiements';

const montant = (value: number | string | null | undefined, locale: string) => {
  const parsed = Number(value ?? 0);
  return `${(Number.isFinite(parsed) ? parsed : 0).toLocaleString(locale)} Ar`;
};

const nomContribuable = (
  contribuable: ContribuableHorsLigne['fiche']['contribuable']
) =>
  contribuable.raison_sociale ||
  [contribuable.nom, contribuable.prenom].filter(Boolean).join(' ') ||
  '—';

const resteAPayer = (obligation: ObligationHorsLigne) =>
  Math.max(
    0,
    Number(
      obligation.reste_a_payer ??
        Number(obligation.montant_du) -
          Number(obligation.montant_paye) -
          Number(obligation.montant_exonere)
    ) || 0
  );

function dateLocale(value: string | null | undefined, locale: string) {
  if (!value) return '—';
  const date = new Date(
    /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value
  );
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString(locale);
}

function dateHeureLocale(value: string | null | undefined, locale: string) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString(locale);
}

function dateDuJour() {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function joursDeRetard(echeance: string, aujourdHui: string) {
  const debut = new Date(`${echeance}T12:00:00`);
  const fin = new Date(`${aujourdHui}T12:00:00`);
  return Math.max(1, Math.floor((fin.getTime() - debut.getTime()) / 86_400_000));
}

function LigneDetail({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.ligneDetail}>
      <Text style={styles.labelDetail}>{label}</Text>
      <Text style={styles.valeurDetail}>{value}</Text>
    </View>
  );
}

function Carte({ children }: { children: React.ReactNode }) {
  return <View style={styles.carte}>{children}</View>;
}

function statutLisible(statut: string, t: (value: string) => string) {
  const labels: Record<string, string> = {
    conforme: 'Conforme',
    paiement_a_effectuer: 'Paiement à effectuer',
    retard: 'En retard',
    non_identifie: 'Non identifié',
    anomalie: 'Anomalie',
    a_suivre: 'À suivre',
    succes: 'Payé',
    echec: 'Refusé',
    pending: 'En attente',
    a_payer: 'À payer',
    partiellement_payee: 'Partiellement payé',
    payee: 'Payée',
  };
  return t(labels[statut] ?? statut);
}

export default function HorsLigneScreen() {
  const { t, language } = useLanguage();
  const locale = localeForLanguage(language);
  const [donnees, setDonnees] = useState<DonneesHorsLigne | null>(null);
  const [operationsLocales, setOperationsLocales] = useState<OperationHorsLigne[]>([]);
  const [onglet, setOnglet] = useState<Onglet>('retards');
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const aujourdHui = dateDuJour();

  const charger = useCallback(async () => {
    setChargement(true);
    setErreur('');
    try {
      const [cache, operations] = await Promise.all([
        lireDonneesHorsLigne(),
        lireFile(),
      ]);
      setDonnees(cache);
      setOperationsLocales(operations);
    } catch (error: unknown) {
      setErreur(
        error instanceof Error
          ? t(error.message)
          : t('Impossible de lire les données hors ligne.')
      );
    } finally {
      setChargement(false);
    }
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      void charger();
    }, [charger])
  );

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(
      'COLLECTA:synchronise',
      () => void charger()
    );
    return () => subscription.remove();
  }, [charger]);

  if (chargement) {
    return (
      <View style={styles.centre}>
        <ActivityIndicator size="large" color="#1D4ED8" />
        <Text style={styles.texteMuet}>{t('Chargement...')}</Text>
      </View>
    );
  }

  if (!donnees) {
    return (
      <SafeAreaView style={styles.safe}>
        <Stack.Screen options={{ title: t('Données hors ligne') }} />
        <View style={styles.centre}>
          <Text style={styles.titre}>{t('Aucune donnée téléchargée')}</Text>
          <Text style={styles.texteMuet}>
            {erreur || t('Connectez-vous une fois avec du réseau.')}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const contribuables = donnees.contribuables ?? [];
  const zones = donnees.zones ?? [];
  const controlesServeur = donnees.controles ?? [];
  const paiementsServeur = donnees.paiements ?? [];
  const zoneParId = new Map(zones.map((zone) => [zone.id, zone.nom ?? `${t('Zone')} ${zone.id}`]));
  const contribuableParCode = new Map(
    contribuables
      .filter((contribuable) => contribuable.code)
      .map((contribuable) => [contribuable.code as string, contribuable])
  );
  const contribuableParId = new Map(
    contribuables.map((contribuable) => [
      contribuable.fiche.contribuable.id,
      contribuable,
    ])
  );
  const obligations = contribuables.flatMap((contribuable) =>
    (contribuable.fiche.obligations ?? []).map((obligation) => ({
      contribuable,
      obligation,
    }))
  );
  const enRetard = obligations.filter(
    ({ obligation }) =>
      resteAPayer(obligation) > 0 &&
      !!obligation.date_echeance &&
      obligation.date_echeance < aujourdHui
  );
  const penalitesDepassees = enRetard.filter(
    ({ obligation }) =>
      obligation.penalite_type !== null &&
      obligation.penalite_type !== 'aucune' &&
      Number(obligation.penalite_valeur ?? 0) > 0
  );

  const idsControlesServeur = new Set(
    controlesServeur.map((controle) => controle.client_operation_id)
  );
  const controlesLocaux = operationsLocales
    .filter(
      (operation) =>
        operation.type === 'controle' &&
        !idsControlesServeur.has(operation.id)
    )
    .map((operation) => {
      const donneesControle = operation.donnees;
      const contribuable = donneesControle.qr_code
        ? contribuableParCode.get(donneesControle.qr_code)
        : undefined;
      return {
        id: operation.id,
        contribuable_id: contribuable?.fiche.contribuable.id ?? null,
        statut: donneesControle.statut ?? 'non_identifie',
        observation: donneesControle.observation ?? null,
        effectue_at: donneesControle.effectue_at,
        latitude: null,
        longitude: null,
        local: true,
        contribuable,
      };
    });

  const controles = [
    ...controlesServeur.map((controle) => ({
      id: `serveur-${controle.id}`,
      client_operation_id: controle.client_operation_id,
      contribuable_id: controle.contribuable_id,
      statut: controle.statut,
      observation: controle.observation,
      effectue_at: controle.effectue_at,
      latitude: controle.latitude,
      longitude: controle.longitude,
      local: false,
      contribuable:
        contribuableParId.get(controle.contribuable_id) ??
        (controle.contribuable
          ? {
              code: null,
              fiche: {
                valide: true,
                contribuable: {
                  id: controle.contribuable.id,
                  nom: controle.contribuable.nom,
                  prenom: controle.contribuable.prenom,
                  reference:
                    controle.contribuable.contribuable?.reference ?? '',
                  zone_id: controle.contribuable.contribuable?.zone_id ?? null,
                },
                obligations: [],
                taxes: [],
              },
            }
          : undefined),
    })),
    ...controlesLocaux,
  ].sort(
    (a, b) =>
      new Date(b.effectue_at).getTime() - new Date(a.effectue_at).getTime()
  );

  const dernierControleParContribuable = new Map<
    number,
    (typeof controles)[number]
  >();
  controles.forEach((controle) => {
    if (
      controle.contribuable_id !== null &&
      !dernierControleParContribuable.has(controle.contribuable_id)
    ) {
      dernierControleParContribuable.set(controle.contribuable_id, controle);
    }
  });

  const paiementLocal = operationsLocales
    .filter((operation) => operation.type === 'paiement')
    .map((operation) => {
      const lienObligation = obligations.find(
        ({ obligation }) =>
          obligation.id === operation.donnees.obligation_id
      );
      return {
        id: `local-${operation.id}`,
        contribuable: lienObligation?.contribuable,
        nomServeur: '',
        referenceServeur: '',
        taxe: lienObligation?.obligation.libelle ?? t('Taxe non précisée'),
        montant: operation.donnees.montant ?? 0,
        moyen: operation.donnees.moyen ?? '—',
        statut: operation.statut === 'erreur' ? 'echec' : 'pending',
        date: operation.donnees.effectue_at,
        reference: null,
        local: true,
      };
    });
  const paiements = [
    ...paiementsServeur.map((paiement) => {
      const contribuable =
        paiement.obligation?.contribuable?.id
          ? contribuableParId.get(
              paiement.obligation.contribuable.id
            )
          : undefined;
      return {
        id: `serveur-${paiement.id}`,
        contribuable,
        nomServeur: paiement.obligation?.contribuable
          ? [
              paiement.obligation.contribuable.nom,
              paiement.obligation.contribuable.prenom,
            ]
              .filter(Boolean)
              .join(' ')
          : '',
        referenceServeur:
          paiement.obligation?.contribuable?.contribuable?.reference ?? '',
        taxe: paiement.obligation?.taxe?.libelle ?? t('Taxe non précisée'),
        montant: paiement.montant,
        moyen: paiement.moyen,
        statut: paiement.statut,
        date: paiement.created_at,
        reference: paiement.virement_reference,
        local: false,
      };
    }),
    ...paiementLocal,
  ].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const onglets: { id: Onglet; titre: string; compte: number }[] = [
    { id: 'retards', titre: t('En retard'), compte: enRetard.length },
    { id: 'penalites', titre: t('Pénalités'), compte: penalitesDepassees.length },
    {
      id: 'controles',
      titre: t('Déjà contrôlés'),
      compte: dernierControleParContribuable.size,
    },
    { id: 'rapports', titre: t('Rapports terrain'), compte: controles.length },
    { id: 'contribuables', titre: t('Ma zone'), compte: contribuables.length },
    { id: 'paiements', titre: t('Paiements'), compte: paiements.length },
  ];
  const titreOnglet = onglets.find((item) => item.id === onglet)?.titre ?? '';

  return (
    <SafeAreaView style={styles.safe}>
      <Stack.Screen options={{ title: t('Situation terrain hors ligne') }} />
      <ScrollView contentContainerStyle={styles.contenu}>
        <View style={styles.entete}>
          <Text style={styles.titre}>{t('Situation terrain hors ligne')}</Text>
          <Text style={styles.texteMuet}>
            {t('Dernière synchronisation')} :{' '}
            {dateHeureLocale(donnees.synchronise_at, locale)}
          </Text>
          <Text style={styles.texteMuet}>
            {t('Zones d’affectation')} :{' '}
            {zones.map((zone) => zone.nom ?? `${t('Zone')} ${zone.id}`).join(', ') ||
              '—'}
          </Text>
        </View>

        {!!erreur && (
          <View style={styles.erreur}>
            <Text style={styles.erreurTexte}>{erreur}</Text>
          </View>
        )}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.onglets}
        >
          {onglets.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => setOnglet(item.id)}
              style={[styles.onglet, onglet === item.id && styles.ongletActif]}
            >
              <Text
                style={[
                  styles.ongletTexte,
                  onglet === item.id && styles.ongletTexteActif,
                ]}
              >
                {item.titre} · {item.compte}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <Text style={styles.titreSection}>{titreOnglet}</Text>

        {onglet === 'retards' &&
          (enRetard.length === 0 ? (
            <Carte>
              <Text style={styles.texteMuet}>
                {t('Aucun contribuable en retard dans les données téléchargées.')}
              </Text>
            </Carte>
          ) : (
            enRetard.map(({ contribuable, obligation }) => (
              <Carte key={`retard-${contribuable.fiche.contribuable.id}-${obligation.id}`}>
                <Text style={styles.titreCarte}>
                  {nomContribuable(contribuable.fiche.contribuable)}
                </Text>
                <Text style={styles.texteMuet}>
                  {t('Référence')} : {contribuable.fiche.contribuable.reference}
                </Text>
                <Text style={styles.texteMuet}>
                  {contribuable.fiche.contribuable.activite ?? t('Activité non précisée')}
                </Text>
                <LigneDetail
                  label={t('Taxe')}
                  value={obligation.libelle ?? t('Taxe non précisée')}
                />
                <LigneDetail
                  label={t('Date d’échéance')}
                  value={dateLocale(obligation.date_echeance, locale)}
                />
                <LigneDetail
                  label={t('Date limite avant pénalité')}
                  value={dateLocale(obligation.date_echeance, locale)}
                />
                <LigneDetail
                  label={t('Jours de retard')}
                  value={String(
                    joursDeRetard(obligation.date_echeance ?? aujourdHui, aujourdHui)
                  )}
                />
                <Text style={styles.montantEnRetard}>
                  {t('Reste à payer')} : {montant(resteAPayer(obligation), locale)}
                </Text>
              </Carte>
            ))
          ))}

        {onglet === 'penalites' &&
          (penalitesDepassees.length === 0 ? (
            <Carte>
              <Text style={styles.texteMuet}>
                {t('Aucune pénalité échue dans les données téléchargées.')}
              </Text>
            </Carte>
          ) : (
            penalitesDepassees.map(({ contribuable, obligation }) => (
              <Carte key={`penalite-${contribuable.fiche.contribuable.id}-${obligation.id}`}>
                <Text style={styles.titreCarte}>
                  {nomContribuable(contribuable.fiche.contribuable)}
                </Text>
                <Text style={styles.texteMuet}>
                  {t('Référence')} : {contribuable.fiche.contribuable.reference}
                </Text>
                <LigneDetail
                  label={t('Taxe')}
                  value={obligation.libelle ?? t('Taxe non précisée')}
                />
                <LigneDetail
                  label={t('Date limite avant pénalité')}
                  value={dateLocale(obligation.date_echeance, locale)}
                />
                <LigneDetail
                  label={t('Pénalité prévue')}
                  value={`${t(obligation.penalite_type ?? '')} · ${montant(
                    obligation.penalite_valeur,
                    locale
                  )}`}
                />
                <LigneDetail
                  label={t('Pénalité enregistrée')}
                  value={montant(obligation.penalite, locale)}
                />
                <Text style={styles.montantEnRetard}>
                  {t('Reste à payer')} : {montant(resteAPayer(obligation), locale)}
                </Text>
              </Carte>
            ))
          ))}

        {onglet === 'controles' &&
          (dernierControleParContribuable.size === 0 ? (
            <Carte>
              <Text style={styles.texteMuet}>{t('Aucun contribuable contrôlé.')}</Text>
            </Carte>
          ) : (
            Array.from(dernierControleParContribuable.values()).map((controle) => (
              <Carte key={`controle-contribuable-${controle.contribuable_id}`}>
                <Text style={styles.titreCarte}>
                  {controle.contribuable
                    ? nomContribuable(controle.contribuable.fiche.contribuable)
                    : t('Contribuable non identifié')}
                </Text>
                <LigneDetail
                  label={t('Référence')}
                  value={
                    controle.contribuable?.fiche.contribuable.reference ?? '—'
                  }
                />
                <LigneDetail
                  label={t('Dernier contrôle')}
                  value={dateHeureLocale(controle.effectue_at, locale)}
                />
                <LigneDetail
                  label={t('Résultat')}
                  value={statutLisible(controle.statut, t)}
                />
                <LigneDetail
                  label={t('Zone')}
                  value={
                    zoneParId.get(
                      controle.contribuable?.fiche.contribuable.zone_id ?? -1
                    ) ?? '—'
                  }
                />
              </Carte>
            ))
          ))}

        {onglet === 'rapports' &&
          (controles.length === 0 ? (
            <Carte>
              <Text style={styles.texteMuet}>
                {t('Aucun rapport de contrôle téléchargé.')}
              </Text>
            </Carte>
          ) : (
            controles.map((controle) => (
              <Carte key={controle.id}>
                <View style={styles.ligneEnteteCarte}>
                  <Text style={styles.titreCarte}>{t('Rapport de contrôle')}</Text>
                  <Text
                    style={[
                      styles.badge,
                      controle.local ? styles.badgeLocal : styles.badgeServeur,
                    ]}
                  >
                    {controle.local
                      ? t('À synchroniser')
                      : t('Synchronisé')}
                  </Text>
                </View>
                <LigneDetail
                  label={t('Date et heure')}
                  value={dateHeureLocale(controle.effectue_at, locale)}
                />
                <LigneDetail
                  label={t('Contribuable')}
                  value={
                    controle.contribuable
                      ? `${nomContribuable(
                          controle.contribuable.fiche.contribuable
                        )} · ${controle.contribuable.fiche.contribuable.reference}`
                      : t('Contribuable non identifié')
                  }
                />
                <LigneDetail
                  label={t('Zone')}
                  value={
                    zoneParId.get(
                      controle.contribuable?.fiche.contribuable.zone_id ?? -1
                    ) ?? '—'
                  }
                />
                <LigneDetail
                  label={t('Résultat')}
                  value={statutLisible(controle.statut, t)}
                />
                <LigneDetail
                  label={t('Observation')}
                  value={controle.observation ?? '—'}
                />
                {controle.latitude != null && controle.longitude != null && (
                  <LigneDetail
                    label={t('Position')}
                    value={`${controle.latitude}, ${controle.longitude}`}
                  />
                )}
              </Carte>
            ))
          ))}

        {onglet === 'contribuables' &&
          (contribuables.length === 0 ? (
            <Carte>
              <Text style={styles.texteMuet}>
                {t('Aucun contribuable dans vos zones d’affectation.')}
              </Text>
            </Carte>
          ) : (
            contribuables.map((contribuable) => (
              <Carte key={contribuable.fiche.contribuable.id}>
                <Text style={styles.titreCarte}>
                  {nomContribuable(contribuable.fiche.contribuable)}
                </Text>
                <LigneDetail
                  label={t('Référence')}
                  value={contribuable.fiche.contribuable.reference}
                />
                <LigneDetail
                  label={t('Type de contribuable')}
                  value={contribuable.fiche.contribuable.type ?? '—'}
                />
                <LigneDetail
                  label={t('Activité')}
                  value={contribuable.fiche.contribuable.activite ?? '—'}
                />
                <LigneDetail
                  label={t('Zone')}
                  value={
                    zoneParId.get(
                      contribuable.fiche.contribuable.zone_id ?? -1
                    ) ?? '—'
                  }
                />
                <LigneDetail
                  label={t('Obligations impayées')}
                  value={String(
                    contribuable.fiche.obligations.filter(
                      (obligation) => resteAPayer(obligation) > 0
                    ).length
                  )}
                />
              </Carte>
            ))
          ))}

        {onglet === 'paiements' &&
          (paiements.length === 0 ? (
            <Carte>
              <Text style={styles.texteMuet}>
                {t('Aucun paiement effectué par cet agent.')}
              </Text>
            </Carte>
          ) : (
            paiements.map((paiement) => (
              <Carte key={paiement.id}>
                <View style={styles.ligneEnteteCarte}>
                  <Text style={styles.titreCarte}>
                    {paiement.contribuable
                      ? nomContribuable(paiement.contribuable.fiche.contribuable)
                      : paiement.nomServeur || t('Contribuable non identifié')}
                  </Text>
                  <Text
                    style={[
                      styles.badge,
                      paiement.local ? styles.badgeLocal : styles.badgeServeur,
                    ]}
                  >
                    {paiement.local ? t('Local') : t('Serveur')}
                  </Text>
                </View>
                <LigneDetail
                  label={t('Référence')}
                  value={
                    paiement.contribuable?.fiche.contribuable.reference ??
                    paiement.referenceServeur ??
                    '—'
                  }
                />
                <LigneDetail label={t('Taxe')} value={paiement.taxe} />
                <LigneDetail
                  label={t('Montant')}
                  value={montant(paiement.montant, locale)}
                />
                <LigneDetail
                  label={t('Moyen de paiement')}
                  value={t(paiement.moyen)}
                />
                <LigneDetail
                  label={t('Statut')}
                  value={statutLisible(paiement.statut, t)}
                />
                <LigneDetail
                  label={t('Date')}
                  value={dateHeureLocale(paiement.date, locale)}
                />
                {!!paiement.reference && (
                  <LigneDetail
                    label={t('Référence du virement')}
                    value={paiement.reference}
                  />
                )}
              </Carte>
            ))
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  contenu: {
    padding: 16,
    paddingBottom: 36,
    gap: 10,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  centre: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
    backgroundColor: '#F8FAFC',
  },
  entete: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  titre: { color: '#0F172A', fontSize: 22, fontWeight: '800' },
  texteMuet: { color: '#64748B', lineHeight: 20 },
  onglets: { gap: 8, paddingVertical: 4 },
  onglet: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  ongletActif: { backgroundColor: '#1D4ED8', borderColor: '#1D4ED8' },
  ongletTexte: { color: '#334155', fontSize: 13, fontWeight: '600' },
  ongletTexteActif: { color: '#FFFFFF' },
  titreSection: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
  },
  carte: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  titreCarte: { color: '#0F172A', fontSize: 16, fontWeight: '700', flexShrink: 1 },
  ligneDetail: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  labelDetail: { color: '#64748B', flex: 1, fontSize: 13 },
  valeurDetail: {
    color: '#1E293B',
    flex: 1.4,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'right',
  },
  montantEnRetard: { color: '#B91C1C', fontWeight: '800', marginTop: 2 },
  ligneEnteteCarte: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  badge: {
    overflow: 'hidden',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 11,
    fontWeight: '700',
  },
  badgeLocal: { color: '#92400E', backgroundColor: '#FEF3C7' },
  badgeServeur: { color: '#166534', backgroundColor: '#DCFCE7' },
  erreur: { backgroundColor: '#FEE2E2', borderRadius: 10, padding: 12 },
  erreurTexte: { color: '#991B1B' },
});
