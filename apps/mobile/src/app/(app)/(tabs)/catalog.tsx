import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useQueryClient } from '@tanstack/react-query';
import { Icon } from '@/components/Icon';
import { Chip, Empty, Segmented, Skeleton, Status, Tap, Title } from '@/components/v3';
import { CATS, inCat, interleave } from '@/components/catalog/search';
import { Count, Grad, Heart, PAD, Ring, doorWords, fitSize, priceShort } from '@/components/v3/discover/parts';
import { useFilterTotal } from '@/components/v3/discover/store';
import { useT } from '@/i18n';
import { useFrame } from '@/lib/frame';
import { K, useDoors, useSavedIds } from '@/lib/queries';
import type { Door } from '@/lib/types';
import { useUI } from '@/store/ui';
import { P, TF } from '@/theme/v3';

const GAP = 12;
/** Tile heights cycle so the two columns interlock like a masonry wall. */
const HS = { premium: [232, 262, 214], job: [198, 222, 186] };

/** Kashf — the catalog: search, kinds, the door of the week and a masonry wall of life tiles. */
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
  const colW = (W - PAD * 2 - GAP) / 2;

  // greedy masonry: each tile goes to the shorter column
  const cols = useMemo(() => {
    const c: { d: Door; h: number }[][] = [[], []];
    const hh = [0, 0];
    rest.forEach((d, i) => {
      const h = HS[d.type][i % 3];
      const k = hh[0] <= hh[1] ? 0 : 1;
      c[k].push({ d, h });
      hh[k] += h + GAP;
    });
    return c;
  }, [rest]);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([doors.refetch(), qc.invalidateQueries({ queryKey: K.savedIds })]).catch(() => {});
    setRefreshing(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[1]}
        contentContainerStyle={{ paddingTop: ins.top + 14, paddingBottom: 110 + ins.bottom }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={P.coffee} colors={[P.coffee]} progressViewOffset={ins.top} />}
      >
        <View style={{ paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
          <Title a={t('Kashf')} i={t('eting')} size={38} style={{ flex: 1 }} />
          <Text style={{ fontFamily: TF.mono, fontSize: 12, color: P.meta, marginBottom: 6 }}>
            {doors.data ? t('{n} hayot', { n: list.length }) : ' '}
          </Text>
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

        <View style={{ paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <Segmented compact items={[t('Roʻyxat'), t('Xarita'), t('Taqvim')]} value={0}
            onChange={(i) => router.push(i === 1 ? '/map' : '/calendar')} />
          <Tap onPress={() => router.push('/saved')} label={t('Saqlanganlar')} style={{ height: 40, paddingHorizontal: 12, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="heart" size={16} color={P.coffee} />
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.ink }}>{saved.data?.length ?? 0}</Text>
          </Tap>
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
          <Empty icon="search" title={t('Bu yerda hozircha boʻsh')} text={t('Boshqa yoʻnalishni tanlang yoki qidiruvdan foydalaning')}
            action={t('Barchasi')} onAction={() => setCat(0)} />
        ) : (
          <View style={{ paddingHorizontal: PAD, paddingTop: 14, gap: GAP }}>
            {week && <Week d={week} />}
            <View style={{ flexDirection: 'row', gap: GAP, alignItems: 'flex-start' }}>
              {cols.map((c, k) => (
                <View key={k} style={{ flex: 1, gap: GAP }}>
                  {c.map(({ d, h }, i) => <TileCard key={d.id} d={d} w={colW} h={h} i={i * 2 + k} />)}
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

/** "Door of the week": the premium door most people are writing to. */
function Week({ d }: { d: Door }) {
  const t = useT();
  const w = doorWords(d, t);
  return (
    <Tap onPress={() => router.push(w.href)} label={`${w.big} ${w.small}`} scale={0.985}>
      <Grad dark colors={[P.walnut, P.coffee]} style={{ height: 150, borderRadius: 30, padding: 20, justifyContent: 'space-between' }}>
        <View style={{ position: 'absolute', right: -40, top: -50, width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(231,203,169,.10)' }} />
        <Text numberOfLines={1} style={{ fontFamily: TF.bodyBold, fontSize: 11, letterSpacing: 0.9, color: P.latte }}>
          {t('HAFTA ESHIGI · {n} XAT', { n: d.letters })}
        </Text>
        <View>
          <Text numberOfLines={1} style={{ fontFamily: TF.display, fontSize: 38, lineHeight: 40, letterSpacing: -1.4, color: P.onDark }}>{w.big}</Text>
          <Text numberOfLines={1} style={{ fontFamily: TF.accent, fontSize: 19, color: P.onDark2 }}>{w.small} · {priceShort(d, t)}</Text>
        </View>
      </Grad>
    </Tap>
  );
}

function TileCard({ d, w, h, i }: { d: Door; w: number; h: number; i: number }) {
  const t = useT();
  const dark = d.type === 'premium';
  const words = doorWords(d, t);
  const ink = dark ? P.onDark : P.ink;
  const meta = dark ? t('{n} xat', { n: d.letters }) : d.free > 0 ? t('{n} oʻrin', { n: d.free }) : t('Joy qolmadi');
  return (
    <Animated.View entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(260)}>
      <Tap onPress={() => router.push(words.href)} label={`${words.big} ${words.small}`} scale={0.97}>
        <Grad dark={dark} style={{ height: h, borderRadius: 24, padding: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 6 }}>
            <Text numberOfLines={2} style={{ flex: 1, fontFamily: TF.bodyBold, fontSize: 10, letterSpacing: 0.8, color: dark ? P.onDark3 : P.walnut, marginTop: 4 }}>{d.prof.toUpperCase()}</Text>
            <View style={{ width: 32, height: 32 }} />
          </View>
          <View style={{ flex: 1, justifyContent: 'flex-end', gap: 4 }}>
            <Ring d={d} size={28} stroke={3.5} />
            <Text numberOfLines={1} style={{ marginTop: 6, fontFamily: TF.display, fontSize: fitSize(words.big, w - 28, 28), letterSpacing: -0.8, color: ink }}>{words.big}</Text>
            <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 11.5, color: ink, opacity: 0.72 }}>{meta} · {d.dateLabel}</Text>
            <Text numberOfLines={1} style={{ fontFamily: TF.displaySemi, fontSize: 17, color: ink }}>{priceShort(d, t)}</Text>
          </View>
        </Grad>
      </Tap>
      <Heart doorId={d.id} size={32} dark={dark} style={{ position: 'absolute', right: 14, top: 14 }} />
    </Animated.View>
  );
}
