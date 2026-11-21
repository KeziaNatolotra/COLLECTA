import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';

import { api } from '@/api';
import { localeForLanguage, useLanguage } from '@/i18n';

type Contribuable = {
  nom: string;
  prenom?: string | null;
  contribuable?: { reference?: string | null } | null;
};

type Obligation = {
  id: number;
  date_echeance?: string | null;
  montant_du: number | string;
  montant_paye: number | string;
  montant_exonere?: number | string;
  paiements_en_attente?: number | string | null;
  statut: string;
  taxe?: { libelle?: string | null } | null;
  contribuable?: Contribuable | null;
};

type Paiement = {
  id: number;
  montant: number | string;
  moyen: string;
  statut: string;
  motif_refus?: string | null;
  virement_reference?: string | null;
  virement_effectue_at?: string | null;
  virement_deadline_at?: string | null;
  created_at?: string;
  obligation?: {
    taxe?: { libelle?: string | null } | null;
    contribuable?: Contribuable | null;
  } | null;
};

type ApiPage<T> = {
  items: T[];
  hasMore: boolean;
};

type NativeFilePart = {
  uri: string;
  name: string;
  type: string;
};

function extractApiPage<T>(payload: unknown): ApiPage<T> {
  if (Array.isArray(payload)) {
    return { items: payload as T[], hasMore: false };
  }
  if (!payload || typeof payload !== 'object') {
    return { items: [], hasMore: false };
  }

  const response = payload as Record<string, unknown>;
  const pagination = response.pagination && typeof response.pagination === 'object'
    ? response.pagination as Record<string, unknown>
    : response;

  return {
    items: Array.isArray(response.data) ? response.data as T[] : [],
    hasMore: pagination.has_more_pages === true || pagination.next_page_url != null,
  };
}

const montantNumerique = (value: number | string | null | undefined) =>
  Number(value ?? 0) || 0;

const resteAPayer = (obligation: Obligation) =>
  Math.max(
    0,
    montantNumerique(obligation.montant_du) -
      montantNumerique(obligation.montant_paye) -
      montantNumerique(obligation.montant_exonere),
  );

const parseMontant = (value: string) =>
  Number(value.trim().replace(/\s/g, '').replace(',', '.'));

function formatDate(value: string | null | undefined, locale: string) {
  if (!value) return '—';
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString(locale);
}

function formatDateHeure(value: string | null | undefined, locale: string) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString(locale, { timeZone: 'Indian/Antananarivo' });
}

