import { useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useQueryClient } from '@tanstack/react-query';
import { Door } from '@/components/Door';
import { Linear, LightCone } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { IconBtn, Press, Section, Skeleton } from '@/components/kit';
import { Status, tap } from '@/components/ui';
import { EnvelopeRow, JourneyCard, JourneyTip, NewDoors, Stats, TicketRow, dayKicker, journeyLetters } from '@/components/home/parts';
import { AMBER, C, F, GREEN, R } from '@/theme';
import { useT } from '@/i18n';
import { fmt, greeting, mln } from '@/lib/format';
import { K, useDoors, useLetters, useMe, useTickets, unopened } from '@/lib/queries';
import { useUI } from '@/store/ui';
import { usePrefs } from '@/store/session';
import { useFrame } from '@/lib/frame';

const DOOR_H = 210;
const PAD = 22;
const GAP = 8;
/** roman numeral row above each door (Door: 13px Cinzel + 10px gap) */
const ROMAN_H = 27;

/** Seconds left until an ISO deadline, ticking every second. */
function useCountdown(iso: string | null | undefined) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!iso) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [iso]);
  return iso ? Math.max(0, (new Date(iso).getTime() - now) / 1000) : 0;
}

const p2 = (n: number) => String(n).padStart(2, '0');

/** Screen 10 · "Bugun" — design-ref/screens.html L77 */
export default function Home() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const { width: W } = useFrame();
  const { homeMode: mode, homeIdx, setHome } = useUI();
  const lang = usePrefs((st) => st.lang);
  const prem = mode === 'premium';
  const theme = prem ? AMBER : GREEN;

  const me = useMe();
  const doors = useDoors({ type: mode });
  const fresh = useDoors({ sort: 'new' });
  const letters = useLetters();
  const tickets = useTickets();
  const [refreshing, setRefreshing] = useState(false);

  const items = doors.data ?? [];
  const hi = Math.min(homeIdx, Math.max(0, items.length - 1));
  const it = items[hi];
  const left = useCountdown(prem ? it?.deadline : null);

  const n = Math.max(items.length, 5);
  const doorW = (W - PAD * 2 - GAP * (n - 1)) / n;

  const envelope = unopened(letters.data);
  const activeTicket = useMemo(() => (tickets.data ?? []).find((x) => x.status === 'active'), [tickets.data]);
  const journey = useMemo(() => journeyLetters(letters.data).filter((l) => l.id !== envelope?.id).slice(0, 3), [letters.data, envelope]);
  const newDoors = useMemo(() => (fresh.data ?? []).slice(0, 8), [fresh.data]);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([
      me.refetch(), doors.refetch(), fresh.refetch(), letters.refetch(), tickets.refetch(),
      qc.invalidateQueries({ queryKey: K.savedIds }),
    ]).catch(() => {});
    setRefreshing(false);
  };

  // countdown: "4k 21:42" for days away, "06:42:18" on the last day
  const d = Math.floor(left / 86400);
  const h = Math.floor((left % 86400) / 3600), m = Math.floor((left % 3600) / 60), s = Math.floor(left % 60);
  const countdown = !it?.deadline ? it?.dateLabel ?? '' : left <= 0 ? t('Qabul yopildi') : d > 0 ? `${t('{d}k', { d })} ${p2(h)}:${p2(m)}` : `${p2(h)}:${p2(m)}:${p2(s)}`;

  const F0 = it && (prem
    ? {
      kick: t('PREMIUM · {p} · {n} XAT', { p: it.prof, n: it.letters }), kc: C.amber, meta: `${it.master} · ${it.dateLabel} · ${mln(it.amount)}`,
      icon: 'hourglass', lText: countdown, lc: C.amberSoft, ring: 'rgba(228,182,115,.4)',
      cta: t('TAQILLATISH'), kind: 'amber' as const, go: () => router.push(`/exp/${it.id}`),
    }
    : {
      kick: t('ISH KUNI · {p} · {n} OʻRIN', { p: it.prof, n: it.free }), kc: C.greenSoft, meta: `${it.master} · ${it.dateLabel} · +${fmt(it.amount)} soʻm`,
      icon: 'users', lText: t('{a} / {b} boʻsh', { a: it.free, b: it.total }), lc: C.greenPale, ring: 'rgba(108,192,147,.45)',
      cta: it.free > 0 ? t('YOZILISH') : t('BATAFSIL'), kind: 'green' as const, go: () => router.push(`/job/${it.id}`),
    });

  const name = me.data?.name || '';
  const unread = me.data?.unreadNotif ?? 0;
  const lettersN = letters.data?.length ?? 0;
  const shifts = (tickets.data ?? []).filter((x) => x.kind === 'job' && x.status !== 'cancelled').length;
  const saved = me.data?.savedCount ?? 0;
  // floor line sits just under the doors (prototype: 54% of the screen)
  const floorY = ins.top + 8 + 58 + 14 + 46 + 20 + ROMAN_H + DOOR_H + 10;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: ins.top + 8, paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.amber} colors={[C.amber]} progressBackgroundColor={C.surface} progressViewOffset={ins.top} />}
      >
        {/* room: wall above the floor line, floor below fading into the page */}
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: floorY }}>
          <Linear stops={[['#0c0a09', 0], ['#15100c', 1]]} />
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: floorY, height: 420 }}>
          <Linear stops={[['#090706', 0], ['#0f0b09', 1]]} />
        </View>

        {/* header */}
        <View style={{ paddingHorizontal: PAD, height: 58, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.amber }}>{dayKicker(lang)}</Text>
            <Text style={{ fontFamily: F.serif, fontSize: 28, lineHeight: 31, color: C.ink }} numberOfLines={1}>
              {t(greeting())}{name ? `, ${name}` : ''}
            </Text>
          </View>
          <IconBtn icon="search" onPress={() => router.push('/results')} label={t('Qidiruv')} />
          <IconBtn icon="bell" onPress={() => router.push('/notifications')} badge={unread || undefined} label={t('Bildirishnomalar')} />
        </View>

        {/* mode switch */}
        <View style={{
          marginTop: 14, marginHorizontal: PAD, height: 46, flexDirection: 'row', padding: 3, borderRadius: R.md, borderWidth: 1,
          borderColor: prem ? C.amberRing : 'rgba(108,192,147,.35)', backgroundColor: 'rgba(12,10,9,.6)',
        }}>
          {(['premium', 'job'] as const).map((k) => {
            const on = mode === k, gr = k === 'job';
            return (
              <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: on }}
                onPress={() => { if (!on) { tap(); setHome({ homeMode: k, homeIdx: 0 }); } }}
                style={{ flex: 1, borderRadius: R.md - 3, alignItems: 'center', justifyContent: 'center', gap: 1, backgroundColor: on ? (gr ? C.green : C.amber) : 'transparent' }}>
                <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.1, color: on ? (gr ? C.onGreen : C.onAmber) : (gr ? C.greenSoft : C.amber) }}>
                  {t(gr ? 'ISH KUNI' : 'PREMIUM')}
                </Text>
                <Text style={{ fontFamily: F.sans, fontSize: 10, color: on ? (gr ? C.onGreen : C.onAmber) : C.muted }}>
                  {t(gr ? 'sizga toʻlanadi' : 'siz toʻlaysiz')}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* doors */}
        <View style={{ marginTop: 20, paddingHorizontal: PAD, flexDirection: 'row', gap: GAP, height: ROMAN_H + DOOR_H }}>
          {doors.isLoading ? (
            Array.from({ length: 5 }, (_, i) => (
              <View key={i} style={{ width: doorW, paddingTop: ROMAN_H }}>
                <Skeleton w={doorW} h={DOOR_H} r={0} style={{ borderTopLeftRadius: prem ? 40 : 0, borderTopRightRadius: prem ? 40 : 0 }} />
              </View>
            ))
          ) : doors.error && !doors.data ? (
            <Status error={doors.error} onRetry={() => doors.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
          ) : items.map((dr, i) => (
            <Door
              key={dr.id}
              open={i === hi}
              theme={theme}
              width={doorW}
              height={DOOR_H}
              radius={prem ? 40 : 0}
              roman={dr.roman}
              knobTop={118}
              onPress={() => { if (i !== hi) { tap(); setHome({ homeIdx: i }); } }}
            />
          ))}
        </View>
        {!!it && (
          <LightCone
            width={250}
            height={170}
            topL={PAD}
            topR={PAD + doorW}
            color={prem ? 'rgba(255,214,150,.42)' : 'rgba(150,230,180,.28)'}
            style={{ left: hi * (doorW + GAP), top: floorY }}
          />
        )}

        {/* focused door */}
        {F0 ? (
          <Animated.View key={it.id} entering={FadeIn.duration(260)}>
            <View style={{ paddingTop: 24, paddingHorizontal: PAD, gap: 7 }}>
              <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: F0.kc }} numberOfLines={1}>{F0.kick}</Text>
              <Text style={{ fontFamily: F.serif, fontSize: 29, lineHeight: 32, color: C.ink }} numberOfLines={2}>{it.title}</Text>
              <Text style={{ fontFamily: F.sans, fontSize: 13, color: C.muted }} numberOfLines={1}>{F0.meta}</Text>
            </View>
            <View style={{ marginTop: 16, marginHorizontal: PAD, flexDirection: 'row', gap: 10 }}>
              <View style={{
                flex: 1, height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: R.xs,
                borderWidth: 1, borderColor: F0.ring, backgroundColor: 'rgba(12,10,9,.55)',
              }}>
                <Icon name={F0.icon} size={15} color={F0.kc} />
                <Text numberOfLines={1} style={{ fontFamily: F.serifMedium, fontSize: 20, color: F0.lc, fontVariant: ['tabular-nums'] }}>{F0.lText}</Text>
              </View>
              <Press onPress={F0.go} scale={0.97} accessibilityLabel={F0.cta}
                style={{ flex: 1.3, height: 54, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', borderRadius: R.xs, overflow: 'hidden' }}>
                <Linear stops={F0.kind === 'amber' ? [['#ecc68a', 0], ['#d9a75f', 1]] : [['#258a55', 0], ['#1a6a40', 1]]} />
                <Text style={{ fontFamily: F.sansBold, fontSize: 11.5, letterSpacing: 2.2, color: F0.kind === 'amber' ? C.onAmber : C.onGreen }}>{F0.cta}</Text>
                <Icon name="arrow-right" size={14} color={F0.kind === 'amber' ? C.onAmber : C.onGreen} />
              </Press>
            </View>
          </Animated.View>
        ) : doors.isLoading ? (
          <View style={{ paddingTop: 24, paddingHorizontal: PAD, gap: 10 }}>
            <Skeleton w="55%" h={10} />
            <Skeleton w="85%" h={26} />
            <Skeleton w="70%" h={12} />
            <Skeleton w="100%" h={54} r={2} style={{ marginTop: 6 }} />
          </View>
        ) : null}

        {/* letters & tickets that need attention */}
        {(envelope || activeTicket) && (
          <View style={{ marginTop: 18, gap: 10 }}>
            {envelope && <EnvelopeRow letter={envelope} />}
            {activeTicket && <TicketRow ticket={activeTicket} />}
          </View>
        )}

        {/* your journey */}
        {letters.data && (
          <View style={{ marginTop: 30, gap: 12 }}>
            <Section title={t('SIZNING YOʻLINGIZ')} action={journey.length ? t('Barchasi') : undefined} onAction={() => router.navigate('/mail')} />
            {journey.length
              ? journey.map((l, i) => <JourneyCard key={l.id} letter={l} index={i} />)
              : !envelope && <JourneyTip door={prem ? it : undefined} />}
          </View>
        )}

        {/* new doors */}
        {(fresh.isLoading || newDoors.length > 0) && (
          <View style={{ marginTop: 30, gap: 14 }}>
            <Section title={t('YANGI ESHIKLAR')} action={t('Katalog')} onAction={() => router.navigate('/catalog')} />
            <NewDoors doors={newDoors} loading={fresh.isLoading} />
          </View>
        )}

        {/* stats */}
        {me.data && (
          <View style={{ marginTop: 30, gap: 14 }}>
            <Section title={t('SIZ VA BIRKUN')} />
            <Stats items={[
              { icon: 'mail', n: lettersN, label: t('XATLAR'), onPress: () => router.navigate('/mail') },
              { icon: 'ticket', n: shifts, label: t('ISH KUNLARI'), tone: 'green', onPress: () => router.navigate('/ticket') },
              { icon: 'bookmark', n: saved, label: t('SAQLANGAN'), onPress: () => router.push('/saved') },
            ]} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}
