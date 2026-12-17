import { useMemo } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { Chip, PhotoSlot, Status, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { fmt, mln } from '@/lib/format';
import { useDoors } from '@/lib/queries';
import type { Door } from '@/lib/types';
import { useUI } from '@/store/ui';
import { useFrame } from '@/lib/frame';

const PAD = 22;
const COL_GAP = 14;
const ROW_GAP = 18;
const CATS = ['Barchasi', 'Premium', 'Ish kuni', 'Osmon', 'Oshxona', 'Sahna'];

/** Premium (amber arch) vs job (green square) card look — dc_script TP / TJ. */
const TP = { pc: C.amber, frame: 'rgba(228,182,115,.45)', bbg: 'rgba(12,10,9,.78)', bc: C.amber, badge: 'PREMIUM', r1: 64, r2: 59 };
const TJ = { pc: C.greenSoft, frame: 'rgba(108,192,147,.5)', bbg: C.green, bc: C.onGreen, badge: 'ISH KUNI', r1: 3, r2: 1 };

/** Premium and job doors interleaved P0, J0, P1, J1… like `all` in the prototype. */
function interleave(list: Door[]) {
  const P = list.filter((d) => d.type === 'premium');
  const J = list.filter((d) => d.type === 'job');
  const out: Door[] = [];
  for (let i = 0; i < Math.max(P.length, J.length); i++) {
    if (P[i]) out.push(P[i]);
    if (J[i]) out.push(J[i]);
  }
  return out;
}

/** Screen · Katalog — design-ref/screens.html L90 */
export default function Catalog() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { width: W } = useFrame();
  const { cat, setCat } = useUI();
  const doors = useDoors();

  const all = useMemo(() => interleave(doors.data ?? []), [doors.data]);
  const list = all.filter((e) => cat === 0 || (cat === 1 && e.type === 'premium') || (cat === 2 && e.type === 'job') || (cat > 2 && e.tags.includes(CATS[cat])));
  const colW = (W - PAD * 2 - COL_GAP) / 2;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      {/* header */}
      <View style={{ paddingTop: 8, paddingHorizontal: PAD, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={{ fontFamily: F.serif, fontSize: 32, color: C.ink }}>{t('Katalog')}</Text>
        <Text numberOfLines={1} style={{ fontFamily: F.mono, fontSize: 12, color: C.dim }}>
          {t('{n} ESHIK', { n: list.length })} · {t(CATS[cat] ?? CATS[0]).toUpperCase()}
        </Text>
      </View>

      {/* search + filter */}
      <View style={{ marginTop: 16, marginHorizontal: PAD, flexDirection: 'row', gap: 10 }}>
        <Pressable onPress={() => { tap(); router.push('/results'); }}
          style={{ flex: 1, height: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, boxShadow: 'inset 0 0 0 1px rgba(228,182,115,.3)' }}>
          <Icon name="search" size={17} color={C.amber} />
          <Text numberOfLines={1} style={{ fontFamily: F.sans, fontSize: 14, color: C.dim }}>{t('Kasb, usta yoki shahar')}</Text>
        </Pressable>
        <Pressable onPress={() => { tap(); router.push('/filters'); }}
          style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', boxShadow: 'inset 0 0 0 1px rgba(228,182,115,.3)' }}>
          <Icon name="sliders-horizontal" size={18} color={C.amber} />
        </Pressable>
      </View>

      {/* chips */}
      <View style={{ marginTop: 14 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: PAD, gap: 8 }}>
          {CATS.map((n, i) => <Chip key={n} label={t(n)} on={i === cat} onPress={() => setCat(i)} />)}
        </ScrollView>
      </View>

      {/* grid */}
      <ScrollView
        style={{ flex: 1, marginTop: 18 }}
        contentContainerStyle={{ paddingHorizontal: PAD, paddingBottom: 30 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={doors.isRefetching} onRefresh={() => { doors.refetch(); }} tintColor={C.amber} colors={[C.amber]} />}
      >
        {doors.isLoading || doors.error ? (
          <Status loading={doors.isLoading} error={doors.error} onRetry={() => doors.refetch()} />
        ) : list.length === 0 ? (
          <Text style={{ paddingVertical: 40, fontFamily: F.serifItalic, fontSize: 18, color: C.muted }}>
            {t('Bu boʻlimda hozircha eshik yoʻq.')}
          </Text>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: COL_GAP, rowGap: ROW_GAP }}>
            {list.map((d) => <DoorCard key={d.id} d={d} width={colW} />)}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function DoorCard({ d, width }: { d: Door; width: number }) {
  const t = useT();
  const prem = d.type === 'premium';
  const e = prem ? TP : TJ;
  return (
    <Pressable onPress={() => { tap(); router.push(prem ? `/exp/${d.id}` : `/job/${d.id}`); }}
      style={({ pressed }) => ({ width, gap: 8, opacity: pressed ? 0.85 : 1 })}>
      <View style={{
        height: 128, overflow: 'hidden', backgroundColor: C.wood,
        borderTopLeftRadius: e.r1, borderTopRightRadius: e.r1, borderBottomLeftRadius: prem ? 0 : 3, borderBottomRightRadius: prem ? 0 : 3,
        boxShadow: `inset 0 0 0 1px ${e.frame}`,
      }}>
        <PhotoSlot uri={d.imageUrl} label={d.photoLabel} radius={e.r2} inset={5} door={d} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 10, bottom: 10, paddingVertical: 3, paddingHorizontal: 7, backgroundColor: e.bbg }}>
          <Text numberOfLines={1} style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 0.9, color: e.bc }}>{t(e.badge)}</Text>
        </View>
      </View>
      <Text numberOfLines={1} style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.62, color: e.pc }}>{d.prof}</Text>
      <Text style={{ fontFamily: F.serif, fontSize: 17, lineHeight: 18.7, color: C.ink }}>{d.title}</Text>
      <Text style={{ fontFamily: F.monoBold, fontSize: 13, color: e.pc }}>
        {prem ? mln(d.amount) : '+' + fmt(d.amount) + ' soʻm'}
      </Text>
      <Text style={{ fontFamily: F.mono, fontSize: 11, color: C.dim }}>
        {prem ? t('{n} xat · {d}', { n: d.letters, d: d.dateLabel }) : t('{n} oʻrin boʻsh · {d}', { n: d.free, d: d.dateLabel })}
      </Text>
    </Pressable>
  );
}
