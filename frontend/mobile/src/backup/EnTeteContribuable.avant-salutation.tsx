import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/auth';
import LogoCollecta from '@/offline/LogoCollecta';

export default function EnTeteContribuable() {
  const insets = useSafeAreaInsets();
  const { agent, logout } = useAuth();

  const deconnecter = () =>
    Alert.alert('Déconnexion', 'Voulez-vous vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Se déconnecter', style: 'destructive', onPress: () => void logout() },
    ]);

  const nom =
    agent?.prenom || agent?.nom
      ? [agent?.prenom, agent?.nom].filter(Boolean).join(' ')
      : 'contribuable';

  return (
    <View style={[s.barre, { paddingTop: insets.top + 8 }]}>
      <View style={s.gauche}>
        <LogoCollecta taille={36} avecNom />
      </View>
      <Pressable onPress={deconnecter} hitSlop={12}>
        <Text style={s.logout}>Déconnexion</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  barre: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  gauche: {
    flex: 1,
    gap: 2,
  },
  hello: {
    color: '#1E3A8A',
    fontSize: 22,
    fontWeight: '700',
    marginTop: 4,
  },
  logout: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
});
