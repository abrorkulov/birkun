import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Linear } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/kit';
import { tap } from '@/components/ui';
import { CITIES, SORT_NAMES, useFilterCount, useResults } from '@/components/catalog/search';
import { C, F, R } from '@/theme';
import { useT } from '@/i18n';
import { useUI } from '@/store/ui';

const INK = C.paperInk; // #2b2016
const RULE = '#c9b48f';
const LABEL = { fontFamily: F.monoBold, fontSize: 10, letterSpacing: 1.6, color: C.paperMuted } as const;
const TYPES = [['Ikkalasi', 'hammasi'], ['Premium', 'siz toʻlaysiz'], ['Ish kuni', 'sizga toʻlanadi']] as const;

/** Filter sheet (transparentModal) — design-ref/screens.html L109 */
export default function Filters() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { ftype, fdate, fcity, fsort, setFilters, clearFilters } = useUI();
  const { list, days, doors } = useResults();
  const n = useFilterCount();

  const close = () => { tap(); if (router.canGoBack()) router.back(); else router.replace('/catalog'); };
  const apply = () => {
    if (from === 'results' && router.canGoBack()) router.back();
    else router.replace('/results');
  };
  const sheetTop = ins.top + 64;
  const btnBottom = Math.max(ins.bottom, 16) + 18;
  const count = list.length;

  return (
    <View style={{ flex: 1 }}>
      <Animated.View entering={FadeIn.duration(200)} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(7,5,5,.78)' }}>
        <Pressable onPress={close} style={{ flex: 1 }} accessibilityLabel={t('Yopish')} />
      </Animated.View>

      <View style={{
        position: 'absolute', left: 0, right: 0, top: sheetTop, bottom: 0, borderTopLeftRadius: R.lg + 6, borderTopRightRadius: R.lg + 6, overflow: 'hidden',
        boxShadow: '0 -20px 40px rgba(0,0,0,.5)',
      }}>
        <Linear stops={[[C.paper, 0], ['#eadbc0', 1]]} />
        <ScrollView contentContainerStyle={{ paddingTop: 10, paddingHorizontal: 22, paddingBottom: btnBottom + 54 + 28, gap: 22 }} showsVerticalScrollIndicator={false}>
          <Pressable onPress={close} hitSlop={14} accessibilityLabel={t('Yopish')} style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: RULE }} />

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
              <Text style={{ fontFamily: F.serif, fontSize: 30, color: INK }}>{t('Filtr')}</Text>
              {n > 0 && <Text style={{ fontFamily: F.monoBold, fontSize: 11, color: C.red }}>{t('{n} TANLANGAN', { n })}</Text>}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <Pressable hitSlop={10} disabled={!n} onPress={() => { tap(); clearFilters(); }}>
                <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: n ? C.red : 'rgba(142,27,23,.35)' }}>{t('Tozalash')}</Text>
              </Pressable>
              <Press onPress={close} scale={0.88} accessibilityLabel={t('Yopish')}
                style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: RULE }}>
                <Icon name="x" size={15} color={INK} />
              </Press>
            </View>
          </View>

          {/* TURI */}
          <View style={{ gap: 10 }}>
            <Text style={LABEL}>{t('TURI')}</Text>
            <View style={{ flexDirection: 'row', borderRadius: R.sm, overflow: 'hidden', borderWidth: 1, borderColor: INK }}>
              {TYPES.map(([name, sub], i) => {
                const on = i === ftype;
                const bg = on ? (i === 2 ? C.green : INK) : 'transparent';
                return (
                  <Pressable key={name} onPress={() => { tap(); setFilters({ ftype: i }); }}
                    style={{ flex: 1, height: 54, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: bg, borderLeftWidth: i ? 1 : 0, borderLeftColor: on ? bg : RULE }}>
                    <Text style={{ fontFamily: F.sansBold, fontSize: 12, color: on ? C.paper : INK }}>{t(name)}</Text>
                    <Text numberOfLines={1} style={{ fontFamily: F.sans, fontSize: 10, opacity: 0.75, color: on ? C.paper : INK }}>{t(sub)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* SANA */}
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={LABEL}>{t('SANA')}</Text>
              <Text style={[LABEL, { letterSpacing: 0.6, color: fdate >= 0 ? C.red : C.paperMuted }]}>
                {fdate >= 0 ? t('bosib bekor qiling') : t('istalgan kun')}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {days.map((d, i) => {
                const on = i === fdate;
                return (
                  <Pressable key={d.iso} onPress={() => { tap(); setFilters({ fdate: on ? -1 : i }); }}
                    style={{ flex: 1, height: 68, alignItems: 'center', justifyContent: 'center', gap: 5, borderRadius: 3, backgroundColor: on ? INK : 'rgba(255,255,255,.18)', borderWidth: 1, borderColor: on ? INK : RULE }}>
                    <Text style={{ fontFamily: F.monoBold, fontSize: 9, color: on ? C.paper : C.paperMuted }}>{i === 0 ? t('BUGUN') : t(d.w)}</Text>
                    <Text style={{ fontFamily: F.block, fontSize: 22, lineHeight: 24, color: on ? C.paper : INK }}>{d.d}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* SHAHAR */}
          <View style={{ gap: 10 }}>
            <Text style={LABEL}>{t('SHAHAR')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {CITIES.map((c, i) => {
                const on = i === fcity;
                return (
                  <Pressable key={c} onPress={() => { tap(); setFilters({ fcity: i }); }}
                    style={{ height: 36, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 18, backgroundColor: on ? INK : 'transparent', borderWidth: 1, borderColor: on ? INK : RULE }}>
                    {on && <Icon name="check" size={13} color={C.paper} />}
                    <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: on ? C.paper : INK }}>{t(c)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* SARALASH */}
          <View>
            <Text style={[LABEL, { paddingBottom: 4 }]}>{t('SARALASH')}</Text>
            {SORT_NAMES.map((name, i) => (
              <Pressable key={name} onPress={() => { tap(); setFilters({ fsort: i }); }}
                style={({ pressed }) => ({ height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#d6c6a6', opacity: pressed ? 0.7 : 1 })}>
                <Text style={{ fontFamily: i === fsort ? F.sansBold : F.sans, fontSize: 15, color: INK }}>{t(name)}</Text>
                <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: INK, alignItems: 'center', justifyContent: 'center' }}>
                  {i === fsort && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: INK }} />}
                </View>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        {/* apply */}
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 24, paddingHorizontal: 22, paddingBottom: btnBottom }}>
          <Linear stops={[['rgba(234,219,192,0)', 0], ['#eadbc0', 0.4]]} />
          <Press onPress={apply} disabled={count === 0} scale={0.98}
            style={{ height: 54, borderRadius: R.xs, alignItems: 'center', justifyContent: 'center', backgroundColor: count === 0 ? 'rgba(43,32,22,.35)' : INK }}>
            <Text style={{ fontFamily: F.sansBold, fontSize: 12, letterSpacing: 2.4, color: C.paper }}>
              {!doors.data ? t('YUKLANMOQDA…') : count === 0 ? t('ESHIK TOPILMADI') : t('{n} ESHIKNI KOʻRSATISH', { n: count })}
            </Text>
          </Press>
        </View>
      </View>
    </View>
  );
}
