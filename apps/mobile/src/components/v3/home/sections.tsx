/** Sections of the home screen under the carousel. Everything shown here comes from the member's own data or from open doors. */
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { router } from 'expo-router';
import { Icon } from '@/components/Icon';
import { FitText, Tap } from '@/components/v3';
import { doorScore, INTERESTS, interestsOf, rankDoors, saveInterests, useInterests } from '@/components/v3/auth/interests';
import { dayText } from '@/components/v3/auth/words';
import { discOf, GROUND } from '@/components/v3/disc/art';
import { Mini, Thumb } from '@/components/v3/disc/Disc';
import { Disc } from '@/components/v3/disc/Drawing';
import { monthName, nextIsoDays, weekday } from '@/components/v3/discover/dates';
import { doorWords, PAD } from '@/components/v3/discover/parts';
import { shiftWindow, split, useNow, uzDay } from '@/components/v3/work/helpers';
import { useT } from '@/i18n';
import { useStill } from '@/lib/motion';
import type { Door, Letter, Ticket, User } from '@/lib/types';
import { usePrefs } from '@/store/session';
import { P, TF } from '@/theme/v3';

const DAY = 864e5;

export function Head({ title, action, onAction, style }: { title: string; action?: string; onAction?: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ marginTop: 34, marginBottom: 14, paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }, style]}>
      <Text accessibilityRole="header" style={{ flex: 1, fontFamily: TF.display, fontSize: 24, lineHeight: 28, letterSpacing: -0.7, color: P.ink }}>{title}</Text>
      {!!action && <Tap onPress={onAction} label={action} style={{ minHeight: 32, justifyContent: 'center' }}><Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.coffee }}>{action}</Text></Tap>}
    </View>
  );
}

/** The answer that waits to be opened: a sealed envelope that rocks a little. */
export function Envelope({ l }: { l: Letter }) {
  const t = useT();
  const still = useStill();
  const v = useSharedValue(0);
  useEffect(() => { if (!still) v.set(withDelay(900, withTiming(1, { duration: 1100, easing: Easing.linear }))); }, [still, v]);
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: `${Math.sin(v.get() * Math.PI * 6) * 7 * (1 - v.get())}deg` }] }));
  const who = l.door.masterShort.split(' ')[0] || l.door.prof;
  return (
    <Tap onPress={() => router.push(`/reply/${l.id}`)} label={t('{m} javob yubordi', { m: t(who) })} scale={0.985}
      style={{ marginHorizontal: PAD, borderRadius: 26, backgroundColor: P.ink, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <Animated.View style={[{ width: 84, height: 60 }, st]}>
        <Svg width={84} height={60} viewBox="0 0 84 60">
          <Rect width={84} height={60} rx={8} fill={P.latte} />
          <Path d="M3 57L32 30M81 57L52 30" stroke="#C99D6E" strokeWidth={2} />
          <Path d="M2 5Q42 58 82 5" fill="#D9B07F" />
        </Svg>
        <Thumb door={l.door} size={30} style={{ position: 'absolute', left: 27, top: 17 }} />
      </Animated.View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text numberOfLines={2} style={{ fontFamily: TF.displaySemi, fontSize: 19, lineHeight: 23, letterSpacing: -0.4, color: P.onDark }}>{t('{m} javob yubordi', { m: t(who) })}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#EFA94A' }} />
          <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, lineHeight: 18, color: P.latte }}>{t('Muhrni oching')}</Text>
        </View>
      </View>
      <Icon name="chevron-right" size={18} color={P.onDark3} />
    </Tap>
  );
}

