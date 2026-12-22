import { useEffect } from 'react';
import { Redirect, router, Stack, usePathname } from 'expo-router';
import { useMe } from '@/lib/queries';
import { useReminders } from '@/lib/remind';
import { START_TABS, useSession } from '@/store/session';
import { P } from '@/theme/v3';

/** Everything inside (app) requires a signed-in user. */
export default function AppLayout() {
  const token = useSession((s) => s.token);
  const me = useMe();
  const path = usePathname();
  useReminders();
  // Left the anketa half way (closed the app): finish it before entering the club.
  const unfinished = !!token && me.data?.onboarded === false && START_TABS.some((x) => path === `/${x}`);
  useEffect(() => { if (unfinished) router.replace('/form'); }, [unfinished]);
  if (!token) return <Redirect href="/reg" />;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: P.bone }, animation: 'slide_from_right' }}>
      <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
      {/* the disc flies over from the tapped card (disc/Flight.tsx), so the page itself only fades in */}
      <Stack.Screen name="exp/[id]" options={{ animation: 'fade' }} />
      <Stack.Screen name="job/[id]" options={{ animation: 'fade' }} />
      <Stack.Screen name="filters" options={{ presentation: 'transparentModal', animation: 'slide_from_bottom' }} />
    </Stack>
  );
}
