import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ReducedMotionConfig, ReduceMotion } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAppFonts } from '@/theme/fonts';
import { queryClient } from '@/lib/queries';
import { usePrefs, useSession } from '@/store/session';
import { ConfirmSheet, Toast } from '@/components/v3/overlays';
import { FlightLayer } from '@/components/v3/disc/Flight';
import { AppFrame } from '@/lib/frame';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Web: <input>/<textarea>/<svg> icons are position:static, so absolutely positioned gradient backgrounds
// painted before them would cover the typed text. Lift them into the stacking order.
// Scroll bars are hidden as on a phone: on a desktop they take 15px that the layout does not know about.
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const st = document.createElement('style');
  st.textContent = 'input,textarea{position:relative;outline:none} svg{position:relative} *{scrollbar-width:none} *::-webkit-scrollbar{display:none}';
  document.head.appendChild(st);
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useAppFonts();
  const session = useSession((s) => s.hydrated);
  const prefs = usePrefs((s) => s.hydrated); // the first screen depends on the chosen language
  const calm = usePrefs((s) => s.calm);
  const ready = (fontsLoaded || !!fontError) && session && prefs;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: '#F7F2EA' }} />;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#F7F2EA' }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="dark" />
          <ReducedMotionConfig mode={calm ? ReduceMotion.Always : ReduceMotion.System} />
          <AppFrame>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F7F2EA' }, animation: calm ? 'none' : 'fade' }} />
            <FlightLayer />
            <Toast />
            <ConfirmSheet />
          </AppFrame>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
