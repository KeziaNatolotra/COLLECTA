import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';
import { useEffect } from 'react';

import { AuthProvider } from '@/auth';
import { CourantProvider } from '@/courant';
import { synchroniserOperations, surveillerConnexion } from '@/offline/sync';
import TelechargementAuto from '@/offline/TelechargementAuto';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    void synchroniserOperations();
    const arreter = surveillerConnexion();
    return arreter;
  }, []);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <CourantProvider>
          <TelechargementAuto />
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="login" options={{ headerShown: false }} />
            <Stack.Screen name="fiche" options={{ title: 'Situation du contribuable' }} />
          </Stack>
        </CourantProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
