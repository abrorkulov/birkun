import { useRef, useState } from 'react';
import { Image, RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useIsFocused } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useQueryClient } from '@tanstack/react-query';
import { IconBtn, Segmented, Skeleton, Status, Tap } from '@/components/v3';
import { Poster } from '@/components/v3/disc/Disc';
import { marked } from '@/components/v3/auth/words';
import { PAD } from '@/components/v3/discover/parts';
import { dayLong } from '@/components/v3/discover/dates';
import { Envelope, ForYou, Head, NextDay, Question, Soon, Ways } from '@/components/v3/home/sections';
import { Sky } from '@/components/v3/home/Sky';
import { Spin } from '@/components/v3/home/Spin';
import { toCatalog } from '@/components/v3/work/helpers';
import { useT } from '@/i18n';
import { initials } from '@/lib/format';
import { useFrame } from '@/lib/frame';
import { K, unopened, useDoors, useLetters, useMe, useTickets } from '@/lib/queries';
import type { Door, Letter, Ticket } from '@/lib/types';
import { usePrefs } from '@/store/session';
import { useUI } from '@/store/ui';
import { P, TF } from '@/theme/v3';

/** Bugun — the sky of this hour, what is yours, the open doors, and a few ways to be tempted. */
export default function Home() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const { width: W } = useFrame();
  const lang = usePrefs((s) => s.lang);
  const { homeMode: mode, homeIdx, setHome } = useUI();
  const prem = mode === 'premium';

  const me = useMe();
  const doors = useDoors({ type: mode });
  const all = useDoors();
  const letters = useLetters();
  const tickets = useTickets();
  const [refreshing, setRefreshing] = useState(false);

  const items = doors.data ?? [];
  const hi = Math.min(homeIdx, Math.max(0, items.length - 1));
  const envelope = unopened(letters.data);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([me.refetch(), doors.refetch(), all.refetch(), letters.refetch(), tickets.refetch(), qc.invalidateQueries({ queryKey: K.savedIds })]).catch(() => {});
    setRefreshing(false);
  };

  const name = me.data?.name || '';
  const head = marked(t('Bugun *kim* boʻlasiz?'));
  const cardW = Math.min(W - PAD * 2 - 26, 340);
  const cardH = Math.round(cardW * 1.27);
  const open = all.data ?? NONE;
  const mail = letters.data ?? NO_LETTERS;

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 124 + ins.bottom }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={P.coffee} colors={[P.coffee]} progressViewOffset={ins.top} />}
      >
        <Sky width={W} top={ins.top + 10} doors={open} title={[head.a, head.i, head.b].filter(Boolean).join(' ')}>
          {(ink) => (
            <View style={{ paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Tap onPress={() => router.navigate('/profile')} label={t('Profil')} scale={0.94}
                style={{ width: 46, height: 46, borderRadius: 23, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: P.latte }}>
                {me.data?.avatar
                  ? <Image source={{ uri: me.data.avatar }} style={{ width: 46, height: 46 }} />
                  : <Text style={{ fontFamily: TF.bodyBold, fontSize: 15, color: P.ink }}>{initials(name || 'B K')}</Text>}
              </Tap>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 13, color: ink, opacity: 0.85 }}>{dayLong(lang)}</Text>
                <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 16, color: ink }}>{name ? t('Salom, {n}', { n: name }) : t('Salom!')}</Text>
              </View>
              <IconBtn icon="search" onPress={() => router.push('/results')} label={t('Qidiruv')} />
              <IconBtn icon="bell" onPress={() => router.push('/notifications')} badge={me.data?.unreadNotif || undefined} label={t('Bildirishnomalar')} />
            </View>
          )}
        </Sky>

        {/* what is yours comes first */}
        <View style={{ gap: 10, marginTop: 14 }}>
          {envelope && <Envelope l={envelope} />}
          <NextDay tickets={tickets.data ?? NO_TICKETS} width={W} />
        </View>

        <Head title={t('Ochiq eshiklar')} action={t('Hammasi')} onAction={() => toCatalog(prem ? 1 : 2)} style={{ marginTop: 28 }} />
        <Segmented compact style={{ alignSelf: 'flex-start', marginLeft: PAD }}
          items={prem ? [t('Premium · siz toʻlaysiz'), t('Ish kuni')] : [t('Premium'), t('Ish kuni · sizga toʻlanadi')]}
          value={prem ? 0 : 1}
          onChange={(i) => setHome({ homeMode: i ? 'job' : 'premium', homeIdx: 0 })} />

        <View style={{ marginTop: 14, minHeight: cardH }}>
          {doors.isLoading ? (
            <Skeleton w={cardW} h={cardH} r={28} style={{ marginLeft: PAD }} />
          ) : doors.error && !doors.data ? (
            <Status error={doors.error} onRetry={() => doors.refetch()} />
          ) : items.length ? (
            <Carousel key={mode} items={items} start={hi} width={cardW} height={cardH} onIdx={(i) => setHome({ homeIdx: i })} />
          ) : (
            <View style={{ marginHorizontal: PAD, height: cardH, borderRadius: 28, backgroundColor: P.linen, justifyContent: 'flex-end', padding: 24, gap: 8 }}>
              <Text style={{ fontFamily: TF.display, fontSize: 26, letterSpacing: -0.7, color: P.ink }}>{t('Hozircha eshik yoʻq')}</Text>
              <Text style={{ fontFamily: TF.body, fontSize: 15, color: P.ink2 }}>{t('Yangi eshiklar har hafta ochiladi')}</Text>
            </View>
          )}
        </View>

        <View style={{ height: 30 }} />
        <Spin doors={open} width={W} />
        <ForYou doors={open} me={me.data} />
        <Soon doors={open} letters={mail} />
        <Question doors={open} letters={mail} />
        <Ways doors={open} width={W} />
      </ScrollView>
    </View>
  );
}

const NONE: Door[] = [];
const NO_LETTERS: Letter[] = [];
const NO_TICKETS: Ticket[] = [];

const GAP = 12;

/** Posters side by side; the drawn object on each one rolls as you swipe, and the front one is alive. */
function Carousel({ items, start, width, height, onIdx }: { items: Door[]; start: number; width: number; height: number; onIdx: (i: number) => void }) {
  const focused = useIsFocused();
  const [front, setFront] = useState(start);
  const step = width + GAP;
  const x = useSharedValue(start);
  const last = useSharedValue(start);
  const ref = useRef<Animated.ScrollView>(null);
  const placed = useRef(false);
  const onScroll = useAnimatedScrollHandler((e) => {
    x.set(e.contentOffset.x / step);
    const i = Math.max(0, Math.min(items.length - 1, Math.round(e.contentOffset.x / step)));
    if (i !== last.get()) { last.set(i); scheduleOnRN(setFront, i); scheduleOnRN(onIdx, i); }
  });
  return (
    <Animated.ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} snapToInterval={step} decelerationRate="fast" scrollEventThrottle={16} onScroll={onScroll}
      onContentSizeChange={() => { if (!placed.current) { placed.current = true; if (start) ref.current?.scrollTo({ x: start * step, animated: false }); } }}
      contentContainerStyle={{ paddingHorizontal: PAD, gap: GAP }}>
      {items.map((d, i) => <Poster key={d.id} door={d} width={width} height={height} x={x} i={i} live={focused && i === front} />)}
    </Animated.ScrollView>
  );
}
