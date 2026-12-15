import { Pressable, Text, View } from 'react-native';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { useLetters, useMe, unopened } from '@/lib/queries';

const TABS = [
  { name: 'home', icon: 'door-open', label: 'Bugun' },
  { name: 'catalog', icon: 'layout-grid', label: 'Katalog' },
  { name: 'mail', icon: 'mail', label: 'Xatlar' },
  { name: 'ticket', icon: 'ticket', label: 'Chipta' },
  { name: 'profile', icon: 'user', label: 'Profil' },
] as const;

/** Tab bar from the design: #0c0a09, amber hairline on top, red dot badges. */
function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const ins = useSafeAreaInsets();
  const t = useT();
  const { data: letters } = useLetters();
  const { data: me } = useMe();
  const badge: Record<string, boolean> = { mail: !!unopened(letters), profile: (me?.unreadChat ?? 0) > 0 };
  return (
    <View style={{
      flexDirection: 'row', justifyContent: 'space-around', paddingTop: 10, paddingHorizontal: 14,
      paddingBottom: Math.max(ins.bottom, 12), backgroundColor: '#0c0a09', borderTopWidth: 1, borderTopColor: 'rgba(228,182,115,.18)',
    }}>
      {TABS.map((tb) => {
        const idx = state.routes.findIndex((r) => r.name === tb.name);
        const on = state.index === idx;
        const c = on ? C.amber : C.dim;
        return (
          <Pressable key={tb.name} onPress={() => { tap(); if (idx >= 0) navigateToTab(state.routes[idx].key); }}
            style={{ width: 62, height: 48, alignItems: 'center', gap: 6 }}>
            <Icon name={tb.icon} size={20} color={c} />
            <Text style={{ fontFamily: F.sansMedium, fontSize: 10, letterSpacing: 0.6, color: c }}>{t(tb.label)}</Text>
            {badge[tb.name] && <View style={{ position: 'absolute', top: -2, right: 14, width: 8, height: 8, borderRadius: 4, backgroundColor: C.wax }} />}
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.bg } }}>
      {TABS.map((tb) => <Tabs.Screen key={tb.name} name={tb.name} />)}
    </Tabs>
  );
}
