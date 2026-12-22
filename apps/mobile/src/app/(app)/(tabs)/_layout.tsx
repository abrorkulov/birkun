import { Text, View } from 'react-native';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { Tap } from '@/components/v3';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { isDecided, useLetters, useMe, useTickets } from '@/lib/queries';

/** Design order: Bugun · Kashf · Chipta · Pochta · Siz. Route names stay as before. */
const TABS: { name: string; icon: IconName; label: string }[] = [
  { name: 'home', icon: 'clock', label: 'Bugun' },
  { name: 'catalog', icon: 'layout-grid', label: 'Kashf' },
  { name: 'ticket', icon: 'ticket', label: 'Chipta' },
  { name: 'mail', icon: 'mail', label: 'Pochta' },
  { name: 'profile', icon: 'user', label: 'Siz' },
];

/** Docked bar with a label under every icon; the current tab is ink, the rest are muted. */
function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const ins = useSafeAreaInsets();
  const t = useT();
  const { data: letters } = useLetters();
  const { data: me } = useMe();
  const { data: tickets } = useTickets();
  const badge: Record<string, boolean> = {
    mail: (me?.unreadNotif ?? 0) > 0 || (letters ?? []).some((l) => isDecided(l) && !l.openedAt),
    ticket: (tickets ?? []).some((x) => x.status === 'active'),
    profile: (me?.unreadChat ?? 0) > 0,
  };
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', paddingTop: 8, paddingHorizontal: 6, paddingBottom: Math.max(ins.bottom, 8), backgroundColor: P.bone, borderTopWidth: 1, borderTopColor: P.line }}>
      {TABS.map((tb) => {
        const idx = state.routes.findIndex((r) => r.name === tb.name);
        const on = state.index === idx;
        return (
          <Tap key={tb.name} role="tab" selected={on} label={t(tb.label)} scale={0.94}
            onPress={() => { if (idx >= 0 && !on) navigateToTab(state.routes[idx].key); }}
            style={{ flex: 1, height: 50, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
            <View>
              <Icon name={tb.icon} size={23} color={on ? P.ink : P.meta} strokeWidth={on ? 2.3 : 1.7} />
              {!on && badge[tb.name] && <View style={{ position: 'absolute', top: -2, right: -4, width: 10, height: 10, borderRadius: 5, backgroundColor: P.terra, borderWidth: 2, borderColor: P.bone }} />}
            </View>
            <Text numberOfLines={1} style={{ fontFamily: on ? TF.bodyBold : TF.bodyMed, fontSize: 11, color: on ? P.ink : P.meta }}>{t(tb.label)}</Text>
          </Tap>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: P.bone } }}>
      {TABS.map((tb) => <Tabs.Screen key={tb.name} name={tb.name} />)}
    </Tabs>
  );
}
