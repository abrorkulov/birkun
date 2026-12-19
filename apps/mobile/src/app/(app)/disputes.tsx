import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { Card, Empty, Header, Pill, Section, SkeletonList } from '@/components/kit';
import { Btn, Status } from '@/components/ui';
import { TONE, disputeStatus, dshort, useRefresh } from '@/components/profile/shared';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { fmt } from '@/lib/format';
import { useDisputes } from '@/lib/queries';

/** Screen 43 · Nizo va qaytarish — design-ref/screens.html L319 */
export default function Disputes() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const q = useDisputes();
  const refresh = useRefresh(q.refetch);
  const list = q.data ?? [];
  const steps = [t('Ariza yozasiz'), t('Kotibiyat 24 soatda koʻradi'), t('Pul 1–3 kunda kartada')];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView refreshControl={refresh} contentContainerStyle={{ paddingBottom: 40 + ins.bottom, gap: 18 }} showsVerticalScrollIndicator={false}>
        <Header
          kicker={t('KOTIBIYAT')}
          title={t('Nizo va qaytarish')}
          sub={t('Pul, sana yoki smena boʻyicha muammo boʻlsa — ariza yozing. Kotibiyat 24 soat ichida koʻrib chiqadi.')}
        />

        {/* how it works */}
        <View style={{ paddingHorizontal: 22 }}>
          <Card pad={0} style={{ flexDirection: 'row' }}>
            {steps.map((s, i) => (
              <View key={s} style={{ flex: 1, padding: 12, gap: 6, borderLeftWidth: i ? 1 : 0, borderLeftColor: C.line }}>
                <Text style={{ fontFamily: F.serif, fontSize: 26, lineHeight: 28, color: C.amber }}>{i + 1}</Text>
                <Text style={{ fontFamily: F.sans, fontSize: 11.5, lineHeight: 16, color: '#cbbba6' }}>{s}</Text>
              </View>
            ))}
          </Card>
        </View>

        <View style={{ paddingHorizontal: 22 }}>
          <Btn label={t('YANGI SOʻROV')} icon="plus" onPress={() => router.push('/dnew')} />
        </View>

        <Section title={t('MENING SOʻROVLARIM')} style={{ paddingTop: 6 }} />

        {q.isLoading ? <SkeletonList rows={3} /> : q.error && !q.data ? (
          <Status error={q.error} onRetry={() => q.refetch()} />
        ) : list.length === 0 ? (
          <Empty icon="scale" title={t('Soʻrovlar yoʻq')} text={t('Hozircha soʻrovlar yoʻq. Muammo boʻlsa — yuqoridagi tugma orqali ariza yozing.')} />
        ) : (
          <View style={{ paddingHorizontal: 22, gap: 10 }}>
            {list.map((d, i) => {
              const st = disputeStatus(d.status, t);
              const last = d.log[d.log.length - 1];
              return (
                <Animated.View key={d.id} entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(260)}>
                  <Card onPress={() => router.push(`/dview/${d.id}`)} accent={st.open ? 'amber' : undefined} style={{ gap: 8, opacity: d.status === 'bekor' ? 0.65 : 1 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <Text style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.44, color: C.muted }}>{t(d.kind).toUpperCase()}</Text>
                      <Pill label={st.label} color={TONE[st.tone]} />
                    </View>
                    <Text style={{ fontFamily: F.serif, fontSize: 20, lineHeight: 23, color: C.ink }}>{d.title}</Text>
                    {!!last && (
                      <Text numberOfLines={1} style={{ fontFamily: F.sans, fontSize: 12.5, color: C.muted }}>{t(last.t)}</Text>
                    )}
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 2 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={{ fontFamily: F.mono, fontSize: 11, color: C.dim }}>{d.id} · {dshort(d.createdAt, t)}</Text>
                        {!!d.attachment && <Icon name="paperclip" size={12} color={C.dim} />}
                      </View>
                      <Text style={{ fontFamily: F.monoBold, fontSize: 12, color: C.amber }}>{fmt(d.amount)} {t('soʻm')}</Text>
                    </View>
                  </Card>
                </Animated.View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
