import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { Empty, Header, Pill, Segmented, Skeleton, Status, Tap, Title, Toggle } from '@/components/v3';
import { Grad, Heart, PAD, Ring, doorWords, priceShort } from '@/components/v3/discover/parts';
import { useWatches } from '@/components/v3/discover/store';
import { useT } from '@/i18n';
import { fmt } from '@/lib/format';
import { useSaved, useSavedIds } from '@/lib/queries';
import type { SavedDoor } from '@/lib/types';
import { useUI } from '@/store/ui';
import { P, TF } from '@/theme/v3';

/** Saqlangan eshiklar — bookmarked doors, each with a watch that is checked on this phone. */
export default function Saved() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const q = useSaved();
  const ids = useSavedIds();
  const watches = useWatches((s) => s.items);
  const [tab, setTab] = useState(0);
  // the ids list updates at once on unsave, the full list only after a refetch
  const all = useMemo(() => (q.data ?? []).filter((d) => !ids.data || ids.data.includes(d.id)), [q.data, ids.data]);
  const list = tab === 0 ? all : all.filter((d) => d.type === (tab === 1 ? 'premium' : 'job'));
  const nPrem = all.filter((d) => d.type === 'premium').length;
  const nWatch = all.filter((d) => watches[d.id]).length;

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <Header right={nWatch ? <Pill label={t('{n} ta kuzatuv', { n: nWatch })} tone="latte" /> : undefined} />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingTop: 14, paddingHorizontal: PAD, paddingBottom: 40 + ins.bottom, gap: 12, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); ids.refetch(); }} tintColor={P.coffee} colors={[P.coffee]} />}
      >
        <Title a={t('Saqlangan')} i={t('eshiklar')} size={36} />
        <Text style={{ fontFamily: TF.body, fontSize: 14, lineHeight: 20, color: P.ink2, marginTop: -4 }}>
          {all.length ? t('Keyinroq qaytmoqchi boʻlgan {n} ta eshik', { n: all.length }) : t('Yoqqan eshikdagi yurakchani bosing — u shu yerda kutadi')}
        </Text>

        {all.length > 0 && (
          <Segmented
            items={[`${t('Hammasi')} · ${all.length}`, `${t('Premium')} · ${nPrem}`, `${t('Ish kuni')} · ${all.length - nPrem}`]}
            value={tab}
            onChange={setTab}
            style={{ marginTop: 4, marginBottom: 4 }}
          />
        )}

        {q.isLoading ? (
          [0, 1, 2].map((i) => <Skeleton key={i} h={150} r={24} />)
        ) : q.error && !q.data ? (
          <Status error={q.error} onRetry={() => q.refetch()} />
        ) : list.length === 0 ? (
          <Empty
            icon="heart"
            title={all.length ? t('Bu boʻlimda saqlangan eshik yoʻq') : t('Hali hech narsa saqlanmagan')}
            text={t('Eshik sahifasidagi yurakchani bosing — u shu yerda kutib turadi.')}
            action={t('Kashf etish')}
            onAction={() => { useUI.getState().setCat(tab); router.navigate('/catalog'); }}
            style={{ flex: 1, justifyContent: 'center' }}
          />
        ) : list.map((d, i) => (
          <Animated.View key={d.id} entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(260)} exiting={FadeOut.duration(180)} layout={LinearTransition.duration(220)}>
            <SavedCard d={d} />
          </Animated.View>
        ))}

        {list.length > 0 && (
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start', paddingHorizontal: 4, marginTop: 6 }}>
            <Icon name="info" size={14} color={P.meta} />
            <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 12, lineHeight: 17, color: P.meta }}>
              {t('Kuzatuv shu telefonda ishlaydi: ilovani ochganingizda narx va oʻrinlarni yoqilgan paytdagisi bilan solishtiramiz.')}
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function SavedCard({ d }: { d: SavedDoor }) {
  const t = useT();
  const w = doorWords(d, t);
  const dark = d.type === 'premium';
  const watch = useWatches((s) => s.items[d.id]);
  const toggle = useWatches((s) => s.toggle);

  // what changed since the watch was switched on
  let news = '';
  if (watch) {
    if (dark && d.amount < watch.amount) news = t('Narxi tushdi: {a} → {b}', { a: fmt(watch.amount), b: fmt(d.amount) });
    else if (!dark && watch.free === 0 && d.free > 0) news = t('Oʻrin boʻshadi: {n} ta', { n: d.free });
  }
  const full = !dark && d.free === 0;

  return (
    <View style={{ borderRadius: 24, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}`, overflow: 'hidden' }}>
      <Tap onPress={() => router.push(w.href)} label={`${w.big} ${w.small}`} scale={0.99} style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Grad dark={dark} style={{ width: 64, height: 64, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}>
          <Ring d={d} size={36} stroke={4} />
        </Grad>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ fontFamily: TF.bodyBold, fontSize: 10, letterSpacing: 0.8, color: P.meta }}>{t(dark ? 'PREMIUM' : 'ISH KUNI')}</Text>
          <Text numberOfLines={1}>
            <Text style={{ fontFamily: TF.displaySemi, fontSize: 17, color: P.ink }}>{w.big}</Text>
            <Text style={{ fontFamily: TF.accent, fontSize: 15, color: P.coffee }}>{' '}{w.small}</Text>
          </Text>
          <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.ink2 }}>
            {d.dateLabel} · {priceShort(d, t)}{full ? ` · ${t('Joy qolmadi')}` : ''}
          </Text>
        </View>
        <View style={{ width: 38, height: 38 }} />
      </Tap>
      {/* sibling, not child: a button inside a button is not allowed */}
      <Heart doorId={d.id} size={38} style={{ position: 'absolute', right: 14, top: 27 }} />
      <View style={{ borderTopWidth: 1, borderTopColor: P.lineSoft, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Icon name="bell" size={15} color={watch ? P.coffee : P.faint} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: TF.bodyMed, fontSize: 13, color: P.ink }}>
            {dark ? t('Narxi tushsa koʻrsatamiz') : t('Oʻrin boʻshasa koʻrsatamiz')}
          </Text>
          {!!news && <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.terra, marginTop: 2 }}>{news}</Text>}
        </View>
        <Toggle on={!!watch} onPress={() => toggle(d)} label={dark ? t('Narxi tushsa koʻrsatamiz') : t('Oʻrin boʻshasa koʻrsatamiz')} />
      </View>
    </View>
  );
}
