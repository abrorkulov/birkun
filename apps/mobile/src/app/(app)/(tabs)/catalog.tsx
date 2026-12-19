import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useQueryClient } from '@tanstack/react-query';
import { Icon } from '@/components/Icon';
import { Empty, IconBtn, Press } from '@/components/kit';
import { Status, tap } from '@/components/ui';
import { DoorCard, DoorCardSkeleton } from '@/components/catalog/DoorCard';
import { CATS, inCat, interleave, useFilterCount } from '@/components/catalog/search';
import { C, F, R } from '@/theme';
import { useT } from '@/i18n';
import { K, useDoors, useMe, useSavedIds } from '@/lib/queries';
import { useUI } from '@/store/ui';
import { useFrame } from '@/lib/frame';

const PAD = 22;
const COL_GAP = 14;
const ROW_GAP = 24;

/** Screen · Katalog — design-ref/screens.html L90 */
export default function Catalog() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const { width: W } = useFrame();
  const { cat, setCat } = useUI();
  const doors = useDoors();
  const me = useMe();
  const savedIds = useSavedIds();
  const nFilters = useFilterCount();
  const [refreshing, setRefreshing] = useState(false);

  const all = useMemo(() => interleave(doors.data ?? []), [doors.data]);
  const list = all.filter((d) => inCat(d, cat));
  const counts = useMemo(() => CATS.map((_, i) => all.filter((d) => inCat(d, i)).length), [all]);
  const colW = (W - PAD * 2 - COL_GAP) / 2;
  const savedN = savedIds.data?.length ?? me.data?.savedCount ?? 0;

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([doors.refetch(), qc.invalidateQueries({ queryKey: K.savedIds })]).catch(() => {});
    setRefreshing(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      {/* header */}
      <View style={{ paddingTop: 8, paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.amber }}>
            {doors.data ? t('{n} ESHIK', { n: list.length }) + ' · ' + t(CATS[cat] ?? CATS[0]).toUpperCase() : ' '}
          </Text>
          <Text style={{ fontFamily: F.serif, fontSize: 34, lineHeight: 38, color: C.ink }}>{t('Katalog')}</Text>
        </View>
        <IconBtn icon="bookmark" onPress={() => router.push('/saved')} badge={savedN || undefined} label={t('Saqlanganlar')} />
      </View>

      {/* search + filter */}
      <View style={{ marginTop: 14, marginHorizontal: PAD, flexDirection: 'row', gap: 10 }}>
        <Press onPress={() => router.push('/results')} scale={0.98} accessibilityLabel={t('Qidiruv')}
          style={{ flex: 1, height: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: R.md, borderWidth: 1, borderColor: C.amberRing, backgroundColor: 'rgba(23,17,14,.7)' }}>
          <Icon name="search" size={17} color={C.amber} />
          <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.sans, fontSize: 14, color: C.dim }}>{t('Kasb, usta yoki shahar')}</Text>
        </Press>
        <Press onPress={() => router.push('/filters')} scale={0.92} accessibilityLabel={t('Filtr')}
          style={{
            width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: R.md, borderWidth: 1,
            borderColor: nFilters ? C.amber : C.amberRing, backgroundColor: nFilters ? 'rgba(228,182,115,.14)' : 'rgba(23,17,14,.7)',
          }}>
          <Icon name="sliders-horizontal" size={18} color={C.amber} />
          {nFilters > 0 && (
            <View style={{ position: 'absolute', top: -5, right: -5, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: C.amber, borderWidth: 2, borderColor: C.bg }}>
              <Text style={{ fontFamily: F.sansBold, fontSize: 9, color: C.onAmber }}>{nFilters}</Text>
            </View>
          )}
        </Press>
      </View>

      {/* chips */}
      <View style={{ marginTop: 14 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: PAD, gap: 8 }}>
          {CATS.map((n, i) => {
            const on = i === cat;
            const green = i === 2;
            return (
              <Press key={n} onPress={() => { if (!on) { tap(); setCat(i); } }} haptic={false} scale={0.95}
                style={{
                  height: 36, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 18, borderWidth: 1,
                  borderColor: on ? (green ? C.green : C.amber) : C.hair,
                  backgroundColor: on ? (green ? C.green : C.amber) : 'rgba(23,17,14,.7)',
                }}>
                <Text style={{ fontFamily: on ? F.sansBold : F.sansMedium, fontSize: 13, color: on ? (green ? C.onGreen : C.onAmber) : C.ink }}>{t(n)}</Text>
                {!!doors.data && (
                  <Text style={{ fontFamily: F.mono, fontSize: 11, color: on ? (green ? C.onGreen : C.onAmber) : C.dim, opacity: on ? 0.7 : 1 }}>{counts[i]}</Text>
                )}
              </Press>
            );
          })}
        </ScrollView>
      </View>

      {/* grid */}
      <ScrollView
        style={{ flex: 1, marginTop: 14 }}
        contentContainerStyle={{ paddingHorizontal: PAD, paddingTop: 8, paddingBottom: 36, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={C.amber} colors={[C.amber]} progressBackgroundColor={C.surface} />}
      >
        {doors.isLoading ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: COL_GAP, rowGap: ROW_GAP }}>
            {[0, 1, 2, 3].map((i) => <DoorCardSkeleton key={i} width={colW} arch={i % 2 === 0} />)}
          </View>
        ) : doors.error && !doors.data ? (
          <Status error={doors.error} onRetry={() => doors.refetch()} />
        ) : list.length === 0 ? (
          <Empty
            title={t('Bu boʻlimda hozircha eshik yoʻq')}
            text={t('Boshqa boʻlimni tanlang yoki qidiruvdan foydalaning.')}
            action={t('BARCHA ESHIKLAR')}
            onAction={() => setCat(0)}
          />
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: COL_GAP, rowGap: ROW_GAP }}>
            {list.map((d, i) => (
              <Animated.View key={d.id} entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(260)}>
                <DoorCard d={d} width={colW} />
              </Animated.View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
