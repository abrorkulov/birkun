import { useState, type ReactNode } from 'react';
import { Linking, RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Clipboard from 'expo-clipboard';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Path, Text as SvgText, TextPath } from 'react-native-svg';
import { Icon, type IconName } from '@/components/Icon';
import { Backdrop } from '@/components/v3/Backdrop';
import { Empty, Header, IconBtn, Skeleton, Status, Tap, FitText } from '@/components/v3';
import { dayHours, bigWord, hoursText, memoriesOf, MONTHS, shiftWindow, smallWord, uzParts, cityName } from '@/components/v3/work/helpers';
import { Fill } from '@/components/v3/work/parts';
import { dayText } from '@/components/v3/auth/words';
import { discOf } from '@/components/v3/disc/art';
import { Disc } from '@/components/v3/disc/Drawing';
import { G, P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { shareText } from '@/lib/actions';
import { fmt } from '@/lib/format';
import { useBooking, useTicket, useTickets } from '@/lib/queries';
import { useUI } from '@/store/ui';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/ticket'));
const p2 = (n: number) => String(n).padStart(2, '0');

/** Poster paints: Mokko, Karamel, Suyak. */
const THEMES = [
  { name: 'Mokko', bg: G.premium, ink: P.onDark, acc: P.latte, sub: P.onDark3, line: 'rgba(247,242,234,.16)', arc: 'rgba(231,203,169,.16)', dot: P.mocha2 },
  { name: 'Karamel', bg: G.job, ink: P.ink, acc: P.walnut, sub: '#4E3D31', line: 'rgba(46,33,26,.16)', arc: 'rgba(46,33,26,.1)', dot: P.caramelB },
  { name: 'Suyak', bg: P.white, ink: P.ink, acc: P.coffee, sub: P.ink2, line: P.line, arc: P.hairline, dot: P.white },
];

/** Round post-office stamp with text running along the circle. */
function Stamp({ color, day, mon, year }: { color: string; day: number; mon: string; year: number }) {
  return (
    <View style={{ width: 82, height: 82, transform: [{ rotate: '-10deg' }], alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={82} height={82} viewBox="0 0 82 82" style={{ position: 'absolute' }}>
        <Defs><Path id="recapStamp" d="M41 70 a29 29 0 1 1 0.01 0" /></Defs>
        <Circle cx={41} cy={41} r={39} stroke={color} strokeWidth={1.4} fill="none" />
        <Circle cx={41} cy={41} r={21} stroke={color} strokeWidth={1} fill="none" />
        <SvgText fill={color} fontSize={7.2} fontFamily={TF.bodySemi} letterSpacing={0.5}>
          <TextPath href="#recapStamp">{`KUN ALMASHINUVI · BIRKUN · ${year} ·`}</TextPath>
        </SvgText>
      </Svg>
      <Text style={{ fontFamily: TF.display, fontSize: 16, lineHeight: 18, color }}>{day}</Text>
      <Text style={{ fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: 8, letterSpacing: 0.2, color }}>{mon}</Text>
    </View>
  );
}

/** Xotira — a lived day as a poster: three paints, the numbers of the day, the master's words, and sharing. */
export default function Recap() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const q = useTicket(id);
  const list = useTickets();
  const tk = q.data;
  const booking = useBooking(tk?.bookingId ?? '');
  const [paint, setPaint] = useState<number | null>(null);

  const top = (right?: ReactNode) => (
    <Header back={false} right={right}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconBtn icon="x" onPress={goBack} label={t('Yopish')} />
        <View style={{ flex: 1 }}>
          {!!tk && <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 13, color: P.ink2 }}>{dayText(tk.dateLabel || tk.door.dateLabel, t)}</Text>}
          <Text numberOfLines={1} accessibilityRole="header" style={{ fontFamily: TF.bodySemi, fontSize: 16, color: P.ink }}>{t('Kun xotirasi')}</Text>
        </View>
      </View>
    </Header>
  );

  if (!tk || tk.status !== 'used') {
    return (
      <View style={{ flex: 1, backgroundColor: P.bone }}>
        <Backdrop kind="city" />
        <StatusBar style="dark" />
        {top()}
        {q.isLoading ? (
          <View style={{ alignItems: 'center', paddingTop: 16, gap: 16 }}><Skeleton w={300} h={520} r={28} /><Skeleton w={300} h={58} r={20} /></View>
        ) : !tk ? (
          <Status error={q.error ?? new Error('Chipta topilmadi')} onRetry={() => q.refetch()} style={{ marginTop: 60 }} />
        ) : tk.status === 'cancelled' ? (
          <Empty title={t('Bu kun boʻlib oʻtmadi')} text={t('Chipta bekor qilingan, shuning uchun xotira yoʻq.')}
            action={t('Boshqa kun tanlash')} onAction={() => router.navigate('/catalog')} style={{ marginTop: 60 }} />
        ) : (
          <Empty scene="photo" title={t('Xotira hali yozilmagan')} text={t('Kun oʻtib, usta tasdiqlagach, bu yerda uning posteri paydo boʻladi.')}
            action={t('Chiptani ochish')} onAction={() => router.replace(tk.kind === 'job' ? `/jticket/${tk.id}` : `/pticket/${tk.id}`)} style={{ marginTop: 60 }} />
        )}
      </View>
    );
  }

  const d = tk.door;
  const job = tk.kind === 'job';
  const th = THEMES[paint ?? (job ? 1 : 0)];
  const w = shiftWindow(d, tk, new Date(tk.createdAt));
  const no = Math.max(1, memoriesOf(list.data).findIndex((x) => x.id === tk.id) + 1);
  const day = uzParts(w?.start ?? new Date(tk.createdAt));
  const date = `${p2(day.d)}.${p2(day.m + 1)}.${day.y}`;
  const big = t(bigWord(d));
  const small = t(smallWord(d));
  const quote = (d.quote || '').replace(/^[“"«]|[”"»]$/g, '');
  const total = booking.data?.receipt.total;
  const stats = [
    { v: hoursText(dayHours(d)), k: t('soat') },
    { v: String(d.plan.length), k: t('bosqich') },
    job && total ? { v: fmt(total), k: t('soʻm maosh') } : { v: String(no), k: t('hayot') },
  ];
  const link = `birkun://recap/${tk.id}`;
  const text = `${t('Bir kun — {w}, {s}.', { w: big, s: small })}\n${date} · ${cityName(d.city)}\n${t('birkun ilovasida oʻtgan kunim.')}`;
  const actions: { icon: IconName; label: string; go: () => void }[] = [
    { icon: 'share', label: t('Ulashish'), go: () => { shareText(`${text}\n${link}`, t('Matn nusxalandi'), t('Kun xotirasi')); } },
    {
      icon: 'send', label: 'Telegram', go: () => {
        Linking.openURL(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`)
          .catch(() => useUI.getState().say(t('Telegram ochilmadi')));
      },
    },
    {
      icon: 'copy', label: t('Nusxalash'), go: () => {
        Clipboard.setStringAsync(`${text}\n${link}`).then(() => useUI.getState().say(t('Matn nusxalandi')), () => useUI.getState().say(t('Nusxalab boʻlmadi')));
      },
    },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <Backdrop kind="city" />
      <StatusBar style="dark" />
      {top(
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', height: 44, borderRadius: 22, backgroundColor: P.linen, paddingHorizontal: 3, alignItems: 'center' }}>
          {THEMES.map((x, i) => {
            const on = x === th;
            return (
              <Tap key={x.name} role="radio" selected={on} label={t(x.name)} onPress={() => setPaint(i)} style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: on ? P.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: x.dot, borderWidth: 1, borderColor: 'rgba(46,33,26,.12)' }} />
                </View>
              </Tap>
            );
          })}
        </View>,
      )}
      <ScrollView
        contentContainerStyle={{ alignItems: 'center', paddingTop: 16, paddingHorizontal: 22, paddingBottom: 28 + ins.bottom }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); list.refetch(); booking.refetch(); }} tintColor={P.coffee} colors={[P.coffee]} />}
      >
        <Animated.View entering={FadeInDown.duration(320)} style={{ width: '100%', maxWidth: 300, minHeight: 600, borderRadius: 28, boxShadow: '0 30px 50px -24px rgba(46,33,26,.6)' }}>
          <View style={{ flex: 1, borderRadius: 28, overflow: 'hidden', padding: 24, borderWidth: th.name === 'Suyak' ? 1 : 0, borderColor: P.hairline }}>
            <Fill color={th.bg} />
            <View style={{ position: 'absolute', right: -56, top: -56 }}><Disc kind={discOf(d.icon)} size={226} live="full" /></View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontFamily: TF.display, fontSize: 17, letterSpacing: -0.6, color: th.ink }}>birkun.</Text>
            </View>
            <Text style={{ fontFamily: TF.bodyBold, fontSize: 11, letterSpacing: 0.2, color: th.sub, marginTop: 104 }}>{t('BIR KUN —')}</Text>
            <FitText style={{ fontFamily: TF.display, fontSize: 58, lineHeight: 64, letterSpacing: -3, color: th.ink }}>{big}</FitText>
            <Text numberOfLines={2} style={{ fontFamily: TF.displayMed, fontSize: 18, lineHeight: 25, color: th.acc }}>{small}</Text>
            <Text numberOfLines={2} style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 10.5, lineHeight: 15, color: th.sub, marginTop: 9 }}>{date} · {d.startTime} – {d.endTime} · {cityName(d.city)}</Text>

            <View style={{ flexDirection: 'row', gap: 12, marginTop: 14, paddingVertical: 13, borderTopWidth: 1, borderBottomWidth: 1, borderColor: th.line }}>
              {stats.map((s, i) => (
                <View key={s.k} style={{ flex: i === 2 ? 1.6 : 1 }}>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: TF.display, fontSize: 22, lineHeight: 27, letterSpacing: -0.8, color: th.ink }}>{s.v}</Text>
                  <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 11, color: th.sub }}>{s.k}</Text>
                </View>
              ))}
            </View>
            <View style={{ gap: 7, marginTop: 13 }}>
              {d.plan.slice(0, 3).map((x, i) => (
                <View key={x.t + x.n} style={{ flexDirection: 'row', gap: 10 }}>
                  <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 10, lineHeight: 18, color: th.acc }}>{p2(i + 1)}</Text>
                  <Text numberOfLines={2} style={{ flex: 1, fontFamily: TF.body, fontSize: 13, lineHeight: 18, color: th.ink }}>{x.n}</Text>
                </View>
              ))}
            </View>

            <View style={{ flex: 1, minHeight: 16 }} />
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
              <View style={{ flex: 1, gap: 4 }}>
                {!!quote && <Text numberOfLines={4} style={{ fontFamily: TF.displayMed, fontSize: 14, lineHeight: 20, color: th.ink }}>“{quote}”</Text>}
                <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: TF.displayMed, fontSize: 18, lineHeight: 26, color: th.acc }}>{cityName(d.sign || d.masterShort)}</Text>
              </View>
              <Stamp color={th.acc} day={day.d} mon={t(MONTHS[day.m]).slice(0, 3).toUpperCase()} year={day.y} />
            </View>
          </View>
        </Animated.View>

        <View style={{ flexDirection: 'row', gap: 8, alignSelf: 'stretch', marginTop: 18 }}>
          {actions.map((x, i) => (
            <Tap key={x.icon} onPress={x.go} label={x.label} style={{ flex: 1, height: 58, borderRadius: 20, backgroundColor: i ? P.white : P.ink, alignItems: 'center', justifyContent: 'center', gap: 5, boxShadow: `0 1px 0 ${P.hairline}` }}>
              <Icon name={x.icon} size={17} color={i ? P.coffee : P.latte} />
              <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 12, color: i ? P.ink : P.onDark }}>{x.label}</Text>
            </Tap>
          ))}
        </View>
        <Tap onPress={() => router.push('/achievements')} label={t('Yutuqlar')} style={{ minHeight: 48, marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 }}>
          <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: P.ink, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={12} color={P.latte} /></View>
          <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.ink }}>{t('Kolleksiyaga qoʻshildi')} <Text style={{ fontFamily: TF.body, color: P.meta }}>· {t('{n}-xotira', { n: no })}</Text></Text>
        </Tap>
      </ScrollView>
    </View>
  );
}
