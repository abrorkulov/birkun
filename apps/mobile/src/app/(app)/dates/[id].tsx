import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { Dashed } from '@/components/Ticket';
import { Btn, Status, TopBar, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { useDoor } from '@/lib/queries';
import { useUI } from '@/store/ui';

/** Screen 41 · "Qaysi kun?" — design-ref/screens.html L177 */
export default function Dates() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const ins = useSafeAreaInsets();
  const door = useDoor(id);
  const sel = useUI((s) => s.draftDate[id] ?? 0);
  const setDraftDate = useUI((s) => s.setDraftDate);
  const S = door.data;

  if (!S) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
        <TopBar style={{ paddingHorizontal: 22 }} />
        <Status loading={door.isLoading} error={door.error} onRetry={() => door.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
      </View>
    );
  }

  const di = Math.min(sel, Math.max(0, S.dates.length - 1));
  // prototype: notes = [apps, apps*.38, apps*.15] — letters spread across dates
  const notes = S.dates.map((_, i) => (i === 0 ? S.letters : Math.round(S.letters * (i === 1 ? 0.38 : 0.15 / (i - 1)))));

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <TopBar style={{ paddingHorizontal: 22 }} right={<Text style={{ fontFamily: F.mono, fontSize: 12, color: C.dim }}>1 / 2</Text>} />
      <ScrollView contentContainerStyle={{ paddingBottom: 54 + 40 + ins.bottom + 20 }} showsVerticalScrollIndicator={false}>
        <View style={{ paddingTop: 22, paddingHorizontal: 22, gap: 8 }}>
          <Text style={{ fontFamily: F.serif, fontSize: 34, lineHeight: 35.7, color: C.ink }}>{t('Qaysi kun?')}</Text>
          <Text style={{ fontFamily: F.sans, fontSize: 14, color: C.muted }}>{t('Har sanada bitta oʻrin. Faqat bittasini tanlang.')}</Text>
        </View>

        <View style={{ marginTop: 26, marginHorizontal: 18, gap: 14 }}>
          {S.dates.map((d, i) => {
            const on = i === di;
            const ink = on ? C.ticketInk : C.ink;
            return (
              <Pressable key={d.iso || i} onPress={() => { tap(); setDraftDate(id, i); }}
                style={{
                  height: 104, flexDirection: 'row', borderRadius: 5, backgroundColor: on ? C.cream : 'transparent',
                  boxShadow: on ? undefined : 'inset 0 0 0 1px rgba(228,182,115,.35)',
                }}>
                <View style={{ width: 86, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                  <Text style={{ fontFamily: F.block, fontSize: 44, lineHeight: 46, color: ink }}>{d.d}</Text>
                  <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: ink }}>{d.m}</Text>
                </View>
                <Dashed vertical color={on ? C.paperDash : 'rgba(228,182,115,.35)'} />
                <View style={{ flex: 1, paddingLeft: 16, paddingRight: 6, justifyContent: 'center', gap: 6 }}>
                  <Text style={{ fontFamily: F.serif, fontSize: 20, color: ink }}>{t(d.w)}</Text>
                  <Text style={{ fontFamily: F.monoBold, fontSize: 11, color: ink }}>{S.startTime} — {S.endTime}</Text>
                  <Text style={{ fontFamily: F.mono, fontSize: 11, color: ink, opacity: 0.75 }}>{t('{n} xat · 1 oʻrin', { n: notes[i] })}</Text>
                </View>
                <View style={{ width: 56, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: ink }}>
                    <Icon name={on ? 'check' : 'plus'} size={14} color={ink} />
                  </View>
                </View>
                {/* punched notches on the stub line */}
                <View style={{ position: 'absolute', left: 77, top: -9, width: 18, height: 18, borderRadius: 9, backgroundColor: C.bg }} />
                <View style={{ position: 'absolute', left: 77, bottom: -9, width: 18, height: 18, borderRadius: 9, backgroundColor: C.bg }} />
              </Pressable>
            );
          })}
        </View>

        <View style={{ marginTop: 20, marginHorizontal: 22, flexDirection: 'row', gap: 10 }}>
          <View style={{ marginTop: 3 }}><Icon name="info" size={14} color={C.amber} /></View>
          <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 13, lineHeight: 20.8, color: C.muted }}>
            {t('Toʻlov faqat usta sizni tanlasa yechiladi. Rad etilsangiz — hech narsa toʻlamaysiz.')}
          </Text>
        </View>
      </ScrollView>

      <View style={{ position: 'absolute', left: 22, right: 22, bottom: Math.max(ins.bottom, 16) + 24 }}>
        <Btn label={t('XAT YOZISHGA')} textStyle={{ letterSpacing: 2.4 }}
          onPress={() => { if (sel !== di) setDraftDate(id, di); router.push(`/letter/${id}`); }} />
      </View>
    </View>
  );
}
