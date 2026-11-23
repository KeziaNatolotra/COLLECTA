import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { AlertCircle, WifiOff } from 'lucide-react-native';
import { ActivityIndicator, DeviceEventEmitter, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api } from '@/api';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

import { useRouter } from 'expo-router';
import { Pressable } from 'react-native';

import { sauvegarderFiche, lireFiche } from '@/offline/fiches';
import { useCourant } from '@/courant';
import { localeForLanguage, useLanguage } from '@/i18n';

interface Obligation {
  id?: number;
  periode_debut?: string | null;
  periode_fin?: string | null;
  date_echeance?: string | null;
  montant_du: string;
  montant_paye: string;
  montant_exonere?: string;
  reste_a_payer?: string;
  statut: string;
  libelle?: string | null;
  taxe?: { libelle: string | null } | null;
}

interface Situation {
  valide: boolean;
  message?: string;
  contribuable: {
    id?: number;
    nom: string;
    prenom: string | null;
    reference: string;
    activite?: string | null;
    raison_sociale?: string | null;
    type?: string | null;
    zone?: string | null;
    fokontany?: string | null;
    marche?: string | null;
    emplacement?: string | null;
  };
  taxes?: Obligation[];
  obligations?: Obligation[];
}

const STATUT_OBLIGATION: Record<string, string> = {
  a_payer: 'À payer',
  partiellement_payee: 'Partiellement payé',
  payee: 'Payé',
  exonere: 'Exonéré',
  annule: 'Annulé',
  en_retard: 'En retard',
};

const VERT = '#2563EB';
const JAUNE = '#B98B2E';
const ROUGE = '#c0392b';
const GRIS = '#7A7264';

const formatAr = (n: number, locale: string) => `${n.toLocaleString(locale)} Ar`;
const formatJour = (s: string | null | undefined, locale: string) => {
  if (!s) return '—';
  const date = new Date(s);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString(locale);
};

const reste = (o: Obligation) =>
  Math.max(
    0,
    Number(o.reste_a_payer ?? (
      Number(o.montant_du) - Number(o.montant_paye) - Number(o.montant_exonere ?? 0)
    )),
  );

const enRetard = (o: Obligation) => {
  if (!o.date_echeance) return false;
  const echeance = new Date(o.date_echeance);

  return (
    !Number.isNaN(echeance.getTime()) &&
    (o.statut === 'a_payer' || o.statut === 'partiellement_payee') &&
    echeance < new Date(new Date().toDateString())
  );
};

const couleurObligation = (o: Obligation) => {
  if (enRetard(o)) return ROUGE;
  if (o.statut === 'payee') return VERT;
  if (o.statut === 'a_payer' || o.statut === 'partiellement_payee') return JAUNE;
  return GRIS;
};

function Badge({ texte, couleur }: { texte: string; couleur: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: couleur }]}>
      <Text style={styles.badgeText}>{texte}</Text>
    </View>
  );
}

