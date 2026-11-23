import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useEffect } from 'react';
import { useColorScheme, View } from 'react-native';

import { AuthProvider, useAuth } from '@/auth';
import { CourantProvider } from '@/courant';
import { LanguageProvider, useLanguage } from '@/i18n';
import { synchroniserOperations, surveillerConnexion } from '@/offline/sync';
import TelechargementAuto from '@/offline/TelechargementAuto';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import NotificationBell from '@/components/NotificationBell';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <LanguageProvider>
        <AuthProvider>
          <CourantProvider>
            <RootNavigator />
          </CourantProvider>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

function RootNavigator() {
  const { t } = useLanguage();
  const { agent, permissions, loading } = useAuth();

  useEffect(() => {
    if (loading || !agent) return;

    void synchroniserOperations();
    return surveillerConnexion();
  }, [agent?.id, loading]);

  return (
    <View style={{ flex: 1, marginTop: 70 }}>
      <TelechargementAuto />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="contribuable" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="fiche" options={{ title: t('Situation du contribuable') }} />
      </Stack>
      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          top: 8,
          right: 12,
          zIndex: 100,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
        }}
      >
        {agent && permissions.includes('notifications.view') && (
          <NotificationBell key={agent.id} />
        )}
        <LanguageSwitcher />
      </View>
    </View>
  );
}
