import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { Dashed } from '@/components/Ticket';
import { Btn, Status } from '@/components/ui';
import { Header, Press, Skeleton } from '@/components/kit';
import { BottomBar } from '@/components/premium/kit';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { fmt } from '@/lib/format';
import { useDoor, useLetters } from '@/lib/queries';
import { useUI } from '@/store/ui';

/** Screen 41 · "Qaysi kun?" — design-ref/screens.html L177 */
export default function Dates() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const door = useDoor(id);
  const letters = useLetters();
  const sel = useUI((s) => s.draftDate[id]);
  const setDraftDate = useUI((s) => s.setDraftDate);
  const [barH, setBarH] = useState(110);
  const S = door.data;
  const sent = (letters.data ?? []).find((l) => l.doorId === id);

  const head = <Header kicker={t('1-QADAM · SANA')} title={t('Qaysi kun?')} sub={t('Har sanada bitta oʻrin. Faqat bittasini tanlang.')} />;

  if (!S) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        {head}
        {door.isLoading ? (
          <View style={{ marginTop: 26, marginHorizontal: 18, gap: 14 }}>
            {[0, 1, 2].map((i) => <Skeleton key={i} h={104} r={5} />)}
          </View>
        ) : (
          <Status error={door.error ?? new Error('Eshik topilmadi')} onRetry={() => door.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
        )}
      </View>
    );
  }

  const di = Math.min(sel ?? 0, Math.max(0, S.dates.length - 1));
  // letters spread across dates (the first date is always the most wanted)
  const notes = S.dates.map((_, i) => (i === 0 ? S.letters : Math.round(S.letters * (i === 1 ? 0.38 : 0.15 / (i - 1)))));
  const picked = S.dates[di];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: barH + 16 }} showsVerticalScrollIndicator={false}>
        {head}
        {/* step dots */}
        <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 22, marginTop: 16 }}>
          <View style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: C.amber }} />
          <View style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: C.line16 }} />
        </View>

        <View style={{ marginTop: 22, marginHorizontal: 18, gap: 14 }}>
          {S.dates.map((d, i) => {
            const on = i === di;
            const ink = on ? C.ticketInk : C.ink;
            return (
              <Animated.View key={d.iso || i} entering={FadeInDown.delay(i * 50).duration(260)}>
                <Press onPress={() => setDraftDate(id, i)} scale={0.98} accessibilityLabel={`${d.d} ${d.m}`}
                  style={{
                    height: 104, flexDirection: 'row', borderRadius: 5, backgroundColor: on ? C.cream : 'rgba(23,17,14,.6)',
                    borderWidth: 1, borderColor: on ? C.amberSoft : 'rgba(228,182,115,.3)',
                    boxShadow: on ? '0 14px 28px -12px rgba(228,182,115,.45)' : undefined,
                  }}>
                  <View style={{ width: 86, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                    <Text style={{ fontFamily: F.block, fontSize: 44, lineHeight: 46, color: ink }}>{d.d}</Text>
                    <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: ink }}>{d.m}</Text>
                  </View>
                  <Dashed vertical color={on ? C.paperDash : 'rgba(228,182,115,.3)'} />
                  <View style={{ flex: 1, paddingLeft: 16, paddingRight: 6, justifyContent: 'center', gap: 5 }}>
                    <Text style={{ fontFamily: F.serif, fontSize: 21, lineHeight: 23, color: ink }}>{t(d.w)}</Text>
                    <Text style={{ fontFamily: F.monoBold, fontSize: 11, color: ink }}>{S.startTime} — {S.endTime}</Text>
                    <Text style={{ fontFamily: F.mono, fontSize: 11, color: on ? C.paperMuted : C.muted }}>{t('{n} xat · 1 oʻrin', { n: notes[i] })}</Text>
                  </View>
                  <View style={{ width: 56, alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{
                      width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center',
                      borderWidth: 1.5, borderColor: on ? C.ticketInk : 'rgba(241,231,216,.4)', backgroundColor: on ? C.ticketInk : 'transparent',
                    }}>
                      {on && <Icon name="check" size={15} color={C.cream} strokeWidth={2.4} />}
                    </View>
                  </View>
                  {/* punched notches on the stub line */}
                  <View style={{ position: 'absolute', left: 76, top: -10, width: 20, height: 20, borderRadius: 10, backgroundColor: C.bg }} />
                  <View style={{ position: 'absolute', left: 76, bottom: -10, width: 20, height: 20, borderRadius: 10, backgroundColor: C.bg }} />
                  {i === 0 && (
                    <View style={{ position: 'absolute', right: 10, top: 8, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 3, backgroundColor: on ? 'rgba(28,26,23,.08)' : 'rgba(228,182,115,.12)' }}>
                      <Text style={{ fontFamily: F.monoBold, fontSize: 8, letterSpacing: 1, color: on ? C.paperMuted : C.amber }}>{t('ENG TALABGIR')}</Text>
                    </View>
                  )}
                </Press>
              </Animated.View>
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

      <BottomBar onHeight={setBarH}>
        {sent ? (
          <Btn kind="outline" label={t('XATINGIZNI KOʻRISH')} textStyle={{ letterSpacing: 2 }} onPress={() => router.push(`/sealed/${sent.id}`)} />
        ) : (<>
          {!!picked && (
            <Text style={{ textAlign: 'center', fontFamily: F.mono, fontSize: 11, color: C.muted, marginBottom: 10 }}>
              {t('Tanlandi')}: {picked.ws}, {+picked.d}-{picked.m.toLowerCase()} · {S.startTime} · {fmt(S.amount)} {t('soʻm')}
            </Text>
          )}
          <Btn label={t('XAT YOZISHGA')} iconRight="arrow-right" textStyle={{ letterSpacing: 2.4 }}
            onPress={() => { setDraftDate(id, di); router.push(`/letter/${id}`); }} />
        </>)}
      </BottomBar>
    </View>
  );
}
