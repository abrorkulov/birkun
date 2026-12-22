/** The writer's desk: letters started on this phone, and letters on their way to a master. */
import { useEffect } from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import Animated, { Easing, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { router } from 'expo-router';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/v3';
import { Thumb } from '@/components/v3/disc/Disc';
import { doorWords } from '@/components/v3/discover/parts';
import { useT } from '@/i18n';
import { useStill } from '@/lib/motion';
import { isDecided, useDoors, useLetters } from '@/lib/queries';
import type { Letter } from '@/lib/types';
import { useUI } from '@/store/ui';
import { P, TF } from '@/theme/v3';

/** Letters that were started and not sent. */
export function Drafts({ style }: { style?: StyleProp<ViewStyle> }) {
  const t = useT();
  const drafts = useUI((s) => s.draftLetter);
  const setDraft = useUI((s) => s.setDraftLetter);
  const say = useUI((s) => s.say);
  const doors = useDoors().data ?? [];
  const sent = new Set((useLetters().data ?? []).map((l) => l.doorId));
  const list = doors.filter((d) => d.type === 'premium' && drafts[d.id]?.trim() && !sent.has(d.id));
  if (!list.length) return null;
  return (
    <View style={[{ gap: 10 }, style]}>
      {list.map((d) => {
        const text = drafts[d.id].trim();
        return (
          <Animated.View key={d.id} exiting={FadeOut.duration(160)} layout={LinearTransition.duration(220)}>
            <Tap onPress={() => router.push(`/letter/${d.id}`)} label={`${t('Xatni davom ettirish')}: ${doorWords(d, t).big}`} scale={0.985}
              style={{ borderRadius: 24, backgroundColor: '#FFFBF3', padding: 16, paddingRight: 54, gap: 8, overflow: 'hidden', borderWidth: 1, borderColor: P.line }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Thumb door={d} size={30} />
                <Text numberOfLines={1} style={{ flex: 1, fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{t('Tugallanmagan xat: {w}', { w: doorWords(d, t).big })}</Text>
              </View>
              <Text numberOfLines={2} style={{ fontFamily: TF.displayMed, fontSize: 17, lineHeight: 25, color: P.ink2 }}>{text}<Text style={{ color: P.terra }}> |</Text></Text>
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.coffee }}>{t('Xatni davom ettirish')}</Text>
            </Tap>
            {/* sibling, not child: a button inside a button is not allowed */}
            <Tap onPress={() => { setDraft(d.id, ''); say(t('Qoralama oʻchirildi')); }} label={t('Qoralamani oʻchirish')} style={{ position: 'absolute', right: 8, top: 8, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="x" size={17} color={P.meta} />
            </Tap>
          </Animated.View>
        );
      })}
    </View>
  );
}

/** Letters without an answer: an envelope travels between the post box and the master. */
export function OnTheWay({ style }: { style?: StyleProp<ViewStyle> }) {
  const t = useT();
  const list = (useLetters().data ?? []).filter((l) => !isDecided(l));
  if (!list.length) return null;
  return (
    <View style={[{ borderRadius: 26, backgroundColor: '#8C5430', padding: 18, gap: 18 }, style]}>
      <Text accessibilityRole="header" style={{ fontFamily: TF.display, fontSize: 21, letterSpacing: -0.6, color: '#FBF3E6' }}>{t('Yoʻldagi xatlar')}</Text>
      {list.map((l) => <Road key={l.id} l={l} />)}
    </View>
  );
}

function Road({ l }: { l: Letter }) {
  const t = useT();
  const still = useStill();
  const k = l.status === 'reading' ? 0.5 : 0.08;
  const v = useSharedValue(still ? k : 0);
  useEffect(() => { v.set(still ? k : withDelay(250, withTiming(k, { duration: 1200, easing: Easing.out(Easing.cubic) }))); }, [k, still, v]);
  const env = useAnimatedStyle(() => ({ left: `${v.get() * 100}%` }));
  const done = useAnimatedStyle(() => ({ width: `${v.get() * 100}%` }));
  return (
    <Tap onPress={() => router.push(`/sealed/${l.id}`)} label={doorWords(l.door, t).big} scale={0.985} style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
        <Text numberOfLines={1} style={{ flex: 1, fontFamily: TF.bodySemi, fontSize: 15, color: '#FBF3E6' }}>{l.door.master}</Text>
        <Text style={{ fontFamily: TF.bodyMed, fontSize: 13, color: '#F1D9BC' }}>{l.status === 'reading' ? t('Usta oʻqiyapti') : t('Kotibiyatda')}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, height: 30, justifyContent: 'center' }}>
          <View style={{ height: 3, borderRadius: 2, backgroundColor: 'rgba(251,243,230,.28)' }} />
          <Animated.View style={[{ position: 'absolute', left: 0, height: 3, borderRadius: 2, backgroundColor: '#EFA94A' }, done]} />
          <Animated.View style={[{ position: 'absolute', marginLeft: -4 }, env]}>
            <Svg width={40} height={28} viewBox="0 0 40 28"><Rect width={40} height={28} rx={5} fill="#FBF3E6" /><Path d="M3 4L20 17L37 4" stroke="#8C5430" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
          </Animated.View>
        </View>
        <Thumb door={l.door} size={42} />
      </View>
    </Tap>
  );
}
