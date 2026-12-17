import { Text, View } from 'react-native';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/kit';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { isDecided, useLetters, useMe, useTickets } from '@/lib/queries';

const TABS = [
  { name: 'home', icon: 'door-open', label: 'Bugun' },
  { name: 'catalog', icon: 'layout-grid', label: 'Katalog' },
  { name: 'mail', icon: 'mail', label: 'Xatlar' },
  { name: 'ticket', icon: 'ticket', label: 'Chipta' },
  { name: 'profile', icon: 'user', label: 'Profil' },
] as const;

/** Tab bar: warm black with an amber hairline, a glowing marker over the active tab, count badges. */
function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const ins = useSafeAreaInsets();
  const t = useT();
  const { data: letters } = useLetters();
  const { data: me } = useMe();
  const { data: tickets } = useTickets();
  const unopenedCount = (letters ?? []).filter((l) => isDecided(l) && !l.openedAt).length;
  const activeTickets = (tickets ?? []).filter((x) => x.status === 'active').length;
  const badge: Record<string, number | boolean> = {
    mail: unopenedCount,
    ticket: activeTickets > 0,
    profile: (me?.unreadChat ?? 0) + (me?.unreadNotif ?? 0) > 0,
  };
  return (
    <View style={{
      flexDirection: 'row', justifyContent: 'space-around', paddingTop: 8, paddingHorizontal: 10,
      paddingBottom: Math.max(ins.bottom, 10), backgroundColor: '#0b0908',
      borderTopWidth: 1, borderTopColor: 'rgba(228,182,115,.16)',
    }}>
      {TABS.map((tb) => {
        const idx = state.routes.findIndex((r) => r.name === tb.name);
        const on = state.index === idx;
        const c = on ? C.amber : C.dim;
        const b = badge[tb.name];
        return (
          <Press key={tb.name} scale={0.9} accessibilityLabel={t(tb.label)}
            onPress={() => { if (idx >= 0 && !on) navigateToTab(state.routes[idx].key); }}
            style={{ flex: 1, height: 52, alignItems: 'center', justifyContent: 'center', gap: 5 }}>
            <View style={{
              position: 'absolute', top: -9, width: on ? 22 : 0, height: 2, borderRadius: 1, backgroundColor: C.amber,
              boxShadow: on ? '0 0 10px rgba(228,182,115,.9)' : undefined,
            }} />
            <View>
              <Icon name={tb.icon} size={21} color={c} strokeWidth={on ? 2 : 1.6} />
              {!!b && (
                <View style={{
                  position: 'absolute', top: -5, right: -9, minWidth: typeof b === 'number' ? 16 : 9, height: typeof b === 'number' ? 16 : 9,
                  borderRadius: 8, paddingHorizontal: typeof b === 'number' ? 4 : 0, backgroundColor: tb.name === 'ticket' ? C.greenSoft : C.wax,
                  alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#0b0908',
                }}>
                  {typeof b === 'number' && <Text style={{ fontFamily: F.sansBold, fontSize: 9, lineHeight: 11, color: '#fff' }}>{b > 9 ? '9+' : b}</Text>}
                </View>
              )}
            </View>
            <Text style={{ fontFamily: on ? F.sansBold : F.sansMedium, fontSize: 10, letterSpacing: 0.4, color: c }}>{t(tb.label)}</Text>
          </Press>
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
