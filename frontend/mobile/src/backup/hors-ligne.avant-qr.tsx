import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { lireDonneesHorsLigne } from '@/offline/telechargement';
import type { DonneesHorsLigne } from '@/offline/telechargement';

const ar = (n: any) => Number(n ?? 0).toLocaleString('fr-FR') + ' Ar';
const reste = (f: any) =>
  (f?.obligations ?? []).reduce(
    (s: number, o: any) =>
      s + Number(o.reste_a_payer ?? Number(o.montant_du) - Number(o.montant_paye)),
    0
  );

export default function HorsLigneScreen() {
  const [d, setD] = useState<DonneesHorsLigne | null>(null);
  const [pret, setPret] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let actif = true;
      lireDonneesHorsLigne().then((x) => {
        if (actif) {
          setD(x);
          setPret(true);
        }
      });
      return () => {
        actif = false;
      };
    }, [])
  );

  if (!pret) return <View style={s.centre}><Text>Chargement...</Text></View>;
  if (!d) {
    return (
      <View style={s.centre}>
        <Text style={s.titre}>Aucune donnée téléchargée</Text>
        <Text style={s.muet}>Connectez-vous une fois avec du réseau.</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={s.safe}>
      <Stack.Screen options={{ title: 'Données hors ligne' }} />
      <ScrollView contentContainerStyle={s.contenu}>
        <Text style={s.muet}>
          Dernier téléchargement : {new Date(d.synchronise_at).toLocaleString('fr-FR')}
        </Text>

        <Text style={s.section}>Zones d’affectation</Text>
        {d.zones.map((z) => (
          <View key={z.id} style={s.carte}>
            <Text style={s.gras}>{z.nom ?? 'Zone ' + z.id}</Text>
          </View>
        ))}

        <Text style={s.section}>Contribuables attribués ({d.contribuables.length})</Text>
        {d.contribuables.map((c) => (
          <View key={c.code} style={s.carte}>
            <Text style={s.gras}>
              {c.fiche.contribuable.nom} {c.fiche.contribuable.prenom ?? ''}
            </Text>
            <Text>{c.fiche.contribuable.reference} {c.fiche.contribuable.type ?? ''}</Text>
          </View>
        ))}

        <Text style={s.section}>Identifiants et QR Codes</Text>
        {d.contribuables.map((c) => (
          <View key={'qr' + c.code} style={s.carte}>
            <Text style={s.gras}>{c.fiche.contribuable.reference}</Text>
            <Text selectable>{c.code}</Text>
          </View>
        ))}

        <Text style={s.section}>Dernières situations connues</Text>
        {d.contribuables.map((c) => {
          const r = reste(c.fiche);
          return (
            <View key={'sit' + c.code} style={s.carte}>
              <Text style={s.gras}>{c.fiche.contribuable.reference}</Text>
              <Text style={r > 0 ? s.rouge : s.vert}>
                {r > 0 ? 'À PAYER : ' + ar(r) : 'À JOUR'}
              </Text>
            </View>
          );
        })}

        <Text style={s.section}>Paramètres de taxes</Text>
        {d.taxes.map((t: any) => (
          <View key={t.id} style={s.carte}>
            <Text style={s.gras}>{t.libelle}</Text>
            <Text>Montant : {ar(t.montant_fixe)} · {t.periodicite ?? 'périodicité ' + t.periodicite_id}</Text>
            <Text>Délai de paiement : {t.delai_paiement_jours} jour(s)</Text>
            <Text>Pénalité : {t.penalite_type}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  contenu: { padding: 16, gap: 8, maxWidth: 480, width: '100%', alignSelf: 'center' },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  titre: { fontSize: 18, fontWeight: '700' },
  muet: { color: '#64748B' },
  section: { fontSize: 16, fontWeight: '700', color: '#1E3A8A', marginTop: 14 },
  carte: { backgroundColor: '#F1F5F9', borderRadius: 10, padding: 12, gap: 2 },
  gras: { fontWeight: '700' },
  rouge: { color: '#B91C1C', fontWeight: '700' },
  vert: { color: '#1D4ED8', fontWeight: '700' },
});
