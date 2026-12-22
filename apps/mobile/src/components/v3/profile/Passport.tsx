/** The member's passport: a card that turns over, the year drawn as a sun, and the dream. */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import Svg, { Path, Text as SvgText } from 'react-native-svg';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { router } from 'expo-router';
import { Icon } from '@/components/Icon';
import { FitText, Tap } from '@/components/v3';
import { Thumb } from '@/components/v3/disc/Disc';
import { Disc } from '@/components/v3/disc/Drawing';
import { useCountUp } from '@/components/v3/disc/scenes';
import { monthName } from '@/components/v3/discover/dates';
import { doorWords } from '@/components/v3/discover/parts';
import type { achievements } from '@/components/v3/work/achievements';
import { shiftWindow } from '@/components/v3/work/helpers';
import { useT } from '@/i18n';
import { memberNo } from '@/lib/account';
import { tap } from '@/lib/haptics';
import { useStill } from '@/lib/motion';
import type { Door, Ticket, User } from '@/lib/types';
import { usePrefs } from '@/store/session';
import { P, TF } from '@/theme/v3';
import { Avatar } from './kit';

const BG = '#6A3D24';
const MILK = '#FBF3E6';
const SAND = '#E9CFB0';
const H = 216;

type Level = ReturnType<typeof achievements>;

export function Passport({ u, level, width }: { u: User; level: Level; width: number }) {
  const t = useT();
  const still = useStill();
  const [back, setBack] = useState(false);
  const turn = useSharedValue(0);
  const flip = () => { tap(); setBack(!back); turn.set(still ? (back ? 0 : 1) : withTiming(back ? 0 : 1, { duration: 620, easing: Easing.inOut(Easing.cubic) })); };
  const k = level.next ? (level.xp - level.from) / (level.next.at - level.from) : 1;
  const bar = useSharedValue(still ? k : 0);
  useEffect(() => { bar.set(still ? k : withDelay(400, withTiming(k, { duration: 1100, easing: Easing.out(Easing.cubic) }))); }, [k, still, bar]);
  const fill = useAnimatedStyle(() => ({ width: `${Math.max(3, bar.get() * 100)}%` }));
  const front = useAnimatedStyle(() => { const v = turn.get(); return { opacity: v < 0.5 ? 1 : 0, transform: [{ perspective: 1100 }, { rotateY: `${v * 180}deg` }] }; });
  const rear = useAnimatedStyle(() => { const v = turn.get(); return { opacity: v < 0.5 ? 0 : 1, transform: [{ perspective: 1100 }, { rotateY: `${v * 180 - 180}deg` }] }; });
  const name = [u.name, u.surname].filter(Boolean).join(' ') || t('Aʼzo');
  const since = new Date(u.createdAt);
  const face = { position: 'absolute', left: 0, top: 0, width, height: H, borderRadius: 28, overflow: 'hidden', padding: 20 } as const;
  const cells: [string, string][] = [
    [t('Aʼzo raqami'), `№ ${memberNo(u.phone)}`],
    [t('Shahar'), t(u.city || 'Toshkent')],
    [t('Aʼzo boʻlgan'), `${String(since.getMonth() + 1).padStart(2, '0')}.${since.getFullYear()}`],
    [t('Taklif kodi'), u.ownCode ?? u.inviteCode ?? '—'],
  ];
  return (
    <Pressable onPress={flip} accessibilityRole="button" accessibilityLabel={`${name}, ${t(level.name)}. ${t('Aylantirish uchun bosing')}`} style={{ width, height: H }}>
      <Animated.View style={[face, { backgroundColor: BG }, front]}>
        <View style={{ position: 'absolute', right: -72, top: -78 }}><Disc kind="sun" size={206} live="loop" /></View>
        <Avatar name={name} uri={u.avatar} size={62} />
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <FitText style={{ fontFamily: TF.display, fontSize: 33, lineHeight: 38, letterSpacing: -1.2, color: MILK }}>{name}</FitText>
          <View style={{ marginTop: 10, height: 7, borderRadius: 4, backgroundColor: 'rgba(251,243,230,.2)', overflow: 'hidden' }}>
            <Animated.View style={[{ height: 7, borderRadius: 4, backgroundColor: '#EFA94A' }, fill]} />
          </View>
          <View style={{ marginTop: 9, flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
            <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 13, color: MILK }}>{t(level.name)}</Text>
            <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: TF.body, fontSize: 13, color: SAND }}>{level.next ? t('Keyingi daraja: {n} XP', { n: level.next.at - level.xp }) : t('Eng yuqori daraja')}</Text>
          </View>
        </View>
      </Animated.View>
      <Animated.View style={[face, { backgroundColor: P.latte, justifyContent: 'space-between' }, rear]}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 }}>
          {cells.map(([a, b]) => (
            <View key={a} style={{ width: '50%', paddingRight: 8 }}>
              <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.walnut }}>{a}</Text>
              <Text numberOfLines={1} style={{ fontFamily: TF.displaySemi, fontSize: 18, letterSpacing: -0.3, color: P.ink }}>{b}</Text>
            </View>
          ))}
        </View>
        <Text numberOfLines={3} style={{ fontFamily: TF.displayMed, fontSize: 16, lineHeight: 22, color: P.walnut }}>{u.about || t('Oʻzingiz haqingizda yozing: usta xat bilan birga oʻqiydi.')}</Text>
        <Svg width={width - 40} height={10} viewBox="0 0 300 10" preserveAspectRatio="none"><Path d="M0 2H300M0 8H300" stroke={P.walnut} strokeWidth={1.4} strokeDasharray="7 3 2 3 11 3" opacity={0.45} /></Svg>
      </Animated.View>
      <View pointerEvents="none" style={{ position: 'absolute', right: 16, top: 16, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(43,26,18,.72)' }}>
        <Icon name="rotate-ccw" size={16} color={MILK} />
      </View>
    </Pressable>
  );
}

