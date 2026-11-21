import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/auth';
import LogoCollecta from '@/offline/LogoCollecta';

export default function EnTeteContribuable() {
  const insets = useSafeAreaInsets();
  const { logout } = useAuth();

  const deconnecter = () =>
    Alert.alert('Déconnexion', 'Voulez-vous vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Se déconnecter', style: 'destructive', onPress: () => void logout() },
    ]);

  return (
    <View style={[s.barre, { paddingTop: insets.top + 8 }]}>
      <LogoCollecta taille={36} avecNom />
      <Pressable style={s.bouton} onPress={deconnecter}>
        <Text style={s.texte}>Déconnexion</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  barre: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  bouton: { backgroundColor: '#E2E8F0', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  texte: { color: '#475569', fontWeight: '600', fontSize: 13 },
});
