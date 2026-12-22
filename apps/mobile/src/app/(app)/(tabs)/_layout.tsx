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

/** Floating mocha pill; the current tab is a cream capsule with its label, the others are icons with dot badges. */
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
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 22, paddingBottom: Math.max(ins.bottom, 12) + 12 }}>
      <View style={{
        height: 64, borderRadius: 32, backgroundColor: P.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
        paddingHorizontal: 8, boxShadow: '0 20px 40px -18px rgba(46,33,26,.7)',
      }}>
        {TABS.map((tb) => {
          const idx = state.routes.findIndex((r) => r.name === tb.name);
          const on = state.index === idx;
          return (
            <Tap key={tb.name} role="tab" selected={on} label={t(tb.label)} scale={0.92}
              onPress={() => { if (idx >= 0 && !on) navigateToTab(state.routes[idx].key); }}
              style={on
                ? { height: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: P.onDark, flexDirection: 'row', alignItems: 'center', gap: 8 }
                : { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={tb.icon} size={on ? 18 : 20} color={on ? P.ink : P.onDark3} strokeWidth={on ? 2 : 1.8} />
              {on && <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.ink }}>{t(tb.label)}</Text>}
              {!on && badge[tb.name] && <View style={{ position: 'absolute', top: 9, right: 9, width: 8, height: 8, borderRadius: 4, backgroundColor: P.terra, borderWidth: 1.5, borderColor: P.ink }} />}
            </Tap>
          );
        })}
      </View>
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
