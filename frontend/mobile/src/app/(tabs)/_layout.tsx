import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import {
  House,
  ScanLine,
  ClipboardList,
  CreditCard,
  RefreshCw,
} from 'lucide-react-native';

import { useAuth } from '@/auth';
import { useLanguage } from '@/i18n';

export default function TabsLayout() {
  const { t } = useLanguage();
  const { agent, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!agent) return <Redirect href="/login" />;
  if (agent.role === 'contribuables') return <Redirect href={"/contribuable" as any} />;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#2563EB',
        tabBarLabelStyle: { fontSize: 10 },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: t('Accueil'),
          headerShown: false,
          tabBarIcon: ({ color, size }) => <House color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="scan"
        options={{
          title: t('Scanner'),
          headerTitle: t('Scanner un contribuable'),
          tabBarIcon: ({ color, size }) => <ScanLine color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="controles"
        options={{
          title: t('Contrôles'),
          tabBarIcon: ({ color, size }) => <ClipboardList color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="paiement"
        options={{
          title: t('Paiement'),
          tabBarIcon: ({ color, size }) => <CreditCard color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="sync"
        options={{
          title: t('Synchronisation'),
          tabBarIcon: ({ color, size }) => <RefreshCw color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