/** The next day of the member: its disc rolls along the road from "booked" to the day itself. */
export function NextDay({ tickets, width }: { tickets: Ticket[]; width: number }) {
  const t = useT();
  const still = useStill();
  const now = useNow(60_000);
  const next = useMemo(() => tickets.filter((x) => x.status === 'active').map((x) => ({ x, w: shiftWindow(x.door, x, new Date(now)) }))
    .filter((y) => y.w && +y.w.end > now).sort((a, b) => +a.w!.start - +b.w!.start)[0], [tickets, now]);
  const road = width - PAD * 2 - 36;
  const S = 54;
  const start = next ? +next.w!.start : 0;
  const booked = next ? Math.min(+new Date(next.x.createdAt), start - DAY) : 0;
  const k = next ? Math.max(0.04, Math.min(1, (now - booked) / (start - booked))) : 0;
  const v = useSharedValue(still ? k : 0);
  useEffect(() => { v.set(still ? k : withDelay(300, withTiming(k, { duration: 1300, easing: Easing.out(Easing.cubic) }))); }, [k, still, v]);
  const roll = useAnimatedStyle(() => { const x = v.get() * (road - S); return { transform: [{ translateX: x }, { rotate: `${(x * 360) / (Math.PI * S)}deg` }] }; });
  const done = useAnimatedStyle(() => ({ width: v.get() * (road - S) + S / 2 }));
  if (!next) return null;
  const { x } = next;
  const g = GROUND[discOf(x.door.icon)];
  const s = split(start - now);
  const days = uzDay(start) - uzDay(now);
  const live = start <= now;
  const word = doorWords(x.door, t);
  const big = live ? t('Hozir boshlandi') : days >= 2 ? t('Kun qoldi: {n}', { n: days }) : days === 1 ? t('Ertaga') : t('{h} soat {m} daqiqa', { h: s.h, m: s.m });
  const prem = x.kind === 'premium';
  return (
    <Tap onPress={() => router.push(days <= 0 && !prem ? `/shift/${x.id}` : prem ? `/pticket/${x.id}` : `/jticket/${x.id}`)} label={`${word.big}, ${big}`} scale={0.985}
      style={{ marginHorizontal: PAD, borderRadius: 26, backgroundColor: g.bg, padding: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ fontFamily: TF.bodyMed, fontSize: 14, color: g.soft }}>{t('Navbatdagi hayotingiz: {w}', { w: word.big })}</Text>
          <FitText style={{ marginTop: 2, fontFamily: TF.display, fontSize: 34, lineHeight: 39, letterSpacing: -1.3, color: g.ink }}>{big}</FitText>
        </View>
        <Icon name="ticket" size={20} color={g.ink} />
      </View>
      <View style={{ marginTop: 14, height: S + 5 }}>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 4, borderRadius: 2, backgroundColor: g.ink, opacity: 0.22 }} />
        <Animated.View style={[{ position: 'absolute', left: 0, bottom: 0, height: 4, borderRadius: 2, backgroundColor: g.ink }, done]} />
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: S, height: S }, roll]}><Disc kind={discOf(x.door.icon)} size={S} /></Animated.View>
        <View style={{ position: 'absolute', right: 0, bottom: 4 }}><Svg width={18} height={26} viewBox="0 0 18 26"><Path d="M2 26V1" stroke={g.ink} strokeWidth={2.4} strokeLinecap="round" /><Path d="M3 2L17 7L3 12Z" fill={g.ink} /></Svg></View>
      </View>
      <View style={{ marginTop: 10, flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <Text numberOfLines={1} style={{ flex: 1, fontFamily: TF.body, fontSize: 13, color: g.soft }}>{x.door.place}</Text>
        <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: g.ink }}>{dayText(x.dateLabel, t)} · {x.time}</Text>
      </View>
    </Tap>
  );
}

/** Doors picked by the member's interests; the interests can be changed right here. */
export function ForYou({ doors, me }: { doors: Door[]; me?: User }) {
  const t = useT();
  const local = useInterests((s) => s.picks);
  const mine = interestsOf(me, local);
  const [edit, setEdit] = useState<string[] | null>(null);
  const picking = edit !== null || !mine.length;
  const chosen = edit ?? [];
  const list = useMemo(() => rankDoors(doors, mine, 6).filter((d) => doorScore(d, mine) > 0), [doors, mine]);
  if (!doors.length) return null;
  const flip = (x: string) => setEdit(chosen.includes(x) ? chosen.filter((y) => y !== x) : [...chosen, x]);
  return (
    <View>
      <Head title={picking ? t('Sizga nima yaqin?') : t('Sizga yaqin')} action={picking ? (edit?.length ? t('Tayyor') : mine.length ? t('Yopish') : undefined) : t('Oʻzgartirish')}
        onAction={() => { if (!picking) { setEdit(mine); return; } if (edit?.length) saveInterests(edit); setEdit(null); }} />
      {picking ? (
        <View style={{ paddingHorizontal: PAD, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {INTERESTS.map((x) => {
            const on = chosen.includes(x);
            return (
              <Tap key={x} role="checkbox" selected={on} onPress={() => flip(x)} label={t(x)} style={{ height: 44, paddingHorizontal: 18, borderRadius: 22, justifyContent: 'center', backgroundColor: on ? P.ink : P.latte }}>
                <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: on ? P.onDark : P.ink }}>{t(x)}</Text>
              </Tap>
            );
          })}
        </View>
      ) : list.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: PAD, gap: 10 }}>
          {list.map((d, i) => (
            <Animated.View key={d.id} entering={FadeInDown.delay(i * 60).duration(320)}>
              <Mini door={d} note={mine.filter((x) => doorScore(d, [x]) > 0).map((x) => t(x)).slice(0, 1).join('')} />
            </Animated.View>
          ))}
        </ScrollView>
      ) : (
        <Text style={{ paddingHorizontal: PAD, fontFamily: TF.body, fontSize: 14, lineHeight: 20, color: P.ink2 }}>{t('Hozircha bunday eshik yoʻq. Ochilsa, shu yerda paydo boʻladi.')}</Text>
      )}
    </View>
  );
}

