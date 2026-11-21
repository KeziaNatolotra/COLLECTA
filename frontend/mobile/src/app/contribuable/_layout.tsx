import { Redirect, Tabs, useSegments } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import {
  House,
  ClipboardList,
  CreditCard,
  UserRound,
  FileText,
  QrCode,
} from 'lucide-react-native';
import { useAuth } from '@/auth';
import { useLanguage } from '@/i18n';
import EnTeteContribuable from '@/offline/EnTeteContribuable';

export default function ContribuableLayout() {
  const { t } = useLanguage();
  const { agent, permissions, loading } = useAuth();
  const segments = useSegments();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!agent) return <Redirect href="/login" />;
  if (agent.role !== 'contribuables') return <Redirect href="/" />;

  const currentScreen = segments[segments.length - 1];
  if (
    (currentScreen === 'obligations' && !permissions.includes('obligations.view')) ||
    (currentScreen === 'exonerations' && !permissions.includes('exonerations.view'))
    ) {
    return <Redirect href="/contribuable" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#2563EB',
        tabBarLabelStyle: { fontSize: 10 },
      }}
    >
      <Tabs.Screen
        name="notifications"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="index"
        options={{
          title: t('Accueil'),
          headerShown: true,
          header: () => <EnTeteContribuable />,
          tabBarIcon: ({ color, size }) => <House color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="obligations"
        options={{
          title: t('Obligations'),
          href: permissions.includes('obligations.view') ? undefined : null,
          tabBarIcon: ({ color, size }) => <ClipboardList color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="paiements"
        options={{
          title: t('Paiements'),
          tabBarIcon: ({ color, size }) => <CreditCard color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="exonerations"
        options={{
          title: t('Exonérations'),
          href: permissions.includes('exonerations.view') ? undefined : null,
          tabBarIcon: ({ color, size }) => <FileText color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="qr"
        options={{
          title: t('Ma carte QR'),
          tabBarIcon: ({ color, size }) => <QrCode color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profil"
        options={{
          title: t('Mon profil'),
          tabBarIcon: ({ color, size }) => <UserRound color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