const DAY = 864e5;
const at = (deg: number, r: number) => { const a = ((deg - 90) * Math.PI) / 180; return `${(150 + r * Math.cos(a)).toFixed(1)} ${(150 + r * Math.sin(a)).toFixed(1)}`; };

/** This year as a sun with one ray a day: lived days are long and warm, booked ones dark, today is bright. */
export function YearSun({ tickets, size }: { tickets: Ticket[]; size: number }) {
  const t = useT();
  const lang = usePrefs((s) => s.lang);
  const still = useStill();
  const v = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (!still) v.set(withDelay(150, withTiming(1, { duration: 1300, easing: Easing.out(Easing.cubic) }))); }, [still, v]);
  const st = useAnimatedStyle(() => ({ opacity: Math.min(1, v.get() * 2), transform: [{ rotate: `${(v.get() - 1) * 70}deg` }, { scale: 0.82 + 0.18 * v.get() }] }));

  const { d, lived, year } = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const first = Date.UTC(y, 0, 1);
    const n = Math.round((Date.UTC(y + 1, 0, 1) - first) / DAY);
    const idx = (x: Date) => Math.round((Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) - first) / DAY);
    const mark = new Map<number, 'used' | 'active'>();
    for (const x of tickets) {
      if (x.status === 'cancelled') continue;
      const s = shiftWindow(x.door, x, new Date(x.createdAt))?.start;
      if (s && s.getFullYear() === y) mark.set(idx(s), x.status);
    }
    const today = idx(now);
    const out = { past: '', next: '', used: '', active: '', today: '' };
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 360;
      const m = mark.get(i);
      if (i === today) out.today += `M${at(a, 70)}L${at(a, 124)}`;
      if (m) out[m] += `M${at(a, 70)}L${at(a, 120)}`;
      else if (i !== today) out[i < today ? 'past' : 'next'] += `M${at(a, i % 2 ? 74 : 72)}L${at(a, i % 2 ? 98 : 105)}`;
    }
    return { d: out, year: y, lived: [...mark.values()].filter((m) => m === 'used').length };
  }, [tickets]);
  const count = useCountUp(lived);
  return (
    <View style={{ width: size, height: size, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute' }, st]}>
        <Svg width={size} height={size} viewBox="0 0 300 300">
          <Path d={d.next} stroke="#DCCBB4" strokeWidth={1.1} />
          <Path d={d.past} stroke="#B48A5E" strokeWidth={1.1} />
          <Path d={d.active} stroke={P.ink} strokeWidth={3.4} strokeLinecap="round" />
          <Path d={d.used} stroke="#B5572C" strokeWidth={3.4} strokeLinecap="round" />
          <Path d={d.today} stroke="#EFA94A" strokeWidth={4.4} strokeLinecap="round" />
          {Array.from({ length: 12 }, (_, i) => {
            const [x, y] = at(i * 30 + 15, 137).split(' ').map(Number);
            return <SvgText key={i} x={x} y={y + 4} textAnchor="middle" fontFamily={TF.bodyMed} fontSize={11} fill={P.meta}>{monthName(lang, i).slice(0, 3).toLowerCase()}</SvgText>;
          })}
        </Svg>
      </Animated.View>
      <Text style={{ fontFamily: TF.display, fontSize: size * 0.17, lineHeight: size * 0.18, letterSpacing: -2, color: P.ink }}>{count}</Text>
      <Text style={{ fontFamily: TF.bodyMed, fontSize: 13, color: P.ink2 }}>{t('{y}-yilda yashaldi', { y: year })}</Text>
    </View>
  );
}

export function YearLegend() {
  const t = useT();
  const items = [['#EFA94A', t('Bugun')], ['#B5572C', t('Yashalgan kun')], [P.ink, t('Kutilayotgan kun')]] as const;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 16 }}>
      {items.map(([c, k]) => (
        <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 4, height: 14, borderRadius: 2, backgroundColor: c }} />
          <Text style={{ fontFamily: TF.body, fontSize: 13, color: P.ink2 }}>{k}</Text>
        </View>
      ))}
    </View>
  );
}

