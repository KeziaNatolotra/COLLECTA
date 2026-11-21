import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { lireDonneesHorsLigne } from '@/offline/telechargement';
import { localeForLanguage, useLanguage } from '@/i18n';

const RESULTAT: Record<string, string> = {
  conforme: 'Conforme',
  paiement_a_effectuer: 'Paiement à effectuer',
  retard: 'En retard',
  non_identifie: 'Non identifié',
  anomalie: 'Anomalie',
};

function Ligne({ nom, valeur }: { nom: string; valeur: string }) {
  return (
    <View style={s.ligne}>
      <Text style={s.nom}>{nom}</Text>
      <Text style={s.valeur}>{valeur}</Text>
    </View>
  );
}

export default function CarteControle({ controle }: { controle: any }) {
  const { t, language } = useLanguage();
  const [zone, setZone] = useState('');

  useEffect(() => {
    let actif = true;
    lireDonneesHorsLigne().then((d) => {
      const z = (d?.zones ?? []).find((x) => x.id === controle?.zone_id);
      if (actif) setZone(z?.nom ?? '');
    });
    return () => {
      actif = false;
    };
  }, [controle?.zone_id]);

  const c = controle?.contribuable;
  const contribuable =
    c?.raison_sociale || [c?.user?.nom, c?.user?.prenom].filter(Boolean).join(' ') || t('Contribuable');
  const a = controle?.agent;
  const agent =
    [a?.nom ?? a?.user?.nom, a?.prenom ?? a?.user?.prenom].filter(Boolean).join(' ') || t('Agent');
  const zoneAffichee = zone || (controle?.zone_id ? 'Zone ' + controle.zone_id : '-');

  return (
    <View style={s.carte}>
      <View style={s.entete}>
        <Text style={s.titre}>{t('Contrôle')}</Text>
        <View style={s.badge}>
          <Text style={s.badgeTexte}>{t('Synchronisé')}</Text>
        </View>
      </View>
      <Ligne nom={t('Date/heure')} valeur={new Date(controle?.effectue_at).toLocaleString(localeForLanguage(language))} />
      <Ligne nom={t('Contribuable')} valeur={contribuable + (c?.reference ? ' · ' + c.reference : '')} />
      <Ligne nom={t('Agent')} valeur={agent} />
      <Ligne nom={t('Zone')} valeur={zoneAffichee} />
      <Ligne nom={t('Résultat')} valeur={RESULTAT[controle?.resultat] ? t(RESULTAT[controle.resultat]) : String(controle?.resultat ?? '-')} />
      <Ligne nom={t('Observation')} valeur={controle?.observation || '—'} />
    </View>
  );
}

const s = StyleSheet.create({
  carte: { backgroundColor: '#EFF6FF', borderRadius: 10, padding: 12, gap: 4, marginTop: 8 },
  entete: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  titre: { fontWeight: '800', color: '#1E3A8A', fontSize: 15 },
  badge: { backgroundColor: '#DBEAFE', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  badgeTexte: { color: '#1E3A8A', fontSize: 12, fontWeight: '600' },
  ligne: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  nom: { color: '#64748B' },
  valeur: { color: '#0F172A', fontWeight: '600', flexShrink: 1, textAlign: 'right' },
});
