import { Redirect, Stack } from 'expo-router';
import { useSession } from '@/store/session';
import { C } from '@/theme';

/** Everything inside (app) requires a signed-in user. */
export default function AppLayout() {
  const token = useSession((s) => s.token);
  if (!token) return <Redirect href="/reg" />;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_right' }}>
      <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
      <Stack.Screen name="filters" options={{ presentation: 'transparentModal', animation: 'slide_from_bottom' }} />
    </Stack>
  );
}
