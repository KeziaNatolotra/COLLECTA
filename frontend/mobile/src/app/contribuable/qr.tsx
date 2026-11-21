import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { api } from '@/api';
import { useAuth } from '@/auth';
import { localeForLanguage, useLanguage } from '@/i18n';

type QrItem = {
  id: number;
  code: string;
  is_active?: boolean;
  genere_at?: string;
};

type ContribuableDossier = {
  id: number;
  nom: string;
  prenom?: string | null;
  contribuable?: {
    id: number;
    reference?: string | null;
    raison_sociale?: string | null;
    contribuable_type?: { nom: string } | null;
  } | null;
};

export default function CarteQrScreen() {
  const { agent } = useAuth();
  const { t, language } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(false);
  const [erreur, setErreur] = useState('');
  const [qr, setQr] = useState<QrItem | null>(null);
  const [dossier, setDossier] = useState<ContribuableDossier | null>(null);

  const charger = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefresh(true);
    else setLoading(true);
    setErreur('');
    try {
      if (!agent?.id) {
        setQr(null);
        setDossier(null);
        return;
      }

      const resultat = await api<{ contribuable: ContribuableDossier }>(
        `/api/contribuables/${agent.id}`
      );
      const contribuable = resultat.contribuable;
      setDossier(contribuable);

      const profileId = contribuable.contribuable?.id;
      if (!profileId) {
        setQr(null);
        return;
      }

      const liste = await api<QrItem[]>(
        `/api/qr-codes?contribuable_id=${encodeURIComponent(String(profileId))}`
      );
      const items = Array.isArray(liste) ? liste : [];
      const actif = items.find((q) => q.is_active) ?? null;
      setQr(actif);
    } catch (e: any) {
      setErreur(t(e?.message ?? 'Impossible de charger votre QR code.'));
    } finally {
      setLoading(false);
      setRefresh(false);
    }
  }, [agent, t]);

  useFocusEffect(
    useCallback(() => {
      void charger();
    }, [charger])
  );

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
      <Text style={s.titre}>{t('Ma carte QR')}</Text>
      <Text style={s.sous}>
        {t('Présentez ce code à l’agent collecteur pour le contrôle ou le paiement.')}
      </Text>

      {!!erreur && (
        <View style={s.erreur}>
          <Text style={s.erreurTexte}>{erreur}</Text>
        </View>
      )}

      {!qr ? (
        <View style={s.carte}>
          <Text style={s.vide}>
            {t('Aucun QR code actif. Contactez le responsable de la commune pour en générer un.')}
          </Text>
        </View>
      ) : (
        <View style={s.carte}>
          <Text style={s.nom}>
            {dossier?.contribuable?.raison_sociale ??
              [dossier?.prenom, dossier?.nom].filter(Boolean).join(' ')}
          </Text>
          {!!dossier?.contribuable?.contribuable_type?.nom && (
            <Text style={s.meta}>{dossier.contribuable.contribuable_type.nom}</Text>
          )}
          <View style={s.qrBox}>
            <QRCode value={qr.code} size={200} />
          </View>
          {!!dossier?.contribuable?.reference && (
            <Text style={s.code}>{dossier.contribuable.reference}</Text>
          )}
          {!!qr.genere_at && (
            <Text style={s.meta}>
              {t('Généré le')} {new Date(qr.genere_at).toLocaleDateString(localeForLanguage(language))}
            </Text>
          )}
          <Text style={[s.badge, qr.is_active ? s.badgeOk : s.badgeOff]}>
            {t(qr.is_active ? 'Actif' : 'Inactif')}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  page: { padding: 16, gap: 12, paddingBottom: 40 },
  titre: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  sous: { color: '#64748B', lineHeight: 20 },
  carte: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    gap: 10,
  },
  nom: { fontSize: 18, fontWeight: '700', color: '#1E3A8A' },
  qrBox: { padding: 16, backgroundColor: '#fff', borderRadius: 12 },
  code: { fontWeight: '700', color: '#0F172A', letterSpacing: 1 },
  meta: { color: '#94A3B8', fontSize: 13 },
  badge: {
    marginTop: 4,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
  },
  badgeOk: { backgroundColor: '#15803D' },
  badgeOff: { backgroundColor: '#B91C1C' },
  vide: { color: '#64748B', textAlign: 'center', lineHeight: 20 },
  erreur: { backgroundColor: '#FEF2F2', padding: 12, borderRadius: 8 },
  erreurTexte: { color: '#B91C1C' },
});
