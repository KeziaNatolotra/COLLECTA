import { StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { localeForLanguage, useLanguage } from '@/i18n';

const COULEURS: Record<string, string> = {
  valide: '#1D4ED8',
  annule: '#B98B2E',
  invalide: '#c0392b',
};
const MOYENS: Record<string, string> = {
  mobile_money: 'Mobile Money',
  espece: 'Espèces',
};

function Ligne({ nom, valeur }: { nom: string; valeur?: string | null }) {
  if (!valeur) return null;
  return (
    <View style={s.ligne}>
      <Text style={s.nom}>{nom}</Text>
      <Text style={s.valeur}>{valeur}</Text>
    </View>
  );
}

export default function CarteRecu({ data }: { data: any }) {
  const { t, language } = useLanguage();
  const r = data?.recu;
  return (
    <View style={s.carte}>
      <View style={[s.bandeau, { backgroundColor: COULEURS[data?.verdict] ?? '#c0392b' }]}>
        <Text style={s.verdict}>{t(data?.libelle ?? 'REÇU INVALIDE')}</Text>
      </View>
      {r && (
        <View style={s.corps}>
          <Text style={s.numero}>{r.numero}</Text>
          <Ligne nom={t('Contribuable')} valeur={r.contribuable} />
          <Ligne nom={t('Référence')} valeur={r.reference} />
          <Ligne nom={t('Taxe')} valeur={r.taxe} />
          <Ligne nom={t('Montant')} valeur={Number(r.montant ?? 0).toLocaleString(localeForLanguage(language)) + ' Ar'} />
          <Ligne nom={t('Date et heure')} valeur={r.date_emission ? new Date(r.date_emission).toLocaleString(localeForLanguage(language)) : null} />
          <Ligne nom={t('Moyen de paiement')} valeur={MOYENS[r.moyen] ? t(MOYENS[r.moyen]) : r.moyen} />
          <Ligne nom={t('Transaction')} valeur={r.transaction} />
          <Ligne nom={t('Opérateur')} valeur={r.operateur} />
          <Ligne nom={t('Motif d’annulation')} valeur={r.motif_annulation} />
          <View style={s.qr}>
            <QRCode value={r.numero} size={150} />
          </View>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  carte: { backgroundColor: '#fff', borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: '#BFDBFE' },
  bandeau: { padding: 16, alignItems: 'center' },
  verdict: { color: '#fff', fontSize: 20, fontWeight: '800', letterSpacing: 1 },
  corps: { padding: 16, gap: 8 },
  numero: { fontSize: 18, fontWeight: '800', color: '#1E3A8A', textAlign: 'center', marginBottom: 6 },
  ligne: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  nom: { color: '#64748B' },
  valeur: { fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  qr: { alignItems: 'center', marginTop: 12 },
});