export default function FicheScreen() {
  const router = useRouter();
  const { t, language } = useLanguage();
  const locale = localeForLanguage(language);
  const ar = (n: number) => formatAr(n, locale);
  const jour = (s: string | null | undefined) => formatJour(s, locale);
  const { setCode } = useCourant();
  const { code } = useLocalSearchParams<{ code: string }>();
  const [horsLigne, setHorsLigne] = useState(false);
  const [data, setData] = useState<Situation | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [recharge, setRecharge] = useState(0);

  useEffect(() => {
    const s = DeviceEventEmitter.addListener('COLLECTA:synchronise', () =>
      setRecharge((n) => n + 1)
    );
    return () => s.remove();
  }, []);

  useEffect(() => {
    let actif = true;

    async function chargerFiche() {
      setData(null);
      setError('');
      setHorsLigne(false);
      setLoading(true);

      const codeQR = Array.isArray(code) ? code[0] : code;

      if (!codeQR) {
        setError(t('Aucun QR Code fourni.'));
        setLoading(false);
        return;
      }

      // 1. Essai en ligne
      try {
        console.log('[QR] Code reçu :', codeQR);
        console.log('[QR] Appel du serveur Laravel...');

        const fiche = await api<Situation>(
          `/api/qr-codes-verifier/${encodeURIComponent(codeQR)}`
        );

        if (!actif) return;

        console.log('[QR] Réponse reçue, valide =', fiche.valide);

        if (!fiche.valide) {
          setError(t(fiche.message || 'Ce QR code est invalide ou inactif.'));
          return;
        }

        setData(fiche);
        setHorsLigne(false); // forcé en ligne
        try {
          await sauvegarderFiche(codeQR, fiche);
          console.log('[QR] Fiche sauvegardée en local');
        } catch (e) {
          console.warn('[QR] Cache local indisponible :', e);
        }
        return;
      } catch (e: any) {
        if (!actif) return;

        const status = typeof e?.status === 'number' ? e.status : 0;

        if (status >= 400 && status < 500) {
          console.info(
            '[QR] Vérification refusée ou QR inaccessible. status =',
            status,
            'message =',
            e?.message
          );

          if (status === 401 || status === 403) {
            setError(
              t('Session expirée ou accès refusé. Déconnectez-vous puis reconnectez-vous.')
            );
          } else if (status === 404) {
            setError(t("QR code introuvable ou inaccessible pour les zones attribuées à cet agent."));
          } else {
            setError(
              t(e?.message || 'Impossible de vérifier ce QR code.')
            );
          }
          return;
        }

        console.warn(
          '[QR] Échec serveur → tentative locale. status =',
          status,
          'message =',
          e?.message
        );

        // 2. Fallback hors ligne
        try {
          const locale = await lireFiche<Situation>(codeQR);
          if (!actif) return;

          if (locale?.valide) {
            setData(locale);
            setHorsLigne(true);
            console.log('[QR] Fiche chargée depuis le cache local');
            return;
          }
        } catch (localErr) {
          console.warn('[QR] Lecture locale échouée :', localErr);
        }

        // 3. Aucune donnée disponible
        if (status === 0) {
          setError(
            t('Impossible de joindre Laravel. Vérifiez le Wi-Fi et l’adresse API.')
          );
        } else {
          setError(
            t(e?.message ||
            'Impossible de charger la fiche (aucune donnée locale disponible).')
          );
        }
      } finally {
        if (actif) setLoading(false);
      }
    }

    chargerFiche();

    return () => {
      actif = false;
    };
  }, [code, recharge, t]);

  if (error) {
    return (
      <ThemedView style={styles.center}>
        <View style={styles.messageRow}>
          <AlertCircle size={20} color={ROUGE} />
          <Text style={styles.invalid}>{error}</Text>
        </View>
      </ThemedView>
    );
  }

  if (!data && loading) {
    return (
      <ThemedView style={styles.center}>
        <ActivityIndicator />
        <Text>{t('Chargement de la fiche...')}</Text>
      </ThemedView>
    );
  }

  if (!data) {
    return (
      <ThemedView style={styles.center}>
        <Text style={styles.invalid}>
          {t("Aucune fiche n'a pu être chargée.")} {error || t("Vérifiez la connexion et la session de l'agent.")}
        </Text>
      </ThemedView>
    );
  }

  if (!data.valide) {
    return (
      <ThemedView style={styles.center}>
        <View style={styles.messageRow}>
          <AlertCircle size={20} color={ROUGE} />
          <Text style={styles.invalid}>{t(data.message ?? 'QR Code invalide.')}</Text>
        </View>
      </ThemedView>
    );
  }

  const obligations = Array.isArray(data.taxes)
    ? data.taxes
    : Array.isArray(data.obligations)
      ? data.obligations
      : [];
  const aPayer = obligations
    .filter((o) =>
      ['a_payer', 'partiellement_payee', 'en_retard'].includes(o.statut)
    )
    .reduce((somme, o) => somme + Math.max(0, reste(o)), 0);

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {horsLigne && (
          <View style={styles.offlineBanner}>
            <WifiOff size={18} color="#92400E" />
            <Text style={styles.offlineText}>
              {t('Mode hors ligne')}
            </Text>
          </View>
        )}
        <ThemedText type="subtitle">
          {data.contribuable.raison_sociale ||
            [data.contribuable.nom, data.contribuable.prenom].filter(Boolean).join(' ')}
        </ThemedText>
        <ThemedText type="small">
          {data.contribuable.reference} · {data.contribuable.activite ?? data.contribuable.type ?? '-'}
        </ThemedText>

        {(data.contribuable.zone ||
          data.contribuable.fokontany ||
          data.contribuable.marche ||
          data.contribuable.emplacement) && (
          <View style={styles.locationCard}>
            <Text style={styles.locationTitle}>{t('Localisation')}</Text>
            {data.contribuable.zone && (
              <Text style={styles.locationText}>
                {t('Zone')} : {data.contribuable.zone}
              </Text>
            )}
            {data.contribuable.fokontany && (
              <Text style={styles.locationText}>
                {t('Fokontany')} : {data.contribuable.fokontany}
              </Text>
            )}
            {data.contribuable.marche && (
              <Text style={styles.locationText}>
                {t('Marché')} : {data.contribuable.marche}
              </Text>
            )}
            {data.contribuable.emplacement && (
              <Text style={styles.locationText}>
                {t('Emplacement')} : {data.contribuable.emplacement}
              </Text>
            )}
          </View>
        )}

        {aPayer > 0 && (
          <Pressable
            style={[styles.summary, { backgroundColor: JAUNE }]}
            onPress={() => {
              const codeQR = Array.isArray(code) ? code[0] : code;
              if (!codeQR) return;
              setCode(codeQR);
              router.push({
                pathname: '/(tabs)/paiement',
                params: { code: codeQR },
              });
            }}
          >
            <Text style={styles.summaryText}>
              {t('À PAYER')} : {ar(aPayer)}
            </Text>
          </Pressable>
        )}

        {data.contribuable.id != null && (
          <Pressable
            style={styles.controlButton}
            onPress={() =>
              router.push({
                pathname: '/(tabs)/controles',
                params: {
                  contribuableId: String(data.contribuable.id),
                  code: Array.isArray(code) ? code[0] : code,
                  nom: data.contribuable.nom,
                  reference: data.contribuable.reference,
                },
              })
            }
          >
            <Text style={styles.controlButtonText}>{t('Enregistrer un contrôle')}</Text>
          </Pressable>
        )}

        <ThemedText type="default" style={styles.sectionTitle}>
          {t('Obligations')}
        </ThemedText>
        {obligations.length === 0 ? (
          <Text style={styles.empty}>{t('Aucune obligation')}</Text>
        ) : (
          obligations.map((o, index) => (
            <View key={o.id ?? `${o.libelle ?? 'taxe'}-${index}`} style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.cardTitle}>{o.taxe?.libelle ?? o.libelle ?? t('Taxe')}</Text>
                <Badge
                  texte={t(enRetard(o) ? 'En retard' : STATUT_OBLIGATION[o.statut] ?? o.statut)}
                  couleur={couleurObligation(o)}
                />
              </View>
              <Text style={styles.cardSub}>
                {t('Échéance')} {jour(o.date_echeance)}
              </Text>
              <Text style={styles.cardAmount}>
                {t('Du')} {ar(Number(o.montant_du))} · {t('Payé')} {ar(Number(o.montant_paye))} · {t('Reste')} {ar(reste(o))}
              </Text>
            </View>
          ))
        )}

      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  invalid: { color: ROUGE, fontSize: 16, textAlign: 'center', flex: 1 },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  offlineBanner: {
    backgroundColor: '#FEF3C7',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  offlineText: { color: '#92400E', flex: 1, textAlign: 'center' },
  locationCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
    marginBottom: 8,
    gap: 4,
  },
  locationTitle: { fontWeight: '700', marginBottom: 2 },
  locationText: { color: GRIS, fontSize: 13 },
  summary: {
    marginTop: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  summaryText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  controlButton: {
    backgroundColor: '#1e293b',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 20,
  },
  controlButtonText: { color: '#fff', fontWeight: '600' },
  sectionTitle: { marginTop: 8, marginBottom: 8 },
  empty: { color: GRIS, marginBottom: 12 },
  card: {
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontWeight: '600', flex: 1, marginRight: 8 },
  cardSub: { color: GRIS, marginTop: 4, fontSize: 13 },
  cardAmount: { marginTop: 6, fontWeight: '500' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '600' },
});
