import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Image, RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useIsFocused } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useQueryClient } from '@tanstack/react-query';
import { Icon, type IconName } from '@/components/Icon';
import { IconBtn, Pill, Segmented, Skeleton, Status, Tap, Title } from '@/components/v3';
import { Poster, Thumb } from '@/components/v3/disc/Disc';
import { dayText, marked } from '@/components/v3/auth/words';
import { PAD, doorWords } from '@/components/v3/discover/parts';
import { dayLong } from '@/components/v3/discover/dates';
import { useT } from '@/i18n';
import { initials } from '@/lib/format';
import { useFrame } from '@/lib/frame';
import { K, unopened, useDoors, useLetters, useMe, useTickets } from '@/lib/queries';
import type { Door } from '@/lib/types';
import { usePrefs } from '@/store/session';
import { useUI } from '@/store/ui';
import { P, TF } from '@/theme/v3';

/** Bugun — "who will you be today": a carousel of posters, one per door of the chosen kind. */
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
  const letters = useLetters();
  const tickets = useTickets();
  const [refreshing, setRefreshing] = useState(false);

  const items = doors.data ?? [];
  const hi = Math.min(homeIdx, Math.max(0, items.length - 1));
  const envelope = unopened(letters.data);
  const active = useMemo(() => (tickets.data ?? []).find((x) => x.status === 'active'), [tickets.data]);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([me.refetch(), doors.refetch(), letters.refetch(), tickets.refetch(), qc.invalidateQueries({ queryKey: K.savedIds })]).catch(() => {});
    setRefreshing(false);
  };

  const name = me.data?.name || '';
  const head = marked(t('Bugun *kim* boʻlasiz?'));
  const cardW = Math.min(W - PAD * 2 - 26, 340);
  const cardH = Math.round(cardW * 1.27);

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: ins.top + 10, paddingBottom: 110 + ins.bottom }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={P.coffee} colors={[P.coffee]} progressViewOffset={ins.top} />}
      >
        {/* greeting */}
        <View style={{ paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Tap onPress={() => router.navigate('/profile')} label={t('Profil')} scale={0.94}
            style={{ width: 46, height: 46, borderRadius: 23, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: P.latte }}>
            {me.data?.avatar
              ? <Image source={{ uri: me.data.avatar }} style={{ width: 46, height: 46 }} />
              : <Text style={{ fontFamily: TF.bodyBold, fontSize: 15, color: P.ink }}>{initials(name || 'B K')}</Text>}
          </Tap>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 13, color: P.meta }}>{dayLong(lang)}</Text>
            <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 16, color: P.ink }}>{name ? t('Salom, {n}', { n: name }) : t('Salom!')}</Text>
          </View>
          <IconBtn icon="search" onPress={() => router.push('/results')} label={t('Qidiruv')} />
          <IconBtn icon="bell" onPress={() => router.push('/notifications')} badge={me.data?.unreadNotif || undefined} label={t('Bildirishnomalar')} />
        </View>

        <Title a={head.a} i={head.i} b={head.b} size={40} style={{ marginTop: 22, paddingHorizontal: PAD }} />

        <Segmented compact style={{ alignSelf: 'flex-start', marginTop: 18, marginLeft: PAD }}
          items={prem ? [t('Premium · siz toʻlaysiz'), t('Ish kuni')] : [t('Premium'), t('Ish kuni · sizga toʻlanadi')]}
          value={prem ? 0 : 1}
          onChange={(i) => setHome({ homeMode: i ? 'job' : 'premium', homeIdx: 0 })} />

        <View style={{ marginTop: 18, minHeight: cardH }}>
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

        {/* what needs you now, then other ways to look */}
        <View style={{ marginTop: 20, marginHorizontal: PAD, borderTopWidth: 1, borderTopColor: P.line }}>
          {envelope && (
            <Row left={<Thumb door={envelope.door} size={44} />} fresh title={t('{m} javob yubordi', { m: envelope.door.masterShort.split(' ')[0] || envelope.door.prof })}
              text={t('Ochish uchun bosing — kartani aylantiring')} onPress={() => router.push(`/reply/${envelope.id}`)} />
          )}
          {active && (
            <Row left={<Thumb door={active.door} size={44} />} title={t('Chiptangiz tayyor')} text={`${doorWords(active.door, t).big} · ${dayText(active.dateLabel, t)} · ${active.time}`}
              onPress={() => router.push(active.kind === 'premium' ? `/pticket/${active.id}` : `/jticket/${active.id}`)} />
          )}
          <Row left={<Glyph name="map" />} title={t('Xaritada')} text={t('Toshkentdagi eshiklar')} onPress={() => router.push('/map')} />
          <Row left={<Glyph name="calendar" />} title={t('Taqvim')} text={t('Kunlar boʻyicha')} onPress={() => router.push('/calendar')} />
        </View>
      </ScrollView>
    </View>
  );
}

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

const Glyph = ({ name }: { name: IconName }) => <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name={name} size={23} color={P.ink} /></View>;

function Row({ left, title, text, onPress, fresh }: { left: ReactNode; title: string; text: string; onPress: () => void; fresh?: boolean }) {
  const t = useT();
  return (
    <Tap onPress={onPress} label={title} scale={0.985} style={{ minHeight: 72, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: P.line, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      {left}
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 16, color: P.ink }}>{title}</Text>
        <Text numberOfLines={2} style={{ fontFamily: TF.body, fontSize: 14, lineHeight: 19, color: P.ink2 }}>{text}</Text>
      </View>
      {fresh ? <Pill label={t('Yangi')} tone="terra" /> : <Icon name="chevron-right" size={18} color={P.meta} />}
    </Tap>
  );
}
