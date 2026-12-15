import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linear } from '@/components/Gradients';
import { tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { useUI } from '@/store/ui';
import { CITIES, SORT_NAMES, useResults } from './results';

const INK = C.paperInk; // #2b2016
const LABEL = { fontFamily: F.monoBold, fontSize: 10, letterSpacing: 1.6, color: C.paperMuted } as const;
const TYPES = [['Ikkalasi', 'hammasi'], ['Premium', 'siz toʻlaysiz'], ['Ish kuni', 'sizga toʻlanadi']] as const;

/** Filter sheet (transparentModal) — design-ref/screens.html L109 */
export default function Filters() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { ftype, fdate, fcity, fsort, setFilters, clearFilters } = useUI();
  const { list, days } = useResults();

  const close = () => { tap(); router.back(); };
  const apply = () => {
    tap();
    if (from === 'results' && router.canGoBack()) router.back();
    else router.replace('/results');
  };
  const sheetTop = ins.top + 64; // design: 110px incl. 46px status bar
  const btnBottom = Math.max(ins.bottom, 16) + 24;

  return (
    <View style={{ flex: 1, backgroundColor: 'rgba(7,5,5,.82)' }}>
      <Pressable onPress={close} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: sheetTop }} />

      <View style={{ position: 'absolute', left: 0, right: 0, top: sheetTop, bottom: 0, borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden' }}>
        <Linear stops={[[C.paper, 0], ['#eadbc0', 1]]} />
        <ScrollView contentContainerStyle={{ paddingTop: 12, paddingHorizontal: 22, paddingBottom: btnBottom + 54 + 24, gap: 20 }} showsVerticalScrollIndicator={false}>
          <Pressable onPress={close} hitSlop={12} style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#c9b48f' }} />

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text style={{ fontFamily: F.serif, fontSize: 28, color: INK }}>{t('Filtr')}</Text>
            <Pressable hitSlop={10} onPress={() => { tap(); clearFilters(); }}>
              <Text style={{ fontFamily: F.sans, fontSize: 13, color: C.red }}>{t('Tozalash')}</Text>
            </Pressable>
          </View>

          {/* SANA */}
          <View style={{ gap: 10 }}>
            <Text style={LABEL}>{t('SANA')}</Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {days.map((d, i) => {
                const on = i === fdate;
                return (
                  <Pressable key={d.iso} onPress={() => { tap(); setFilters({ fdate: on ? -1 : i }); }}
                    style={{ flex: 1, height: 66, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 3, backgroundColor: on ? INK : 'transparent', boxShadow: 'inset 0 0 0 1px #c9b48f' }}>
                    <Text style={{ fontFamily: F.monoBold, fontSize: 9, color: on ? C.paper : INK }}>{t(d.w)}</Text>
                    <Text style={{ fontFamily: F.block, fontSize: 22, lineHeight: 22, color: on ? C.paper : INK }}>{d.d}</Text>
                    <View style={{ position: 'absolute', left: 0, right: 0, top: 44, height: 0, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: on ? 'rgba(243,233,214,.35)' : '#c9b48f' }} />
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
                    style={{ height: 34, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: on ? INK : 'transparent', boxShadow: `inset 0 0 0 1px ${INK}` }}>
                    <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: on ? C.paper : INK }}>{t(c)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* TURI */}
          <View style={{ gap: 10 }}>
            <Text style={LABEL}>{t('TURI')}</Text>
            <View style={{ flexDirection: 'row', boxShadow: `inset 0 0 0 1px ${INK}` }}>
              {TYPES.map(([n, s], i) => {
                const on = i === ftype;
                return (
                  <Pressable key={n} onPress={() => { tap(); setFilters({ ftype: i }); }}
                    style={{ flex: 1, height: 52, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: on ? INK : 'transparent' }}>
                    <Text style={{ fontFamily: F.sansBold, fontSize: 12, color: on ? C.paper : INK }}>{t(n)}</Text>
                    <Text style={{ fontFamily: F.sans, fontSize: 10, opacity: 0.75, color: on ? C.paper : INK }}>{t(s)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* SARALASH */}
          <View>
            <Text style={[LABEL, { paddingBottom: 4 }]}>{t('SARALASH')}</Text>
            {SORT_NAMES.map((n, i) => (
              <Pressable key={n} onPress={() => { tap(); setFilters({ fsort: i }); }}
                style={{ height: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#d6c6a6' }}>
                <Text style={{ fontFamily: F.sans, fontSize: 15, color: INK }}>{t(n)}</Text>
                <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: INK, alignItems: 'center', justifyContent: 'center' }}>
                  {i === fsort && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: INK }} />}
                </View>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        <Pressable onPress={apply}
          style={({ pressed }) => ({ position: 'absolute', left: 22, right: 22, bottom: btnBottom, height: 54, alignItems: 'center', justifyContent: 'center', backgroundColor: INK, opacity: pressed ? 0.85 : 1 })}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 12, letterSpacing: 2.4, color: C.paper }}>{t('{n} ESHIKNI KOʻRSATISH', { n: list.length })}</Text>
        </Pressable>
      </View>
    </View>
  );
}