/** The dream: written in place, and matched with an open door when there is one. */
export function Dream({ u, doors, onSave }: { u: User; doors: Door[]; onSave: (dream: string) => void }) {
  const t = useT();
  const [text, setText] = useState<string | null>(null);
  const word = u.dream.trim().toLowerCase();
  const hit = word.length > 2 ? doors.find((d) => [d.title, d.prof, d.master, doorWords(d, t).big].some((x) => x.toLowerCase().includes(word))) : undefined;
  const save = () => { if (text !== null && text.trim() !== u.dream) onSave(text.trim()); setText(null); };
  return (
    <View style={{ borderRadius: 26, backgroundColor: '#EFC98F', padding: 18, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: '#5E3A1C' }}>{t('Orzuim')}</Text>
        <Tap onPress={() => (text === null ? setText(u.dream) : save())} label={text === null ? t('Orzuni yozish') : t('Saqlash')} scale={0.9} style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: text === null ? 'rgba(43,26,18,.1)' : P.ink }}>
          <Icon name={text === null ? 'pencil' : 'check'} size={16} color={text === null ? P.ink : P.onDark} />
        </Tap>
      </View>
      {text === null ? (
        <Text style={{ fontFamily: TF.display, fontSize: 27, lineHeight: 33, letterSpacing: -0.8, color: P.ink }}>{u.dream ? t('Bir kun: {d}', { d: t(u.dream) }) : t('Bolaligingizda kim boʻlmoqchi edingiz?')}</Text>
      ) : (
        <TextInput autoFocus value={text} onChangeText={setText} onSubmitEditing={save} maxLength={60} returnKeyType="done" placeholder={t('Masalan, uchuvchi')} placeholderTextColor="#94704A" accessibilityLabel={t('Orzuim')}
          style={{ fontFamily: TF.display, fontSize: 27, letterSpacing: -0.8, color: P.ink, paddingVertical: 4, borderBottomWidth: 2, borderBottomColor: P.ink }} />
      )}
      {!!hit && text === null && (
        <Animated.View entering={FadeIn.duration(300)}>
          <Tap onPress={() => router.push(doorWords(hit, t).href)} label={t('Bunday eshik ochiq')} style={{ borderRadius: 20, backgroundColor: 'rgba(255,255,255,.55)', padding: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Thumb door={hit} size={42} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{t('Bunday eshik ochiq')}</Text>
              <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 13, color: '#5E3A1C' }}>{doorWords(hit, t).when}</Text>
            </View>
            <Icon name="arrow-right" size={18} color={P.ink} />
          </Tap>
        </Animated.View>
      )}
    </View>
  );
}
