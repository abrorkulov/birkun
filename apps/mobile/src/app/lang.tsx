import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { Easing, FadeInRight, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { FitText, Tap } from '@/components/v3';
import { GROUND, type DiscKind } from '@/components/v3/disc/art';
import { Disc } from '@/components/v3/disc/Disc';
import { LANGS } from '@/i18n';
import { useStill } from '@/lib/motion';
import { usePrefs } from '@/store/session';
import { P, TF } from '@/theme/v3';

/** Every door speaks its own language: nothing here is translated, on purpose. */
const DOORS: { hi: string; line: string; kind: DiscKind }[] = [
  { hi: 'Salom', line: 'Bir kun — boshqa hayot', kind: 'bread' },
  { hi: 'Привет', line: 'Один день — другая жизнь', kind: 'horizon' },
  { hi: 'Hello', line: 'One day — another life', kind: 'cup' },
];

/** The phone's own language, as an index of LANGS; -1 when it is none of the three. */
function phoneLang() {
  try { return ['uz', 'ru', 'en'].indexOf(Intl.DateTimeFormat().resolvedOptions().locale.slice(0, 2).toLowerCase()); } catch { return -1; }
}

/** Language — the very first screen: three doors, one tap opens the app in that language. */
export default function Lang() {
  const ins = useSafeAreaInsets();
  const picked = usePrefs((s) => s.langPicked);
  const lang = usePrefs((s) => s.lang);
  const still = useStill();
  const [hint] = useState(phoneLang);
  const [open, setOpen] = useState(-1);
  const big = picked ? lang : hint; // this door stands a little wider

  useEffect(() => {
    if (open < 0) return;
    const id = setTimeout(() => {
      usePrefs.getState().setLang(open);
      if (router.canGoBack()) router.back(); else router.replace('/');
    }, still ? 0 : 620);
    return () => clearTimeout(id);
  }, [open, still]);

  return (
    <View style={{ flex: 1, backgroundColor: P.bone, paddingTop: ins.top + 14, paddingBottom: Math.max(ins.bottom, 12) + 6, paddingHorizontal: 14 }}>
      <StatusBar style="dark" />
      <View style={{ paddingHorizontal: 10, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Text style={{ flex: 1, fontFamily: TF.display, fontSize: 24, letterSpacing: -0.8, color: P.ink }}>birkun.</Text>
        <View accessible accessibilityRole="header">
          {['Tilni tanlang', 'Выберите язык', 'Choose a language'].map((s) => <Text key={s} style={{ textAlign: 'right', fontFamily: TF.bodyMed, fontSize: 13, lineHeight: 18, color: P.ink2 }}>{s}</Text>)}
        </View>
      </View>
      <View style={{ flex: 1 }}>
        {DOORS.map((d, i) => <Door key={d.hi} {...d} i={i} name={LANGS[i]} on={picked && lang === i} grow={i === big ? 1.3 : 1} open={open} onPress={() => { if (open < 0) setOpen(i); }} />)}
      </View>
    </View>
  );
}

function Door({ hi, line, kind, i, name, on, grow, open, onPress }: { hi: string; line: string; kind: DiscKind; i: number; name: string; on: boolean; grow: number; open: number; onPress: () => void }) {
  const still = useStill();
  const g = GROUND[kind];
  const v = useSharedValue(grow); // share of the height
  const roll = useSharedValue(still ? 0 : 1); // 1 = the disc is still behind the right edge
  useEffect(() => { roll.set(still ? 0 : withDelay(150 + i * 130, withTiming(0, { duration: 900, easing: Easing.out(Easing.cubic) }))); }, [i, still, roll]);
  useEffect(() => {
    if (open >= 0 && !still) v.set(withTiming(open === i ? 1 : 0.001, { duration: 520, easing: Easing.bezier(0.6, 0, 0.2, 1) }));
  }, [open, i, still, v]);
  // the last bit of flex goes to the opening door only when all shares add up to 1 or more
  const box = useAnimatedStyle(() => ({ flexGrow: v.get(), opacity: Math.min(1, v.get() * 4), marginBottom: Math.min(1, v.get()) * 10 }));
  const disc = useAnimatedStyle(() => ({ transform: [{ translateX: roll.get() * 260 }, { rotate: `${roll.get() * 200}deg` }] }));
  return (
    <Animated.View style={[{ flexShrink: 1, flexBasis: 0, borderRadius: 32, overflow: 'hidden', backgroundColor: g.bg }, box]}>
      <Tap onPress={onPress} role="radio" selected={on} label={name} scale={0.98} style={{ flex: 1, justifyContent: 'flex-end', padding: 22 }}>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', right: -68, top: '50%', marginTop: -110, width: 220, height: 220 }, disc]}><Disc kind={kind} size={220} live="loop" /></Animated.View>
        <Animated.View entering={still ? undefined : FadeInRight.delay(100 + i * 130).duration(420)} style={{ paddingRight: 128 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 16, color: g.ink }}>{name}</Text>
            {on && <Icon name="check" size={17} color={g.ink} strokeWidth={2.4} />}
          </View>
          <FitText style={{ marginTop: 2, fontFamily: TF.display, fontSize: 50, lineHeight: 56, letterSpacing: -2, color: g.ink }}>{hi}</FitText>
          <Text numberOfLines={2} style={{ fontFamily: TF.bodyMed, fontSize: 14, lineHeight: 19, color: g.soft }}>{line}</Text>
        </Animated.View>
      </Tap>
    </Animated.View>
  );
}
