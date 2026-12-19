import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Empty, Header, IconBtn, Press, Segmented, SkeletonList } from '@/components/kit';
import { Icon } from '@/components/Icon';
import { PhotoSlot, Status } from '@/components/ui';
import { C, F, R } from '@/theme';
import { useT } from '@/i18n';
import { fmt, mln } from '@/lib/format';
import { useSaved, useSaveToggle } from '@/lib/queries';
import type { SavedDoor } from '@/lib/types';
import { useUI } from '@/store/ui';

/** Saqlanganlar — doors the user bookmarked (from Job, Exp, Catalog). */
export default function Saved() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const q = useSaved();
  const [tab, setTab] = useState(0);
  const all = useMemo(() => q.data ?? [], [q.data]);
  const list = tab === 0 ? all : all.filter((d) => d.type === (tab === 1 ? 'premium' : 'job'));
  const nPrem = all.filter((d) => d.type === 'premium').length;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header
        kicker={all.length ? t('{n} TA ESHIK', { n: all.length }) : t('ESHIKLAR')}
        title={t('Saqlanganlar')}
        sub={all.length ? t('Keyinroq qaytmoqchi boʻlgan eshiklaringiz.') : undefined}
      />
      {all.length > 0 && (
        <Segmented
          items={[t('Barchasi'), `${t('Premium')} · ${nPrem}`, `${t('Ish kuni')} · ${all.length - nPrem}`]}
          value={tab}
          onChange={setTab}
          style={{ marginTop: 16, marginHorizontal: 22 }}
        />
      )}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingTop: 16, paddingHorizontal: 22, paddingBottom: 40 + ins.bottom, gap: 12, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }} tintColor={C.amber} colors={[C.amber]} />}
      >
        {q.isLoading ? (
          <SkeletonList rows={4} style={{ paddingHorizontal: 0 }} />
        ) : q.error ? (
          <Status error={q.error} onRetry={() => q.refetch()} />
        ) : list.length === 0 ? (
          <Empty
            icon="bookmark"
            tone={tab === 2 ? 'green' : 'amber'}
            title={all.length ? t('Bu boʻlimda saqlangan eshik yoʻq') : t('Hali hech narsa saqlanmagan')}
            text={t('Eshik sahifasidagi xatchoʻp belgisini bosing — u shu yerda kutib turadi.')}
            action={t('KATALOGGA')}
            onAction={() => { useUI.getState().setCat(tab); router.navigate('/catalog'); }}
            style={{ flex: 1, justifyContent: 'center' }}
          />
        ) : list.map((d, i) => (
          <Animated.View key={d.id} entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(260)} exiting={FadeOut.duration(180)} layout={LinearTransition.duration(220)}>
            <SavedRow d={d} />
          </Animated.View>
        ))}
      </ScrollView>
    </View>
  );
}

function SavedRow({ d }: { d: SavedDoor }) {
  const t = useT();
  const [saved, toggle] = useSaveToggle(d.id);
  const prem = d.type === 'premium';
  const tone = prem ? C.amber : C.greenSoft;
  const open = () => router.push(prem ? `/exp/${d.id}` : `/job/${d.id}`);
  const meta = prem
    ? t('{n} xat · {d}', { n: d.letters, d: d.dateLabel })
    : d.free > 0 ? t('{n} oʻrin boʻsh · {d}', { n: d.free, d: d.dateLabel }) : `${t('Oʻrin qolmadi')} · ${d.dateLabel}`;

  return (
    <View>
      <Press onPress={open} scale={0.98} accessibilityLabel={d.title}>
        <View style={{
          flexDirection: 'row', gap: 14, padding: 10, paddingRight: 52, borderRadius: R.md, borderWidth: 1,
          borderColor: prem ? 'rgba(228,182,115,.18)' : 'rgba(108,192,147,.18)', backgroundColor: '#17110e', opacity: saved ? 1 : 0.5,
        }}>
          <View style={{ width: 76, height: 96, borderRadius: prem ? 38 : 4, borderBottomLeftRadius: 4, borderBottomRightRadius: 4, overflow: 'hidden' }}>
            <PhotoSlot uri={d.imageUrl} label={d.photoLabel} door={d} small inset={0} />
          </View>
          <View style={{ flex: 1, gap: 5, paddingVertical: 2 }}>
            <Text numberOfLines={1} style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.5, color: tone }}>
              {t(prem ? 'PREMIUM' : 'ISH KUNI')} · {d.prof}
            </Text>
            <Text numberOfLines={2} style={{ fontFamily: F.serifMedium, fontSize: 18, lineHeight: 21, color: C.ink }}>{d.title}</Text>
            <Text numberOfLines={1} style={{ fontFamily: F.mono, fontSize: 11, color: C.dim }}>{meta}</Text>
            <Text style={{ marginTop: 'auto', fontFamily: F.block, fontSize: 18, lineHeight: 20, color: tone }}>
              {prem ? mln(d.amount) : `+${fmt(d.amount)} soʻm`}
            </Text>
          </View>
          <View style={{ position: 'absolute', right: 14, bottom: 12 }}>
            <Icon name="chevron-right" size={16} color={C.dim} />
          </View>
        </View>
      </Press>
      {/* sibling, not child, of the row's Press: no nested buttons */}
      <IconBtn icon="bookmark" active={saved} onPress={toggle} size={36} label={t('Saqlanganlardan olib tashlash')} style={{ position: 'absolute', top: 10, right: 10 }} />
    </View>
  );
}
