import { useEffect, useRef, useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, { Easing, FadeInDown, FadeInUp, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useStill } from '@/lib/motion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { DayRing, FitText, Header, Skeleton, Status, Tap } from '@/components/v3';
import { Thumb } from '@/components/v3/disc/Disc';
import { doorWords } from '@/components/v3/discover/parts';
import { achievements, doorFor, type Badge } from '@/components/v3/work/achievements';
import { MONTHS, uzParts } from '@/components/v3/work/helpers';
import { Fill } from '@/components/v3/work/parts';
import { G, P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { useDoors, useLetters, useMe, useSaved, useTickets } from '@/lib/queries';

const GOAL = ['#EFC98F', '#DDBE96', '#D3B893'];
const LATTE = new Set(['sky', 'lives', 'wage']);

/** Badge disc: mocha or latte when earned, dashed outline while locked. */
function Emblem({ b, size }: { b: Badge; size: number }) {
  const latte = LATTE.has(b.id);
  return (
    <View style={{
      width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
      backgroundColor: b.got ? (latte ? P.latte : P.ink) : 'transparent', borderWidth: b.got ? 0 : 1, borderStyle: 'dashed', borderColor: P.faint,
    }}>
      {b.got && !latte && <Fill color={G.premium} />}
      <Icon name={b.icon} size={size * 0.4} color={b.got ? (latte ? P.ink : P.latte) : P.meta} />
    </View>
  );
}

/** A badge turns over like a tossed coin when it is picked. */
function Flip({ on, children }: { on: boolean; children: ReactNode }) {
  const still = useStill();
  const v = useSharedValue(0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (on && !still) { v.set(0); v.set(withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) })); }
  }, [on, still, v]);
  const st = useAnimatedStyle(() => ({ transform: [{ perspective: 500 }, { translateY: -16 * Math.sin(v.get() * Math.PI) }, { rotateY: `${v.get() * 720}deg` }] }));
  return <Animated.View style={st}>{children}</Animated.View>;
}