/** What closes first: letters by deadline, job days by free places. */
export function Soon({ doors, letters }: { doors: Door[]; letters: Letter[] }) {
  const t = useT();
  const now = useNow(60_000);
  const items = useMemo(() => {
    const sent = new Set(letters.map((l) => l.doorId));
    const prem = doors.filter((d) => d.type === 'premium' && d.deadline && +new Date(d.deadline) > now && !sent.has(d.id)).sort((a, b) => +new Date(a.deadline!) - +new Date(b.deadline!)).slice(0, 2);
    const job = doors.filter((d) => d.type === 'job' && d.free > 0 && d.free < d.total).sort((a, b) => a.free / a.total - b.free / b.total).slice(0, 2);
    return [...prem, ...job];
  }, [doors, letters, now]);
  if (!items.length) return null;
  return (
    <View>
      <Head title={t('Ulgurib qoling')} />
      <View style={{ marginHorizontal: PAD, borderRadius: 26, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}`, paddingHorizontal: 14 }}>
        {items.map((d, i) => {
          const w = doorWords(d, t);
          const prem = d.type === 'premium';
          const s = prem ? split(+new Date(d.deadline!) - now) : null;
          return (
            <Tap key={d.id} onPress={() => router.push(w.href)} label={w.big} scale={0.985} style={{ minHeight: 80, flexDirection: 'row', alignItems: 'center', gap: 14, borderTopWidth: i ? 1 : 0, borderTopColor: P.lineSoft }}>
              <Thumb door={d} size={52} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text numberOfLines={1} style={{ fontFamily: TF.displaySemi, fontSize: 18, letterSpacing: -0.3, color: P.ink }}>{w.big}</Text>
                <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 13, color: P.ink2 }}>{prem ? t('Xat qabuli tugaydi') : dayText(d.dateLabel, t)}</Text>
              </View>
              {s ? (
                <Text style={{ fontFamily: TF.display, fontVariant: ['tabular-nums'], fontSize: 19, letterSpacing: -0.4, color: s.d < 2 ? P.danger : P.ink }}>
                  {s.d ? t('{d} k {h} s', { d: s.d, h: s.h }) : t('{h} s {m} d', { h: s.h, m: s.m })}
                </Text>
              ) : (
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <View style={{ flexDirection: 'row', gap: 4 }}>
                    {Array.from({ length: Math.min(8, d.total) }, (_, j) => <View key={j} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: j < d.total - d.free ? P.line : P.terra }} />)}
                  </View>
                  <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.ink }}>{t('{n} oʻrin', { n: d.free })}</Text>
                </View>
              )}
            </Tap>
          );
        })}
      </View>
    </View>
  );
}

/** One master's question a day; answering it is the first line of a letter. */
export function Question({ doors, letters }: { doors: Door[]; letters: Letter[] }) {
  const t = useT();
  const now = useNow();
  const sent = new Set(letters.map((l) => l.doorId));
  const pool = doors.filter((d) => d.type === 'premium' && d.quote && !sent.has(d.id) && !(d.deadline && +new Date(d.deadline) < now));
  const d = pool[uzDay(now) % Math.max(1, pool.length)];
  if (!d) return null;
  const g = GROUND[discOf(d.icon)];
  return (
    <View>
      <Head title={t('Bugungi savol')} />
      <Tap onPress={() => router.push(`/exp/${d.id}`)} label={`${d.master}: ${d.quote}`} scale={0.985} style={{ marginHorizontal: PAD, borderRadius: 28, overflow: 'hidden', backgroundColor: g.bg, padding: 22, paddingBottom: 20 }}>
        <View pointerEvents="none" style={{ position: 'absolute', right: -64, bottom: -64 }}><Disc kind={discOf(d.icon)} size={190} live="loop" /></View>
        <Text style={{ fontFamily: TF.displaySemi, fontSize: 25, lineHeight: 32, letterSpacing: -0.6, color: g.ink }}>{d.quote}</Text>
        <Text style={{ marginTop: 12, marginRight: 120, fontFamily: TF.bodyMed, fontSize: 14, lineHeight: 19, color: g.soft }}>{d.master}</Text>
        <View style={{ marginTop: 18, alignSelf: 'flex-start', height: 46, paddingHorizontal: 20, borderRadius: 23, justifyContent: 'center', backgroundColor: g.ink }}>
          <Text style={{ fontFamily: TF.bodySemi, fontSize: 15, color: g.bg }}>{t('Xat bilan javob berish')}</Text>
        </View>
      </Tap>
    </View>
  );
}

/** Two other ways to look at the same doors, as pictures. */
export function Ways({ doors, width: W }: { doors: Door[]; width: number }) {
  const t = useT();
  const lang = usePrefs((s) => s.lang);
  const w = (W - PAD * 2 - 10) / 2;
  const days = nextIsoDays(14);
  const open = useMemo(() => new Set(doors.flatMap((d) => d.dates.map((x) => x.iso))), [doors]);
  const today = days[0].date;
  return (
    <View style={{ marginTop: 34, marginHorizontal: PAD, flexDirection: 'row', gap: 10 }}>
      <Tap onPress={() => router.push('/map')} label={t('Xaritada')} style={{ width: w, height: 178, borderRadius: 26, overflow: 'hidden', backgroundColor: '#DCC9AA' }}>
        <Svg width={w} height={178} viewBox="0 0 164 178" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute' }}>
          <Path d="M-6 40L70 22L88 78L6 96ZM82 18L172 4V60L98 76ZM8 108L90 90L104 140L20 160ZM104 88L172 72V130L118 138Z" fill="#EAD9BE" />
          <Path d="M-8 128C30 96 58 122 84 84S132 44 172 34" stroke="#A9793F" strokeWidth={9} fill="none" opacity={0.55} />
          {([[46, 56, '#6A3D24'], [118, 40, '#B5643C'], [124, 98, '#2B1A12']] as const).map(([x, y, c]) => (
            <Path key={x} d={`M${x} ${y + 20}C${x - 20} ${y - 2} ${x - 11} ${y - 18} ${x} ${y - 18}S${x + 20} ${y - 2} ${x} ${y + 20}Z`} fill={c} />
          ))}
          {([[46, 56], [118, 40], [124, 98]] as const).map(([x, y]) => <Circle key={x} cx={x} cy={y - 4} r={5} fill="#FBF3E6" />)}
        </Svg>
        <Text style={{ position: 'absolute', left: 16, bottom: 14, fontFamily: TF.display, fontSize: 22, letterSpacing: -0.6, color: P.ink }}>{t('Xaritada')}</Text>
      </Tap>
      <Tap onPress={() => router.push('/calendar')} label={t('Taqvim')} style={{ width: w, height: 178, borderRadius: 26, backgroundColor: '#8C5430', padding: 16, justifyContent: 'space-between' }}>
        <View>
          <Text style={{ fontFamily: TF.display, fontSize: 52, lineHeight: 54, letterSpacing: -2.4, color: '#FBF3E6' }}>{today.getDate()}</Text>
          <Text numberOfLines={1} style={{ fontFamily: TF.bodyMed, fontSize: 13, color: '#F1D9BC' }}>{weekday(lang, today)} · {monthName(lang, today.getMonth())}</Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {days.map((x) => <View key={x.iso} style={{ width: (w - 32 - 36) / 7, height: 9, borderRadius: 5, backgroundColor: open.has(x.iso) ? '#EFC583' : 'rgba(251,243,230,.2)' }} />)}
        </View>
        <Text style={{ fontFamily: TF.display, fontSize: 22, lineHeight: 26, letterSpacing: -0.6, color: '#FBF3E6' }}>{t('Taqvim')}</Text>
      </Tap>
    </View>
  );
}
