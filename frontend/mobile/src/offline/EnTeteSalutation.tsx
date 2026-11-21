import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/auth';
import LogoCollecta from '@/offline/LogoCollecta';
import { useLanguage } from '@/i18n';

export default function EnTeteSalutation({
  barre = false,
  afficherSalutation = true,
}: {
  barre?: boolean;
  afficherSalutation?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const { agent, logout } = useAuth();
  const { t } = useLanguage();
  const nom = agent ? (agent.prenom ?? agent.nom) : '';

  const deconnecter = () =>
    Alert.alert(t('Déconnexion'), t('Voulez-vous vraiment vous déconnecter ?'), [
      { text: t('Annuler'), style: 'cancel' },
      { text: t('Se déconnecter'), style: 'destructive', onPress: () => void logout() },
    ]);

  return (
    <View style={[s.ligne, barre && s.barre, barre && { paddingTop: insets.top + 8 }]}>
      <View>
        <LogoCollecta avecNom />
        {afficherSalutation && (
          <Text style={s.bonjour}> {nom}</Text>
        )}
      </View>
      <Pressable style={s.bouton} onPress={deconnecter}>
        <Text style={s.texte}>{t('Déconnexion')}</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  ligne: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', backgroundColor: '#F0F0F0' },
  barre: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: '#F0F0F0',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  bonjour: { color: '#1E3A8A', fontSize: 22, fontWeight: '800', marginTop: 4 },
  bouton: { backgroundColor: '#E2E8F0', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  texte: { color: '#475569', fontWeight: '600', fontSize: 13 },
});
