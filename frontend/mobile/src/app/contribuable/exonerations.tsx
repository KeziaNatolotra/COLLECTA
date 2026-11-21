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
import { useAuth } from '@/auth';
import { formatDateOnly } from '@/date';
import { localeForLanguage, useLanguage } from '@/i18n';

type Obligation = {
  id: number;
  montant_du?: number | string;
  montant_paye?: number | string;
  reste_a_payer?: number | string;
  statut?: string;
  taxe?: { libelle?: string };
  date_echeance?: string;
};

type Exoneration = {
  id: number;
  montant_exonere?: number | string;
  motif?: string;
  statut?: string;
  date_demande?: string;
  date_inscription_comptable?: string | null;
  obligation?: { taxe?: { libelle?: string } };
};

type Ecriture = {
  id: number;
  montant?: number | string;
  date_ecriture?: string;
  obligation?: { taxe?: { libelle?: string } };
};

type Reponse = {
  exonerations?: Exoneration[];
  ecritures_comptables?: Ecriture[];
  obligations_ouvertes?: Obligation[];
};

const formatArgent = (n: number, locale: string) => `${Math.round(n).toLocaleString(locale)} Ar`;

const STATUT: Record<string, string> = {
  en_attente: 'En attente',
  approuvee: 'Approuvée',
  rejetee: 'Refusée',
  inscrite: 'Inscrite',
};

