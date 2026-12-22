import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Icon } from '@/components/Icon';
import { disputeStatus, dshort } from '@/lib/account';
import { Backdrop } from '@/components/v3/Backdrop';
import { BottomBar, Btn, Header, Skeleton, Status, Tap } from '@/components/v3';
import { BAR_SPACE, BoxStamp, Crumb, Fill, GroupLabel, ImageViewer, PAD, Ring, useRefresh } from '@/components/v3/profile/kit';
import { useNow } from '@/components/v3/work/helpers';
import { G, P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { fmt } from '@/lib/format';
import { K, useAct, useDispute } from '@/lib/queries';
import type { Dispute } from '@/lib/types';
import { useUI } from '@/store/ui';

const H24 = 86_400_000;

/** One dispute: outcome stamp, 24-hour promise while open, timeline, the user's words, chat / cancel. */
export default function DView() {
  const t = useT();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const confirm = useUI((s) => s.confirm);
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const q = useDispute(id);
  const refresh = useRefresh(q.refetch);
  const cancel = useAct(api.disputes.cancel, [K.disputes]);
  const [view, setView] = useState<string | null>(null);
  const now = useNow(30_000);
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

  const st = d ? disputeStatus(d.status, t) : null;
  const bad = d?.status === 'rad' || d?.status === 'bekor';
  const paid = d?.status === 'qaytarildi' || d?.status === 'qisman' || d?.status === 'tolandi';

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <Backdrop kind="tiles" />
      <StatusBar style="dark" />
      <Header right={<Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: P.meta }}>{`№ ${id.slice(-6).toUpperCase()}`}</Text>}>
        <Crumb top={t('Soʻrovlar')} />
      </Header>
      <ScrollView refreshControl={refresh} contentContainerStyle={{ paddingBottom: BAR_SPACE + (st?.open ? 60 : 10) }} showsVerticalScrollIndicator={false}>
        {!d || !st ? (
          q.error ? <Status error={q.error} onRetry={() => q.refetch()} /> : (
            <View style={{ padding: PAD, gap: 16 }}>
              <Skeleton w="50%" h={12} />
              <Skeleton h={70} />
              <Skeleton h={120} r={26} />
              <Skeleton h={60} />
              <Skeleton h={60} />
            </View>
          )
        ) : (<>
          {/* title + stamp */}
          <Animated.View entering={FadeInDown.duration(240)} style={{ marginTop: 18, marginHorizontal: PAD, gap: 10 }}>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 11, letterSpacing: 0.2, color: P.meta }}>
              {`${t(d.kind).toUpperCase()} · ${dshort(d.createdAt, t).toUpperCase()}`}
            </Text>
            <Text style={{ fontFamily: TF.display, fontSize: d.title.length > 26 ? 27 : 32, lineHeight: d.title.length > 26 ? 31 : 35, letterSpacing: -0.9, color: P.ink }}>{d.title}</Text>
            <View style={{ marginTop: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <BoxStamp title={st.label} sub={t(d.orderKind === 'payment' ? 'Premium' : 'Ish kuni')} color={bad ? P.danger : P.coffee} />
              {d.amount > 0 && (
                <View style={{ flexShrink: 1, alignItems: 'flex-end', gap: 4 }}>
                  <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>
                    {st.open ? t('Kutilayotgan toʻlov') : paid ? t('Qaytarilgan summa') : t('Soʻrov summasi')}
                  </Text>
                  <Text style={{ fontFamily: TF.displaySemi, fontSize: 22, lineHeight: 26, textAlign: 'right', color: bad ? P.faint : P.ink, textDecorationLine: d.status === 'rad' ? 'line-through' : 'none' }}>
                    {fmt(d.amount)}<Text style={{ fontFamily: TF.body, fontSize: 13 }}> {t('soʻm')}</Text>
                  </Text>
                </View>
              )}
            </View>
          </Animated.View>

          {/* 24h promise */}
          {st.open && (() => {
            const left = Math.max(0, +new Date(d.createdAt) + H24 - now);
            const h = Math.floor(left / 3_600_000);
            const m = Math.floor((left % 3_600_000) / 60_000);
            return (
              <Animated.View entering={FadeInDown.delay(60).duration(240)}
                style={{ marginTop: 18, marginHorizontal: PAD, borderRadius: 26, overflow: 'hidden', padding: 18, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                <Fill color={G.premium} />
                <Ring size={76} stroke={4} value={left / H24} color={P.latte} track="rgba(231,203,169,.18)">
                  <Text style={{ fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: 16, color: P.onDark }}>{`${h}:${String(m).padStart(2, '0')}`}</Text>
                  <Text style={{ fontFamily: TF.body, fontSize: 10, color: P.onDark2 }}>{t('qoldi')}</Text>
                </Ring>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={{ fontFamily: TF.bodySemi, fontSize: 11, letterSpacing: 0.2, color: P.latte }}>{t('24 SOATLIK KAFOLAT')}</Text>
                  <Text style={{ fontFamily: TF.displayMed, fontSize: 17, lineHeight: 22, color: P.onDark }}>
                    {left ? t('Kotibiyat arizangizni 24 soat ichida koʻrib chiqadi.') : t('Muddat oʻtdi — kotibiyat tez orada javob beradi.')}
                  </Text>
                </View>
              </Animated.View>
            );
          })()}

          {/* timeline */}
          <GroupLabel style={{ marginTop: 26 }}>{t('Jarayon')}</GroupLabel>
          <View style={{ marginHorizontal: PAD, borderRadius: 24, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}`, paddingVertical: 16, paddingHorizontal: 16 }}>
            {d.log.map((l, i) => {
              const last = i === d.log.length - 1 && !st.open;
              const end = i === d.log.length - 1;
              return (
                <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ width: 16, alignItems: 'center' }}>
                    <View style={{ width: 10, height: 10, marginTop: 4, borderRadius: 5, backgroundColor: last ? (bad ? P.danger : P.coffee) : P.ink }} />
                    {(!end || st.open) && <View style={{ position: 'absolute', top: 18, bottom: 0, width: 1, backgroundColor: P.line }} />}
                  </View>
                  <View style={{ flex: 1, minWidth: 0, gap: 2, paddingBottom: end && !st.open ? 0 : 16 }}>
                    <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.meta }}>{l.at}</Text>
                    <Text style={{ fontFamily: end ? TF.bodySemi : TF.body, fontSize: 14, lineHeight: 20, color: P.ink }}>{t(l.t)}</Text>
                  </View>
                </View>
              );
            })}
            {st.open && (
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ width: 16, alignItems: 'center' }}>
                  <View style={{ width: 10, height: 10, marginTop: 4, borderRadius: 5, borderWidth: 1.5, borderColor: P.terra }} />
                </View>
                <Text style={{ flex: 1, fontFamily: TF.displayMed, fontSize: 13, color: P.meta }}>{t('Kotibiyat qarori kutilmoqda…')}</Text>
              </View>
            )}
          </View>

          {/* the user's words */}
          <GroupLabel style={{ marginTop: 26 }}>{t('Siz yozdingiz')}</GroupLabel>
          <View style={{ marginHorizontal: PAD, borderRadius: 24, backgroundColor: P.linen, padding: 18, gap: 14 }}>
            <Text style={{ fontFamily: TF.displayMed, fontSize: 16.5, lineHeight: 26, color: P.ink }}>“{d.text}”</Text>
            {!!d.attachment && (
              <Tap onPress={() => setView(d.attachment ?? null)} label={t('Rasmni koʻrish')} scale={0.98} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Image source={{ uri: d.attachment }} style={{ width: 64, height: 64, borderRadius: 14 }} contentFit="cover" />
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Icon name="paperclip" size={13} color={P.meta} />
                    <Text style={{ fontFamily: TF.bodySemi, fontSize: 11, letterSpacing: 0.2, color: P.meta }}>{t('ILOVA')}</Text>
                  </View>
                  <Text style={{ fontFamily: TF.body, fontSize: 14, color: P.ink2 }}>{t('Kattalashtirish uchun bosing')}</Text>
                </View>
              </Tap>
            )}
          </View>
        </>)}
      </ScrollView>
      {!!d && st && (
        <BottomBar style={{ gap: 4 }}>
          <Btn label={t('Kotibiyatga yozish')} icon="message-circle" onPress={() => router.push('/chat')} showArrow={false} />
          {st.open && (
            <Tap onPress={() => askCancel(d)} disabled={cancel.isPending} label={t('Soʻrovni bekor qilish')}
              style={{ height: 44, alignItems: 'center', justifyContent: 'center', opacity: cancel.isPending ? 0.5 : 1 }}>
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.danger }}>{t('Soʻrovni bekor qilish')}</Text>
            </Tap>
          )}
        </BottomBar>
      )}
      <ImageViewer uri={view} onClose={() => setView(null)} />
    </View>
  );
}