/** Yutuqlar — level, XP and nine badges, all counted from real letters, days and saved doors. */
export default function Achievements() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const me = useMe();
  const tickets = useTickets();
  const letters = useLetters();
  const saved = useSaved();
  const doors = useDoors();
  const [picked, setPicked] = useState<string | null>(null);

  const all = [tickets, letters, saved];
  const loading = all.some((q) => q.isLoading);
  const failed = all.find((q) => q.error && !q.data);
  const refetch = () => { me.refetch(); all.forEach((q) => { q.refetch(); }); };

  const a = achievements(tickets.data, letters.data, me.data?.savedCount ?? saved.data?.length ?? 0);
  // the freshest earned badge is open first; with none earned, the first goal
  const lastGot = a.badges.filter((b) => b.got).sort((x, y) => +(y.at ?? 0) - +(x.at ?? 0))[0];
  const sel = a.badges.find((b) => b.id === picked) ?? lastGot ?? a.badges[0];
  const k = a.next ? (a.xp - a.from) / (a.next.at - a.from) : 1;
  const sum = [t('{n} hayot', { n: a.lives }), t('{n} xat', { n: a.letters }), t('{n} nishon', { n: a.earned })].join(', ');
  const at = sel.at ? uzParts(sel.at) : null;
  // closest to done first, then the richest
  const goals = a.badges.filter((b) => !b.got).sort((x, y) => y.have / y.need - x.have / x.need || y.xp - x.xp).slice(0, 3)
    .map((b) => ({ b, d: doorFor(b.id, doors.data, tickets.data) }));
  const [n1, n2] = t('Nishon|lar').split('|');

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <StatusBar style="dark" />
      <Header right={!loading && !failed ? (
        <View style={{ height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: P.linen, justifyContent: 'center' }}>
          <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: P.walnut }}>{a.earned} / {a.badges.length}</Text>
        </View>
      ) : undefined}>
        {!!me.data?.name && <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 13, color: P.ink2 }}>{[me.data.name, me.data.surname].filter(Boolean).join(' ')}</Text>}
        <Text numberOfLines={1} accessibilityRole="header" style={{ fontFamily: TF.bodySemi, fontSize: 16, color: P.ink }}>{t('Yutuqlar')}</Text>
      </Header>

      {loading ? (
        <View style={{ padding: 22, gap: 12 }}>
          <Skeleton h={154} r={26} />
          <Skeleton w="40%" h={22} style={{ marginTop: 8 }} />
          {[0, 1, 2].map((r) => <View key={r} style={{ flexDirection: 'row', gap: 8 }}>{[0, 1, 2].map((i) => <View key={i} style={{ flex: 1 }}><Skeleton h={102} r={22} /></View>)}</View>)}
        </View>
      ) : failed ? <Status error={failed.error} onRetry={refetch} style={{ marginTop: 60 }} /> : (<>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 14, paddingBottom: 200 + ins.bottom }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={all.some((q) => q.isRefetching)} onRefresh={refetch} tintColor={P.coffee} colors={[P.coffee]} />}
        >
          <Animated.View entering={FadeInDown.duration(280)} style={{ borderRadius: 26, overflow: 'hidden', padding: 20, gap: 16, boxShadow: '0 24px 40px -26px rgba(46,33,26,.7)' }}>
            <Fill color={G.premium} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <DayRing from={0} to={Math.max(0.4, k * 24)} size={70} stroke={5}>
                <Text style={{ fontFamily: TF.display, fontSize: 25, lineHeight: 28, color: P.onDark }}>{a.level}</Text>
                <Text style={{ fontFamily: TF.bodyBold, fontSize: 8, letterSpacing: 0.2, color: P.onDark2 }}>{t('DARAJA')}</Text>
              </DayRing>
              <View style={{ flex: 1 }}>
                <FitText style={{ fontFamily: TF.display, fontSize: 29, lineHeight: 34, letterSpacing: -1.2, color: P.onDark }}>{t(a.name)}</FitText>
                <Text numberOfLines={2} style={{ fontFamily: TF.displayMed, fontSize: 14.5, lineHeight: 21, color: P.latte }}>{sum}</Text>
              </View>
            </View>
            <View style={{ gap: 9 }}>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(247,242,234,.16)', overflow: 'hidden' }}>
                <View style={{ backgroundColor: P.latte, width: `${Math.max(2, Math.round(k * 100))}%`, height: 8, borderRadius: 4 }} />
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                <Text numberOfLines={1} style={{ flexShrink: 0, fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: P.latte }}>{a.next ? `${a.xp} / ${a.next.at}` : a.xp} XP</Text>
                <Text numberOfLines={2} style={{ flexShrink: 1, textAlign: 'right', fontFamily: TF.body, fontSize: 12, lineHeight: 16, color: P.onDark2 }}>
                  {a.next ? (<>{t('{n}-daraja', { n: a.next.level })} · <Text style={{ fontFamily: TF.bodyBold, color: P.onDark }}>{t(a.next.name)}</Text> — {t('yana {n}', { n: a.next.at - a.xp })}</>) : t('Eng yuqori daraja')}
                </Text>
              </View>
            </View>
          </Animated.View>

          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 20, marginBottom: 12 }}>
            <Text accessibilityRole="header" style={{ fontFamily: TF.display, fontSize: 20, lineHeight: 24, letterSpacing: -0.7, color: P.ink }}>
              {n1}{n2}
            </Text>
            <Text style={{ fontFamily: TF.body, fontSize: 13, color: P.meta }}>{t('bosing — tafsilot')}</Text>
          </View>
          {[0, 1, 2].map((r) => (
            <View key={r} style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              {a.badges.slice(r * 3, r * 3 + 3).map((b) => {
                const on = b.id === sel.id;
                return (
                  <Tap key={b.id} onPress={() => setPicked(b.id)} selected={on} label={`${t(b.name)}, ${b.got ? t('Olingan') : `${b.have} / ${b.need}`}`}
                    style={{ flex: 1, height: 102, borderRadius: 22, alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 5, backgroundColor: b.got ? P.white : 'transparent', borderWidth: on ? 2 : 1, borderColor: on ? P.ink : b.got ? P.hairline : P.line }}>
                    <Flip on={on}><Emblem b={b} size={50} /></Flip>
                    <Text numberOfLines={2} style={{ textAlign: 'center', fontFamily: TF.bodySemi, fontSize: 12, lineHeight: 15, color: b.got ? P.ink : P.meta }}>{t(b.name)}</Text>
                  </Tap>
                );
              })}
            </View>
          ))}

          {goals.length > 0 && (<>
            <Text accessibilityRole="header" style={{ marginTop: 22, marginBottom: 12, fontFamily: TF.display, fontSize: 20, lineHeight: 24, letterSpacing: -0.7, color: P.ink }}>{t('Eng yaqin nishonlar')}</Text>
            <View style={{ gap: 10 }}>
              {goals.map(({ b, d }, i) => {
                const w = d && doorWords(d, t);
                return (
                  <Animated.View key={b.id} entering={FadeInDown.delay(i * 60).duration(260)}>
                    <Tap onPress={() => (w ? router.push(w.href) : router.navigate('/catalog'))} label={`${t(b.name)}: ${w ? w.big : t('Eshiklarni koʻrish')}`} scale={0.985}
                      style={{ minHeight: 84, borderRadius: 24, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: GOAL[i % GOAL.length] }}>
                      {d ? <Thumb door={d} size={56} /> : <Emblem b={b} size={56} />}
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text numberOfLines={1} style={{ fontFamily: TF.displaySemi, fontSize: 18, letterSpacing: -0.4, color: P.ink }}>{t(b.name)}</Text>
                        <Text numberOfLines={2} style={{ fontFamily: TF.body, fontSize: 13, lineHeight: 17, color: '#4A2F1B' }}>{w ? t('Yordam beradi: {w}', { w: w.big }) : t(b.desc)}</Text>
                      </View>
                      <Text style={{ fontFamily: TF.bodySemi, fontVariant: ['tabular-nums'], fontSize: 13, color: P.ink }}>{b.need > 1 ? `${b.have} / ${b.need}` : `+${b.xp} XP`}</Text>
                    </Tap>
                  </Animated.View>
                );
              })}
            </View>
          </>)}
        </ScrollView>

        <Animated.View key={sel.id} entering={FadeInUp.duration(200)} style={{ position: 'absolute', left: 22, right: 22, bottom: Math.max(ins.bottom, 12) + 12, borderRadius: 28, backgroundColor: P.white, padding: 16, flexDirection: 'row', gap: 14, borderWidth: 1, borderColor: P.hairline, boxShadow: '0 24px 40px -22px rgba(46,33,26,.45)' }}>
          <Emblem b={sel} size={60} />
          <View style={{ flex: 1, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <Text numberOfLines={2} style={{ flex: 1, fontFamily: TF.display, fontSize: 20, lineHeight: 25, letterSpacing: -0.7, color: P.ink }}>{t(sel.name)}</Text>
              <View style={{ height: 24, paddingHorizontal: 10, borderRadius: 12, backgroundColor: P.linen, justifyContent: 'center' }}>
                <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.walnut }}>+{sel.xp} XP</Text>
              </View>
            </View>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.coffee }}>
              {sel.got ? (at ? t('Olingan · {d}', { d: `${at.d}-${t(MONTHS[at.m])}` }) : t('Olingan')) : t('Yoʻlda · {a} / {b}', { a: sel.have, b: sel.need })}
            </Text>
            <Text style={{ fontFamily: TF.body, fontSize: 13, lineHeight: 18, color: P.ink2 }}>{t(sel.desc)}</Text>
            {!sel.got && (
              <View style={{ height: 6, borderRadius: 3, marginTop: 5, backgroundColor: P.linen, overflow: 'hidden' }}>
                <View style={{ width: `${(sel.have / sel.need) * 100}%`, height: 6, borderRadius: 3, backgroundColor: P.terra }} />
              </View>
            )}
          </View>
        </Animated.View>
      </>)}
    </View>
  );
}