export default function ExonerationsScreen() {
  const { permissions } = useAuth();
  const { t, language } = useLanguage();
  const argent = (value: number) => formatArgent(value, localeForLanguage(language));
  const peutDemander = permissions.includes('exonerations.request');
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(false);
  const [erreur, setErreur] = useState('');
  const [exonerations, setExonerations] = useState<Exoneration[]>([]);
  const [ecritures, setEcritures] = useState<Ecriture[]>([]);
  const [ouvertes, setOuvertes] = useState<Obligation[]>([]);

  const [obligationId, setObligationId] = useState<number | null>(null);
  const [motif, setMotif] = useState('');
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefresh(true);
    else setLoading(true);
    setErreur('');
    try {
      const data = await api<Reponse>('/api/exonerations');
      setExonerations(Array.isArray(data.exonerations) ? data.exonerations : []);
      setEcritures(Array.isArray(data.ecritures_comptables) ? data.ecritures_comptables : []);
      setOuvertes(Array.isArray(data.obligations_ouvertes) ? data.obligations_ouvertes : []);
    } catch (e: any) {
      setErreur(t(e?.message ?? 'Impossible de charger les exonérations.'));
    } finally {
      setLoading(false);
      setRefresh(false);
    }
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      void charger();
    }, [charger])
  );

  const envoyer = async () => {
    if (!obligationId) {
      Alert.alert(t('Obligation'), t('Sélectionnez une obligation.'));
      return;
    }
    if (motif.trim().length < 10) {
      Alert.alert(t('Motif'), t('Le motif doit contenir au moins 10 caractères.'));
      return;
    }

    setEnvoi(true);
    try {
      await api('/api/exonerations', {
        method: 'POST',
        body: {
          obligation_id: obligationId,
          motif: motif.trim(),
        },
      });
      Alert.alert(t('Demande envoyée'), t('Votre demande d’exonération a été transmise.'));
      setObligationId(null);
      setMotif('');
      await charger(true);
    } catch (e: any) {
      Alert.alert(t('Erreur'), t(e?.message ?? 'Envoi impossible.'));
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
      contentContainerStyle={s.page}
      refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => charger(true)} />}
    >
      <Text style={s.titre}>{t('Demandes d’exonération')}</Text>
      <Text style={s.info}>
        {t('Toute exonération doit être motivée, approuvée par le responsable communal et inscrite par le responsable financier avant le recalcul du solde.')}
      </Text>

      {!!erreur && (
        <View style={s.erreur}>
          <Text style={s.erreurTexte}>{erreur}</Text>
        </View>
      )}

      {peutDemander && (
        <>
          <Text style={s.section}>{t('Soumettre une demande')}</Text>

          <Text style={s.label}>{t('Obligation concernée')}</Text>
          {ouvertes.length === 0 ? (
            <Text style={s.vide}>{t('Aucune obligation ouverte ne permet de demander une exonération.')}</Text>
          ) : (
            ouvertes.map((o) => {
              const actif = obligationId === o.id;
              return (
                <Pressable
                  key={o.id}
                  style={[s.carte, actif && s.carteActive]}
                  onPress={() => setObligationId(o.id)}
                >
                  <Text style={s.carteTitre}>{o.taxe?.libelle ?? `Obligation #${o.id}`}</Text>
                  <Text style={s.carteDetail}>
                    {t('Reste')} : {argent(Number(o.reste_a_payer ?? 0))}
                    {o.date_echeance ? ` · ${t('Échéance')} ${formatDateOnly(o.date_echeance)}` : ''}
                  </Text>
                </Pressable>
              );
            })
          )}

          <Text style={s.label}>{t('Motif clair et justificatif')}</Text>
          <TextInput
            style={[s.input, s.textarea]}
            multiline
            maxLength={3000}
            value={motif}
            onChangeText={setMotif}
            placeholder={t('Expliquez la raison valable justifiant l’exonération demandée.')}
            textAlignVertical="top"
          />

          <Pressable
            style={[s.bouton, envoi && s.boutonOff]}
            onPress={envoyer}
            disabled={envoi || !ouvertes.length}
          >
            {envoi ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={s.boutonTexte}>{t('Envoyer la demande')}</Text>
            )}
          </Pressable>
        </>
      )}

      <Text style={s.section}>{t('Mes demandes d’exonération')}</Text>
      {exonerations.length === 0 ? (
        <Text style={s.vide}>{t('Aucune demande d’exonération.')}</Text>
      ) : (
        exonerations.map((e) => (
          <View key={e.id} style={s.carte}>
            <Text style={s.carteTitre}>{e.obligation?.taxe?.libelle ?? `Demande #${e.id}`}</Text>
            <Text style={s.carteDetail}>
              {t(STATUT[e.statut ?? ''] ?? e.statut ?? '')} · {argent(Number(e.montant_exonere ?? 0))}
              {e.date_demande ? ` · ${formatDateOnly(e.date_demande)}` : ''}
            </Text>
            <Text style={s.carteDetail}>
              {t('Inscription comptable')} · {t(e.date_inscription_comptable ? 'Inscrite' : 'En attente')}
            </Text>
            {!!e.motif && <Text style={s.motif}>{e.motif}</Text>}
          </View>
        ))
      )}

      <Text style={s.section}>{t('Livre de comptes — exonérations inscrites')}</Text>
      {ecritures.length === 0 ? (
        <Text style={s.vide}>{t('Aucune écriture d’exonération inscrite.')}</Text>
      ) : (
        ecritures.map((ec) => (
          <View key={ec.id} style={s.carte}>
            <Text style={s.carteTitre}>{ec.obligation?.taxe?.libelle ?? `Écriture #${ec.id}`}</Text>
            <Text style={s.carteDetail}>
              {argent(Number(ec.montant ?? 0))}
              {ec.date_ecriture ? ` · ${formatDateOnly(ec.date_ecriture)}` : ''}
            </Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  page: { padding: 16, gap: 10, paddingBottom: 40 },
  titre: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  info: {
    backgroundColor: '#EFF6FF',
    color: '#1E3A8A',
    padding: 12,
    borderRadius: 10,
    overflow: 'hidden',
    lineHeight: 20,
  },
  section: { marginTop: 16, fontSize: 17, fontWeight: '700', color: '#1E293B' },
  label: { fontWeight: '600', color: '#334155', marginTop: 6 },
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
  textarea: { minHeight: 100 },
  carte: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 4,
  },
  carteActive: { borderColor: '#1D4ED8', backgroundColor: '#EFF6FF' },
  carteTitre: { fontWeight: '700', color: '#0F172A' },
  carteDetail: { color: '#64748B', fontSize: 13 },
  motif: { color: '#475569', fontSize: 13, marginTop: 4 },
  vide: { color: '#94A3B8', fontStyle: 'italic' },
  bouton: {
    backgroundColor: '#1D4ED8',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  boutonOff: { opacity: 0.6 },
  boutonTexte: { color: '#fff', fontWeight: '700', fontSize: 16 },
  erreur: {
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 8,
  },
  erreurTexte: { color: '#B91C1C' },
});
