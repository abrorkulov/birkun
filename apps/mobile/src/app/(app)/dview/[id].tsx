import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linear, Radial } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Stamp } from '@/components/Paper';
import { Header, Press, Section, Skeleton } from '@/components/kit';
import { Btn, Status } from '@/components/ui';
import { ImageViewer, TONE, disputeStatus, dshort, useRefresh } from '@/components/profile/shared';
import { C, F, R } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { fmt } from '@/lib/format';
import { K, useAct, useDispute } from '@/lib/queries';
import type { Dispute } from '@/lib/types';
import { useUI } from '@/store/ui';
import { useQueryClient } from '@tanstack/react-query';

/** radial-gradient(100% 80% at 80% 0%, X, #0f0b09) tint per outcome */
const TINT = { amber: '#2a1d13', blue: '#18202e', green: '#163222', red: '#3d171a', dim: '#1d1714' } as const;

/** Screen 45 · Soʻrov — design-ref/screens.html L346 */
export default function DView() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const confirm = useUI((s) => s.confirm);
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const q = useDispute(id);
  const refresh = useRefresh(q.refetch);
  const cancel = useAct(api.disputes.cancel, [K.disputes]);
  const [view, setView] = useState<string | null>(null);
  const d = q.data;

  const askCancel = (x: Dispute) => confirm({
    title: t('Soʻrovni bekor qilasizmi?'),
    body: t('Kotibiyat bu ariza boʻyicha ishni toʻxtatadi. Kerak boʻlsa, keyin yangisini yozasiz.'),
    ok: t('BEKOR QILISH'),
    cancel: t('QOLDIRISH'),
    danger: true,
    onOk: () => cancel.mutate(x.id, {
      onSuccess: (nd) => { qc.setQueryData(K.dispute(x.id), nd); say(t('Soʻrov bekor qilindi')); },
    }),
  });

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView refreshControl={refresh} contentContainerStyle={{ paddingBottom: 40 + ins.bottom }} showsVerticalScrollIndicator={false}>
        <Header kicker={t('NIZO VA QAYTARISH')} title={t('Soʻrov {id}', { id })} />

        {!d ? (
          q.error ? <Status error={q.error} onRetry={() => q.refetch()} /> : (
            <View style={{ padding: 22, gap: 18 }}>
              <Skeleton h={150} r={R.md} />
              <Skeleton w="40%" h={10} />
              <Skeleton h={60} />
              <Skeleton h={60} />
            </View>
          )
        ) : (() => {
          const st = disputeStatus(d.status, t);
          const col = TONE[st.tone];
          return (
            <View style={{ paddingTop: 18, gap: 22 }}>
              {/* summary */}
              <Animated.View entering={FadeInDown.duration(260)} style={{ marginHorizontal: 22 }}>
                <View style={{ paddingVertical: 22, paddingHorizontal: 20, gap: 8, borderRadius: R.md, borderWidth: 1, borderColor: C.hair, overflow: 'hidden' }}>
                  <Radial cx={0.8} cy={0} rx={1} ry={0.8} stops={[[TINT[st.tone], 0], [C.bg, 1]]} />
                  <Text style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.62, color: C.muted, paddingRight: 110 }}>{t(d.kind).toUpperCase()}</Text>
                  <Text style={{ fontFamily: F.serif, fontSize: 27, lineHeight: 30, color: C.ink, paddingRight: 100 }}>{d.title}</Text>
                  <Text style={{ fontFamily: F.monoBold, fontSize: 15, color: C.amber }}>{fmt(d.amount)} {t('soʻm')}</Text>
                  <View style={{ flexDirection: 'row', gap: 14, paddingTop: 6 }}>
                    <Text style={{ fontFamily: F.mono, fontSize: 11, color: C.dim }}>{t(d.orderKind === 'payment' ? 'Premium' : 'Ish kuni')}</Text>
                    <Text style={{ fontFamily: F.mono, fontSize: 11, color: C.dim }}>{dshort(d.createdAt, t)}</Text>
                  </View>
                  <Stamp text={st.label} color={col} rotate={-8} size={15}
                    style={{ position: 'absolute', top: 20, right: 14, maxWidth: 120, backgroundColor: 'rgba(15,11,9,.35)' }} />
                </View>
              </Animated.View>

              {/* timeline */}
              <Animated.View entering={FadeInDown.delay(60).duration(260)} style={{ gap: 12 }}>
                <Section title={t('JARAYON')} />
                <View style={{ paddingHorizontal: 22 }}>
                  {d.log.map((l, i) => {
                    const last = i === d.log.length - 1;
                    return (
                      <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
                        <View style={{ width: 16, alignItems: 'center' }}>
                          <View style={{
                            width: last ? 11 : 9, height: last ? 11 : 9, marginTop: 3, borderRadius: 6, backgroundColor: last ? col : '#4d4237',
                            boxShadow: last ? `0 0 0 4px ${col}22` : undefined,
                          }} />
                          {!last && <View style={{ position: 'absolute', top: 16, bottom: 0, width: 1, backgroundColor: 'rgba(241,231,216,.12)' }} />}
                        </View>
                        <View style={{ flex: 1, minWidth: 0, gap: 3, paddingBottom: last ? 0 : 18 }}>
                          <Text style={{ fontFamily: F.mono, fontSize: 10, color: C.dim }}>{l.at}</Text>
                          <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 20.3, color: last ? C.ink : C.muted }}>{t(l.t)}</Text>
                        </View>
                      </View>
                    );
                  })}
                  {st.open && (
                    <View style={{ flexDirection: 'row', gap: 12, paddingTop: 18, opacity: 0.6 }}>
                      <View style={{ width: 16, alignItems: 'center' }}>
                        <View style={{ width: 9, height: 9, marginTop: 3, borderRadius: 5, borderWidth: 1, borderColor: C.dim }} />
                      </View>
                      <Text style={{ flex: 1, fontFamily: F.serifItalic, fontSize: 15, color: C.muted }}>{t('Kotibiyat qarori kutilmoqda…')}</Text>
                    </View>
                  )}
                </View>
              </Animated.View>

              {/* user's words + attachment */}
              <Animated.View entering={FadeInDown.delay(120).duration(260)} style={{ gap: 12 }}>
                <Section title={t('ARIZANGIZ')} />
                <View style={{ marginHorizontal: 22, paddingVertical: 14, paddingHorizontal: 16, gap: 12, borderRadius: R.xs, overflow: 'hidden' }}>
                  <Linear angle={170} stops={[[C.paper, 0], [C.paper2, 1]]} />
                  <Text style={{ fontFamily: F.fellItalic, fontSize: 16, lineHeight: 23, color: C.paperInk }}>“{d.text}”</Text>
                  {!!d.attachment && (
                    <Press onPress={() => setView(d.attachment ?? null)} scale={0.98} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <View style={{ width: 64, height: 64, borderRadius: R.sm, overflow: 'hidden', borderWidth: 1, borderColor: C.paperLine }}>
                        <Image source={{ uri: d.attachment }} style={{ width: 64, height: 64 }} contentFit="cover" />
                      </View>
                      <View style={{ flex: 1, gap: 3 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Icon name="paperclip" size={13} color={C.paperMuted} />
                          <Text style={{ fontFamily: F.monoBold, fontSize: 10, letterSpacing: 1.2, color: C.paperMuted }}>{t('ILOVA')}</Text>
                        </View>
                        <Text style={{ fontFamily: F.fell, fontSize: 14, color: C.paperInk }}>{t('Kattalashtirish uchun bosing')}</Text>
                      </View>
                    </Press>
                  )}
                </View>
              </Animated.View>

              <View style={{ paddingHorizontal: 22, gap: 12 }}>
                <Btn kind="outline" icon="message-circle" label={t('KOTIBIYATGA YOZISH')} onPress={() => router.push('/chat')} />
                {st.open && (
                  <Press onPress={() => askCancel(d)} disabled={cancel.isPending} style={{
                    alignSelf: 'center', height: 44, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 8, opacity: cancel.isPending ? 0.5 : 1,
                  }}>
                    <Icon name="x" size={14} color={C.redPale} />
                    <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: C.redPale }}>{t('Soʻrovni bekor qilish')}</Text>
                  </Press>
                )}
              </View>
            </View>
          );
        })()}
      </ScrollView>
      <ImageViewer uri={view} onClose={() => setView(null)} />
    </View>
  );
}
