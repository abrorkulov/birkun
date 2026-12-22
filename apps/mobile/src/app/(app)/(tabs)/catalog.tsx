import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useStill } from '@/lib/motion';
import { useQueryClient } from '@tanstack/react-query';
import { Icon } from '@/components/Icon';
import { Backdrop } from '@/components/v3/Backdrop';
import { Chip, Empty, IconBtn, Skeleton, Status, Tap, Title } from '@/components/v3';
import { discOf, GROUND } from '@/components/v3/disc/art';
import { Disc, Strip } from '@/components/v3/disc/Disc';
import { useOpenDoor } from '@/components/v3/disc/Flight';
import { dayText } from '@/components/v3/auth/words';
import { CATS, inCat, interleave } from '@/lib/search';
import { Count, Heart, PAD, doorWords, fitSize, priceShort } from '@/components/v3/discover/parts';
import { useFilterTotal } from '@/components/v3/discover/store';
import { useT } from '@/i18n';
import { useFrame } from '@/lib/frame';
import { K, useDoors, useSavedIds } from '@/lib/queries';
import type { Door } from '@/lib/types';
import { useUI } from '@/store/ui';
import { P, TF } from '@/theme/v3';

const GAP = 12;

/** Kashf — the catalog: search, kinds, the door of the week and a two-column wall of tiles. */
export default function Catalog() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const { width: W } = useFrame();
  const { cat, setCat } = useUI();
  const doors = useDoors();
  const saved = useSavedIds();
  const nFilters = useFilterTotal();
  const [refreshing, setRefreshing] = useState(false);

  const all = useMemo(() => interleave(doors.data ?? []), [doors.data]);
  const list = all.filter((d) => inCat(d, cat));
  const week = useMemo(() => [...list].filter((d) => d.type === 'premium').sort((a, b) => b.letters - a.letters)[0], [list]);
  const rest = list.filter((d) => d.id !== week?.id);
  const still = useStill();
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { if (!still) y.set(e.contentOffset.y); });
  const colW = (W - PAD * 2 - GAP) / 2;

  const cols = [rest.filter((_, i) => i % 2 === 0), rest.filter((_, i) => i % 2 === 1)];

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([doors.refetch(), qc.invalidateQueries({ queryKey: K.savedIds })]).catch(() => {});
    setRefreshing(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <Backdrop kind="city" />
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[1]}
        contentContainerStyle={{ paddingTop: ins.top + 14, paddingBottom: 110 + ins.bottom }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={P.coffee} colors={[P.coffee]} progressViewOffset={ins.top} />}
      >
        <View style={{ paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Title a={t('Kashf')} size={36} style={{ flex: 1 }} />
          <IconBtn icon="map" label={t('Xarita')} onPress={() => router.push('/map')} />
          <IconBtn icon="calendar" label={t('Taqvim')} onPress={() => router.push('/calendar')} />
          <IconBtn icon="heart" label={t('Saqlanganlar')} badge={saved.data?.length || undefined} onPress={() => router.push('/saved')} />
        </View>

        {/* search + kinds (sticky) */}
        <View style={{ backgroundColor: P.bone, paddingTop: 16, paddingBottom: 12, gap: 12 }}>
          <View style={{ marginHorizontal: PAD, height: 54, borderRadius: 27, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}`, flexDirection: 'row', alignItems: 'center', paddingLeft: 18, paddingRight: 6, gap: 10 }}>
            <Tap onPress={() => router.push('/results')} label={t('Qidiruv')} scale={0.99} style={{ flex: 1, height: 54, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name="search" size={18} color={P.ink2} />
              <Text numberOfLines={1} style={{ flex: 1, fontFamily: TF.body, fontSize: 15, color: P.meta }}>{t('Kim boʻlib koʻrmoqchisiz?')}</Text>
            </Tap>
            <Tap onPress={() => router.push('/filters')} label={t('Filtr')} scale={0.9}
              style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: P.ink, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="sliders-horizontal" size={17} color={P.onDark} />
              <Count n={nFilters} />
            </Tap>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: PAD, gap: 8 }}>
            {CATS.map((c, i) => <Chip key={c} label={t(c)} on={cat === i} onPress={() => setCat(i)} />)}
          </ScrollView>
        </View>

        {doors.isLoading ? (
          <View style={{ padding: PAD, gap: GAP }}>
            <Skeleton h={150} r={30} />
            <View style={{ flexDirection: 'row', gap: GAP }}>
              <Skeleton w={colW} h={232} r={24} />
              <Skeleton w={colW} h={198} r={24} />
            </View>
          </View>
        ) : doors.error && !doors.data ? (
          <Status error={doors.error} onRetry={() => doors.refetch()} />
        ) : !list.length ? (
          <Empty scene="search" title={t('Bu yerda hozircha boʻsh')} text={t('Boshqa yoʻnalishni tanlang yoki qidiruvdan foydalaning')}
            action={t('Barchasi')} onAction={() => setCat(0)} />
        ) : (
          <View style={{ paddingHorizontal: PAD, paddingTop: 4, gap: GAP }}>
            {week && <Strip door={week} width={W - PAD * 2} height={176} note={t('Hafta eshigi · {n} xat', { n: week.letters })} />}
            <View style={{ flexDirection: 'row', gap: GAP, alignItems: 'flex-start' }}>
              {cols.map((c, k) => (
                <View key={k} style={{ flex: 1, gap: GAP }}>
                  {c.map((d, i) => <TileCard key={d.id} d={d} w={colW} i={i * 2 + k} y={y} />)}
                </View>
              ))}
            </View>
          </View>
        )}
      </Animated.ScrollView>
    </View>
  );
}

/** A door in the wall. All the discs turn together while the page scrolls, left column one way, right column the other. */
function TileCard({ d, w, i, y }: { d: Door; w: number; i: number; y: SharedValue<number> }) {
  const t = useT();
  const kind = discOf(d.icon);
  const g = GROUND[kind];
  const words = doorWords(d, t);
  const meta = d.type === 'premium' ? t('{n} xat', { n: d.letters }) : d.free > 0 ? t('{n} oʻrin', { n: d.free }) : t('Joy qolmadi');
  const D = w * 0.94;
  const { ref, open } = useOpenDoor(d, { x: w * 0.2, y: -w * 0.2, size: D });
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${y.get() * (i % 2 ? -0.22 : 0.22)}deg` }] }));
  return (
    <Animated.View entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(260)}>
      <View ref={ref} collapsable={false}>
      <Tap onPress={open} label={`${words.big} ${words.small}`} scale={0.97} style={{ height: w * 0.76 + 98, borderRadius: 24, overflow: 'hidden', backgroundColor: g.bg, justifyContent: 'flex-end', padding: 14 }}>
        <Animated.View style={[{ position: 'absolute', right: -w * 0.14, top: -w * 0.2 }, turn]}><Disc kind={kind} size={D} /></Animated.View>
        <Text numberOfLines={1} style={{ fontFamily: TF.display, fontSize: fitSize(words.big, w - 28, 25), letterSpacing: -0.8, color: g.ink }}>{words.big}</Text>
        <Text numberOfLines={1} style={{ fontFamily: TF.bodyMed, fontSize: 12.5, lineHeight: 18, color: g.soft }}>{dayText(d.dateLabel, t)} · {meta}</Text>
        <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 15, color: g.ink, marginTop: 5 }}>{priceShort(d, t)}</Text>
      </Tap>
      </View>
      <Heart doorId={d.id} size={34} dark={g.ink !== '#2B1A12'} style={{ position: 'absolute', right: 8, bottom: 8 }} />
    </Animated.View>
  );
}