export default function CollecteurPaiement() {
  const { t, language } = useLanguage();
  const locale = localeForLanguage(language);
  const [obligations, setObligations] = useState<Obligation[]>([]);
  const [paiements, setPaiements] = useState<Paiement[]>([]);
  const [pageObligations, setPageObligations] = useState(1);
  const [pagePaiements, setPagePaiements] = useState(1);
  const [plusObligations, setPlusObligations] = useState(false);
  const [plusPaiements, setPlusPaiements] = useState(false);
  const [chargement, setChargement] = useState(true);
  const [actualisation, setActualisation] = useState(false);
  const [chargementPlusObligations, setChargementPlusObligations] = useState(false);
  const [chargementPlusPaiements, setChargementPlusPaiements] = useState(false);
  const [encaissementId, setEncaissementId] = useState<number | null>(null);
  const [montants, setMontants] = useState<Record<number, string>>({});
  const [paiementVirement, setPaiementVirement] = useState<Paiement | null>(null);
  const [montantVirement, setMontantVirement] = useState('');
  const [referenceVirement, setReferenceVirement] = useState('');
  const [preuveVirement, setPreuveVirement] =
    useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [envoiVirement, setEnvoiVirement] = useState(false);
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');

  const charger = useCallback(async (rafraichir = false) => {
    if (rafraichir) setActualisation(true);
    else setChargement(true);
    setErreur('');

    try {
      const [obligationsResultat, paiementsResultat] = await Promise.all([
        api<unknown>('/api/collectes/obligations?page=1'),
        api<unknown>('/api/paiements?page=1'),
      ]);
      const obligationsPage = extractApiPage<Obligation>(obligationsResultat);
      const paiementsPage = extractApiPage<Paiement>(paiementsResultat);

      setObligations(obligationsPage.items);
      setPaiements(paiementsPage.items);
      setPlusObligations(obligationsPage.hasMore);
      setPlusPaiements(paiementsPage.hasMore);
      setPageObligations(1);
      setPagePaiements(1);
    } catch (error: unknown) {
      setErreur(error instanceof Error
        ? t(error.message)
        : t('Impossible de charger les opérations de collecte.'));
    } finally {
      setChargement(false);
      setActualisation(false);
    }
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      void charger();
    }, [charger])
  );

  const chargerPlusObligations = async () => {
    const prochainePage = pageObligations + 1;
    setChargementPlusObligations(true);
    setErreur('');
    try {
      const resultat = await api<unknown>(
        `/api/collectes/obligations?page=${prochainePage}`
      );
      const page = extractApiPage<Obligation>(resultat);
      setObligations((courantes) => [...courantes, ...page.items]);
      setPlusObligations(page.hasMore);
      setPageObligations(prochainePage);
    } catch (error: unknown) {
      setErreur(error instanceof Error
        ? t(error.message)
        : t('Impossible de charger les obligations suivantes.'));
    } finally {
      setChargementPlusObligations(false);
    }
  };

  const chargerPlusPaiements = async () => {
    const prochainePage = pagePaiements + 1;
    setChargementPlusPaiements(true);
    setErreur('');
    try {
      const resultat = await api<unknown>(`/api/paiements?page=${prochainePage}`);
      const page = extractApiPage<Paiement>(resultat);
      setPaiements((courants) => [...courants, ...page.items]);
      setPlusPaiements(page.hasMore);
      setPagePaiements(prochainePage);
    } catch (error: unknown) {
      setErreur(error instanceof Error
        ? t(error.message)
        : t('Impossible de charger les paiements suivants.'));
    } finally {
      setChargementPlusPaiements(false);
    }
  };

  const encaisser = async (obligation: Obligation) => {
    const montantDisponible = Math.max(
      0,
      resteAPayer(obligation) - montantNumerique(obligation.paiements_en_attente),
    );
    const montant = parseMontant(montants[obligation.id] ?? String(montantDisponible));

    if (!Number.isFinite(montant) || montant <= 0 || montant > montantDisponible) {
      setErreur(t('Saisissez un montant valide, inférieur ou égal au solde disponible.'));
      return;
    }

    setEncaissementId(obligation.id);
    setErreur('');
    setMessage('');
    try {
      const paiement = await api<Paiement>('/api/collectes/paiements', {
        method: 'POST',
        body: { obligation_id: obligation.id, montant },
      });
      setMessage(
        `${t('Encaissement de')} ${formatArgent(paiement.montant)} ${t('enregistré. Déclarez le virement avant 20 h.')}`
      );
      setMontants((courants) => {
        const prochains = { ...courants };
        delete prochains[obligation.id];
        return prochains;
      });
      await charger(true);
    } catch (error: unknown) {
      setErreur(error instanceof Error
        ? t(error.message)
        : t('Impossible d’enregistrer cet encaissement.'));
    } finally {
      setEncaissementId(null);
    }
  };

  const ouvrirVirement = (paiement: Paiement) => {
    setPaiementVirement(paiement);
    setMontantVirement(String(paiement.montant));
    setReferenceVirement('');
    setPreuveVirement(null);
    setErreur('');
  };

  const choisirPreuve = async () => {
    setErreur('');
    try {
      const resultat = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png'],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (resultat.canceled) return;

      const fichier = resultat.assets[0];
      if (fichier.size != null && fichier.size > 5 * 1024 * 1024) {
        setErreur(t('Le justificatif doit faire 5 Mo maximum.'));
        return;
      }

      setPreuveVirement(fichier);
    } catch (error: unknown) {
      setErreur(error instanceof Error
        ? t(error.message)
        : t('Impossible de sélectionner le justificatif.'));
    }
  };

  const fermerVirement = () => {
    if (envoiVirement) return;
    setPaiementVirement(null);
    setPreuveVirement(null);
    setErreur('');
  };

  const declarerVirement = async () => {
    if (!paiementVirement) return;
    if (!referenceVirement.trim()) {
      setErreur(t('La référence du virement est obligatoire.'));
      return;
    }
    if (!preuveVirement) {
      setErreur(t('Le justificatif du virement est obligatoire.'));
      return;
    }

    const formulaire = new FormData();
    formulaire.append('virement_montant', montantVirement);
    formulaire.append('virement_reference', referenceVirement.trim());
    if (Platform.OS === 'web') {
      if (!preuveVirement.file) {
        setErreur(t('Impossible de lire le justificatif sélectionné.'));
        return;
      }
      formulaire.append('preuve_virement', preuveVirement.file, preuveVirement.name);
    } else {
      const formulaireNatif = formulaire as FormData & {
        append(name: string, value: NativeFilePart): void;
      };
      formulaireNatif.append('preuve_virement', {
        uri: preuveVirement.uri,
        name: preuveVirement.name,
        type: preuveVirement.mimeType ?? 'application/octet-stream',
      });
    }

    setEnvoiVirement(true);
    setErreur('');
    setMessage('');
    try {
      await api<Paiement>(
        `/api/collectes/paiements/${paiementVirement.id}/virement`,
        { method: 'POST', body: formulaire },
      );
      setMessage(t('Virement enregistré. La responsable financière a été notifiée pour validation.'));
      setPaiementVirement(null);
      setPreuveVirement(null);
      await charger(true);
    } catch (error: unknown) {
      setErreur(error instanceof Error
        ? t(error.message)
        : t('Impossible d’enregistrer ce virement.'));
    } finally {
      setEnvoiVirement(false);
    }
  };

  const formatArgent = (value: number | string) =>
    `${Math.round(montantNumerique(value)).toLocaleString(locale)} Ar`;

  const statutLisible = (paiement: Paiement) => {
    if (paiement.statut === 'succes') return t('Payé');
    if (paiement.statut === 'echec') return t('Refusé');
    if (paiement.statut === 'annule') return t('Annulé');
    if (paiement.statut === 'pending' && paiement.virement_effectue_at) {
      return t('Virement transmis, en attente de validation');
    }
    if (paiement.statut === 'pending' && paiement.moyen === 'especes') {
      return t('En attente du virement');
    }
    return t(paiement.statut);
  };

  return (
    <>
      <ScrollView
        contentContainerStyle={s.page}
        refreshControl={
          <RefreshControl refreshing={actualisation} onRefresh={() => void charger(true)} />
        }
      >
        <Text style={s.titre}>{t('Mes opérations de collecte')}</Text>
        <Text style={s.intro}>{t('Consultez les obligations impayées de vos zones et enregistrez les encaissements en espèces.')}</Text>

        {!!erreur && <Text style={s.erreur}>{erreur}</Text>}
        {!!message && <Text style={s.message}>{message}</Text>}

        <Text style={s.sectionTitre}>{t('Obligations à recouvrer')}</Text>
        <Text style={s.intro}>{t('Obligations impayées des contribuables dans vos zones affectées.')}</Text>

        {chargement ? (
          <ActivityIndicator size="large" color="#2563EB" style={s.chargement} />
        ) : obligations.length === 0 ? (
          <View style={s.carte}>
            <Text style={s.texte}>{t('Aucune obligation impayée dans vos zones affectées.')}</Text>
          </View>
        ) : (
          obligations.map((obligation) => {
            const disponible = Math.max(
              0,
              resteAPayer(obligation) - montantNumerique(obligation.paiements_en_attente),
            );
            const contribuable = obligation.contribuable;
            const nom = [contribuable?.prenom, contribuable?.nom]
              .filter(Boolean)
              .join(' ') || t('Contribuable');
            const enCours = encaissementId === obligation.id;

            return (
              <View key={obligation.id} style={s.carte}>
                <Text style={s.nom}>{nom}</Text>
                <Text style={s.texte}>{obligation.taxe?.libelle ?? t('Obligation fiscale')}</Text>
                <Text style={s.detail}>
                  {t('Échéance :')} {formatDate(obligation.date_echeance, locale)}
                  {contribuable?.contribuable?.reference
                    ? ` · ${t('Référence')} ${contribuable.contribuable.reference}`
                    : ''}
                </Text>
                <Text style={s.detail}>
                  {t('Montant dû :')} {formatArgent(obligation.montant_du)}
                  {' · '}{t('Payé :')} {formatArgent(obligation.montant_paye)}
                  {' · '}{t('Reste :')} {formatArgent(resteAPayer(obligation))}
                </Text>

                <Text style={s.label}>{t('Montant encaissé (Ar)')}</Text>
                <TextInput
                  accessibilityLabel={t('Montant encaissé (Ar)')}
                  editable={disponible > 0 && !enCours}
                  keyboardType="decimal-pad"
                  onChangeText={(value) => setMontants((courants) => ({
                    ...courants,
                    [obligation.id]: value,
                  }))}
                  style={s.input}
                  value={montants[obligation.id] ?? String(disponible)}
                />
                {disponible <= 0 ? (
                  <Text style={s.detail}>{t('Un paiement en attente réserve actuellement le solde.')}</Text>
                ) : (
                  <Text style={s.detail}>{t('Montant disponible :')} {formatArgent(disponible)}</Text>
                )}
                <Pressable
                  accessibilityRole="button"
                  disabled={disponible <= 0 || enCours}
                  onPress={() => void encaisser(obligation)}
                  style={[s.boutonPrincipal, (disponible <= 0 || enCours) && s.desactive]}
                >
                  {enCours
                    ? <ActivityIndicator size="small" color="#FFFFFF" />
                    : <Text style={s.boutonPrincipalTexte}>{t('Encaisser')}</Text>}
                </Pressable>
              </View>
            );
          })
        )}

        {plusObligations && (
          <Pressable
            disabled={chargementPlusObligations}
            onPress={() => void chargerPlusObligations()}
            style={s.boutonSecondaire}
          >
            {chargementPlusObligations
              ? <ActivityIndicator size="small" color="#1D4ED8" />
              : <Text style={s.boutonSecondaireTexte}>{t('Charger plus d’obligations')}</Text>}
          </Pressable>
        )}

        <Text style={s.sectionTitre}>{t('Historique des encaissements')}</Text>
        {chargement ? (
          <ActivityIndicator color="#2563EB" style={s.chargement} />
        ) : paiements.length === 0 ? (
          <View style={s.carte}>
            <Text style={s.texte}>{t('Aucun paiement enregistré.')}</Text>
          </View>
        ) : (
          paiements.map((paiement) => {
            const contribuable = paiement.obligation?.contribuable;
            const nom = [contribuable?.prenom, contribuable?.nom]
              .filter(Boolean)
              .join(' ') || t('Contribuable');
            const peutDeclarerVirement =
              paiement.moyen === 'especes' &&
              paiement.statut === 'pending' &&
              !paiement.virement_effectue_at;

            return (
              <View key={paiement.id} style={s.carte}>
                <Text style={s.nom}>{nom}</Text>
                <Text style={s.texte}>{paiement.obligation?.taxe?.libelle ?? t('Obligation fiscale')}</Text>
                <Text style={s.montant}>{formatArgent(paiement.montant)}</Text>
                <Text style={s.detail}>{statutLisible(paiement)}</Text>
                {!!paiement.virement_deadline_at && (
                  <Text style={s.detail}>
                    {t('Échéance du virement :')} {formatDateHeure(paiement.virement_deadline_at, locale)}
                  </Text>
                )}
                {!!paiement.motif_refus && (
                  <Text style={s.erreur}>{t('Motif :')} {paiement.motif_refus}</Text>
                )}
                {peutDeclarerVirement && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => ouvrirVirement(paiement)}
                    style={s.boutonPrincipal}
                  >
                    <Text style={s.boutonPrincipalTexte}>{t('Déclarer le virement')}</Text>
                  </Pressable>
                )}
              </View>
            );
          })
        )}

        {plusPaiements && (
          <Pressable
            disabled={chargementPlusPaiements}
            onPress={() => void chargerPlusPaiements()}
            style={s.boutonSecondaire}
          >
            {chargementPlusPaiements
              ? <ActivityIndicator size="small" color="#1D4ED8" />
              : <Text style={s.boutonSecondaireTexte}>{t('Charger plus de paiements')}</Text>}
          </Pressable>
        )}
      </ScrollView>

      <Modal
        animationType="slide"
        onRequestClose={fermerVirement}
        transparent
        visible={paiementVirement !== null}
      >
        <View style={s.fondModal}>
          <ScrollView contentContainerStyle={s.modal}>
            <Text style={s.modalTitre}>{t('Déclarer le virement')}</Text>
            {paiementVirement && (
              <>
                <Text style={s.detail}>
                  {[paiementVirement.obligation?.contribuable?.prenom, paiementVirement.obligation?.contribuable?.nom]
                    .filter(Boolean)
                    .join(' ') || t('Contribuable')}
                  {' · '}{t('Encaissement')} {formatArgent(paiementVirement.montant)}
                </Text>
                <Text style={s.detail}>
                  {t('Déclarez le virement avant 20 h. Le montant viré doit être identique au montant encaissé. Échéance :')}
                  {' '}{formatDateHeure(paiementVirement.virement_deadline_at, locale)}
                </Text>

                <Text style={s.label}>{t('Montant du virement (Ar)')}</Text>
                <TextInput
                  accessibilityLabel={t('Montant du virement (Ar)')}
                  keyboardType="decimal-pad"
                  onChangeText={setMontantVirement}
                  style={s.input}
                  value={montantVirement}
                />
                <Text style={s.label}>{t('Référence du virement')}</Text>
                <TextInput
                  accessibilityLabel={t('Référence du virement')}
                  onChangeText={setReferenceVirement}
                  style={s.input}
                  value={referenceVirement}
                />
                <Text style={s.label}>{t('Justificatif du virement')}</Text>
                <Pressable onPress={() => void choisirPreuve()} style={s.boutonSecondaire}>
                  <Text style={s.boutonSecondaireTexte}>
                    {preuveVirement?.name ?? t('Choisir un justificatif PDF ou image')}
                  </Text>
                </Pressable>
              </>
            )}
            {!!erreur && <Text style={s.erreur}>{erreur}</Text>}
            <View style={s.actionsModal}>
              <Pressable
                disabled={envoiVirement}
                onPress={fermerVirement}
                style={s.boutonAnnuler}
              >
                <Text style={s.boutonAnnulerTexte}>{t('Annuler')}</Text>
              </Pressable>
              <Pressable
                disabled={envoiVirement}
                onPress={() => void declarerVirement()}
                style={[s.boutonPrincipal, envoiVirement && s.desactive]}
              >
                {envoiVirement
                  ? <ActivityIndicator size="small" color="#FFFFFF" />
                  : <Text style={s.boutonPrincipalTexte}>{t('Envoyer le virement')}</Text>}
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  page: { flexGrow: 1, padding: 16, paddingBottom: 36, backgroundColor: '#F8FAFC' },
  chargement: { marginVertical: 20 },
  titre: { color: '#0F172A', fontSize: 23, fontWeight: '700' },
  intro: { color: '#64748B', fontSize: 13, lineHeight: 19, marginTop: 6, marginBottom: 12 },
  sectionTitre: { color: '#0F172A', fontSize: 18, fontWeight: '700', marginTop: 14, marginBottom: 8 },
  carte: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, padding: 14, marginBottom: 10, gap: 7 },
  nom: { color: '#0F172A', fontSize: 15, fontWeight: '700' },
  texte: { color: '#334155', fontSize: 13 },
  detail: { color: '#64748B', fontSize: 12, lineHeight: 18 },
  label: { color: '#334155', fontSize: 13, fontWeight: '600', marginTop: 5 },
  input: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 9, backgroundColor: '#FFFFFF', color: '#0F172A', paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  montant: { color: '#1D4ED8', fontSize: 18, fontWeight: '800' },
  boutonPrincipal: { minHeight: 44, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1D4ED8', marginTop: 6 },
  boutonPrincipalTexte: { color: '#FFFFFF', fontSize: 13, fontWeight: '700', textAlign: 'center' },
  boutonSecondaire: { minHeight: 42, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 9, alignItems: 'center', justifyContent: 'center', padding: 10, marginBottom: 10 },
  boutonSecondaireTexte: { color: '#1D4ED8', fontSize: 13, fontWeight: '700', textAlign: 'center' },
  boutonAnnuler: { flex: 1, minHeight: 44, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 9, justifyContent: 'center', alignItems: 'center' },
  boutonAnnulerTexte: { color: '#334155', fontWeight: '700' },
  actionsModal: { flexDirection: 'row', gap: 10, marginTop: 10 },
  desactive: { opacity: 0.55 },
  message: { color: '#166534', backgroundColor: '#DCFCE7', borderRadius: 9, padding: 12, marginBottom: 12, fontSize: 13 },
  erreur: { color: '#991B1B', backgroundColor: '#FEE2E2', borderRadius: 9, padding: 12, marginBottom: 12, fontSize: 13 },
  fondModal: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15, 23, 42, 0.45)' },
  modal: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 20, paddingBottom: 30, gap: 8 },
  modalTitre: { color: '#0F172A', fontSize: 19, fontWeight: '700', textAlign: 'center', marginBottom: 8 },
});
