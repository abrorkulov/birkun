import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAppFonts } from '@/theme/fonts';
import { C } from '@/theme';
import { queryClient } from '@/lib/queries';
import { useSession } from '@/store/session';
import { Toast } from '@/components/ui';
import { ConfirmSheet } from '@/components/kit';
import { AppFrame } from '@/lib/frame';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Web: <input>/<textarea>/<svg> icons are position:static, so absolutely positioned gradient backgrounds
// (Linear/PaperBg) painted before them would cover the typed text. Lift them into the stacking order.
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const st = document.createElement('style');
  st.textContent = 'input,textarea{position:relative;outline:none} svg{position:relative}';
  document.head.appendChild(st);
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useAppFonts();
  const hydrated = useSession((s) => s.hydrated);
  const ready = (fontsLoaded || !!fontError) && hydrated;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: C.bg }} />;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#050403' }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="light" />
          <AppFrame>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'fade' }} />
            <Toast />
            <ConfirmSheet />
          </AppFrame>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
