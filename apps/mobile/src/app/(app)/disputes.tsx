import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Icon } from '@/components/Icon';
import { disputeStatus, dshort } from '@/lib/account';
import { Backdrop } from '@/components/v3/Backdrop';
import { BottomBar, Btn, Empty, Header, Skeleton, Status, Tap, Title } from '@/components/v3';
import { BAR_SPACE, Crumb, DashLine, GroupLabel, PAD, RoundStamp, StatusPill, useRefresh } from '@/components/v3/profile/kit';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { fmt } from '@/lib/format';
import { useDisputes } from '@/lib/queries';

/** Disputes and refunds: how it works, the user's requests with a filter, new request. */
export default function Disputes() {
  const t = useT();
  const q = useDisputes();
  const refresh = useRefresh(q.refetch);
  const [f, setF] = useState(0);
  const list = q.data ?? [];
  const isOpen = (s: (typeof list)[number]['status']) => disputeStatus(s, t).open;
  const open = list.filter((d) => isOpen(d.status));
  const shown = f === 0 ? list : f === 1 ? open : list.filter((d) => !isOpen(d.status));
  const refunded = list.filter((d) => d.status === 'qaytarildi' || d.status === 'qisman').length;
  const steps = [t('Ariza yozasiz'), t('Kotibiyat 24 soatda koʻradi'), t('Pul 1–3 kunda kartada')];
  const filters = [
    [t('Hammasi'), list.length],
    [t('Ochiq'), open.length],
    [t('Yopiq'), list.length - open.length],
  ] as const;

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <Backdrop kind="tiles" />
      <StatusBar style="dark" />
      <Header><Crumb top={t('Pasport · Soʻrovlar')} /></Header>
      <ScrollView refreshControl={refresh} contentContainerStyle={{ paddingBottom: BAR_SPACE + 10 }} showsVerticalScrollIndicator={false}>
        <View style={{ marginTop: 18, marginHorizontal: PAD, flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
          <Title a={t('Nizo va')} i={t('qaytarish')} size={34} style={{ flex: 1 }} />
          <RoundStamp size={96} ring={t('KOTIBIYAT JAVOBI')} big="24" small={t('soatda')} />
        </View>
        <Text style={{ marginTop: 10, marginHorizontal: PAD, fontFamily: TF.body, fontSize: 14, lineHeight: 20, color: P.ink2 }}>
          {t('Pul, sana yoki smena boʻyicha muammo boʻlsa — ariza yozing. Kotibiyat 24 soat ichida koʻrib chiqadi.')}
        </Text>

        {/* steps */}
        <View style={{ marginTop: 18, marginHorizontal: PAD, borderRadius: 24, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}`, paddingVertical: 16, paddingHorizontal: 10, flexDirection: 'row' }}>
          {steps.map((s, i) => (
            <View key={s} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
              <View style={{ width: '100%', flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>{i > 0 && <DashLine color={P.line} />}</View>
                <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: i === 2 ? P.ink : P.linen }}>
                  <Text style={{ fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: 12, color: i === 2 ? P.latte : P.ink }}>{`0${i + 1}`}</Text>
                </View>
                <View style={{ flex: 1 }}>{i < 2 && <DashLine color={P.line} />}</View>
              </View>
              <Text style={{ paddingHorizontal: 4, textAlign: 'center', fontFamily: TF.bodyMed, fontSize: 12, lineHeight: 16, color: P.ink }}>{s}</Text>
            </View>
          ))}
        </View>

        <GroupLabel style={{ marginTop: 26 }} right={refunded ? <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: P.coffee }}>{t('Qaytarildi: {n}', { n: refunded })}</Text> : undefined}>
          {t('Soʻrovlaringiz')}
        </GroupLabel>

        {q.isLoading ? (
          <View style={{ paddingHorizontal: PAD, gap: 10 }}>
            <Skeleton h={40} r={20} w={220} />
            <Skeleton h={118} r={24} />
            <Skeleton h={118} r={24} />
          </View>
        ) : q.error && !q.data ? (
          <Status error={q.error} onRetry={() => q.refetch()} />
        ) : list.length === 0 ? (
          <Empty scene="scales" title={t('Soʻrovlar yoʻq')} text={t('Hozircha soʻrovlar yoʻq. Muammo boʻlsa — pastdagi tugma orqali ariza yozing.')} />
        ) : (<>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: PAD, gap: 8 }}>
            {filters.map(([label, n], i) => {
              const on = f === i;
              return (
                <Tap key={label} onPress={() => setF(i)} role="tab" selected={on} label={label}
                  style={{ height: 40, borderRadius: 20, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: on ? P.ink : 'transparent', borderWidth: on ? 0 : 1, borderColor: P.line }}>
                  <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: on ? P.onDark : P.ink }}>{label}</Text>
                  <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: on ? P.latte : P.meta }}>{n}</Text>
                </Tap>
              );
            })}
          </ScrollView>
          <View style={{ marginTop: 12, paddingHorizontal: PAD, gap: 10 }}>
            {shown.length === 0 && (
              <Text style={{ paddingVertical: 24, textAlign: 'center', fontFamily: TF.displayMed, fontSize: 14, color: P.meta }}>{t('Bu yerda hozircha boʻsh')}</Text>
            )}
            {shown.map((d, i) => {
              const last = d.log[d.log.length - 1];
              return (
                <Animated.View key={d.id} entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(240)}>
                  <Tap onPress={() => router.push(`/dview/${d.id}`)} label={d.title} scale={0.98}
                    style={{ borderRadius: 24, padding: 16, gap: 8, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}`, opacity: d.status === 'bekor' ? 0.65 : 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.meta }}>{`№ ${d.id.slice(-6).toUpperCase()} · ${dshort(d.createdAt, t)}`}</Text>
                      <StatusPill s={d.status} />
                    </View>
                    <Text numberOfLines={2} style={{ fontFamily: TF.bodySemi, fontSize: 16, lineHeight: 21, color: P.ink }}>{d.title}</Text>
                    {!!last && <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 13, color: P.meta }}>{t(last.t)}</Text>}
                    <View style={{ marginTop: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={{ fontFamily: TF.bodyMed, fontSize: 12, color: P.ink2 }}>{t(d.kind)}</Text>
                        {!!d.attachment && <Icon name="paperclip" size={13} color={P.meta} />}
                      </View>
                      {d.amount > 0 && (
                        <Text style={{ fontFamily: TF.displaySemi, fontSize: 18, color: d.status === 'rad' ? P.faint : P.ink, textDecorationLine: d.status === 'rad' ? 'line-through' : 'none' }}>
                          {`${fmt(d.amount)} ${t('soʻm')}`}
                        </Text>
                      )}
                    </View>
                  </Tap>
                </Animated.View>
              );
            })}
          </View>
        </>)}
      </ScrollView>
      <BottomBar>
        <Btn label={t('Yangi soʻrov')} icon="plus" onPress={() => router.push('/dnew')} showArrow={false} />
      </BottomBar>
    </View>
  );
}
