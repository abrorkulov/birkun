import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { Dashed, PseudoQR } from '@/components/Ticket';
import { Btn, Status } from '@/components/ui';
import { Header, IconBtn, Press, Skeleton } from '@/components/kit';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { addToCalendar, openMaps, shareText } from '@/lib/actions';
import { useTicket } from '@/lib/queries';
import { useUI } from '@/store/ui';

const BG = '#0f1511';
const GREY = '#8a8070';

/** Screen 48 · Premium ticket — design-ref/screens.html L268 */
export default function PTicket() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const ins = useSafeAreaInsets();
  const say = useUI((s) => s.say);
  const q = useTicket(id);
  const T0 = q.data;

  const home = () => router.navigate('/home');
  const back = () => (router.canGoBack() ? router.back() : home());
  const share = () => {
    if (!T0) return;
    shareText(
      t('BirKun chiptam: {title} · {date} · {time}', { title: T0.door.title, date: T0.dateLabel, time: T0.time }) + ` · № ${T0.serial}`,
      t('Matn nusxalandi'),
      T0.door.title,
    );
  };
  const head = (
    <Header onBack={back} title={t('Chiptangiz')}
      right={<IconBtn icon="share" label={t('Ulashish')} onPress={share} />} />
  );

  if (!T0) {
    return (
      <View style={{ flex: 1, backgroundColor: BG }}>
        {head}
        {q.isLoading ? (
          <View style={{ padding: 22 }}><Skeleton h={520} r={10} /></View>
        ) : (
          <Status error={q.error ?? new Error('Chipta topilmadi')} onRetry={() => q.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
        )}
      </View>
    );
  }

  const D = T0.door;
  const used = T0.status !== 'active';
  const tfields: [string, string][] = [
    [t('SANA'), T0.dateLabel],
    [t('YIGʻILISH'), T0.time],
    [t('JOY'), D.place],
    [t('USTA'), D.masterShort],
    [t('KIYIM'), D.dress],
    [t('OʻRIN'), '1 / 1'],
  ];
  const seed = [...T0.serial].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const calendar = () => {
    const okCal = addToCalendar({
      title: `BirKun · ${D.title}`, dateLabel: T0.dateLabel, start: T0.time, end: D.endTime, place: D.place,
      details: `${D.master} · № ${T0.serial}`,
    });
    if (!okCal) say(t('Sanani aniqlab boʻlmadi'));
  };

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <ScrollView contentContainerStyle={{ paddingBottom: Math.max(ins.bottom, 16) + 24 }} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }} tintColor={C.amber} />}>
        {head}
        {/* ticket stock */}
        <Animated.View entering={FadeInDown.duration(320)} style={{
          marginTop: 18, marginHorizontal: 22, borderRadius: 10, backgroundColor: C.ticket,
          boxShadow: '0 30px 40px -20px rgba(0,0,0,.8)', opacity: used ? 0.75 : 1,
        }}>
          <View style={{ paddingTop: 18, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
            <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: GREY }}>{t('BIRKUN · BIR KUNLIK CHIPTA')}</Text>
            <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: GREY }}>№ {T0.serial}</Text>
          </View>

          {/* SIZ ——— CODE */}
          <View style={{ paddingTop: 16, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View>
              <Text style={{ fontFamily: F.block, fontSize: 56, lineHeight: 54, color: C.ticketInk }}>{t('SIZ')}</Text>
              <Text style={{ fontFamily: F.mono, fontSize: 10, color: GREY }}>{t('hozirgi hayot')}</Text>
            </View>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Dashed color={GREY} thickness={1} style={{ flex: 1, alignSelf: 'center' }} />
              <Icon name={D.icon} size={16} color={C.ticketInk} />
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontFamily: F.block, fontSize: 56, lineHeight: 54, color: C.green }}>{D.code}</Text>
              <Text style={{ fontFamily: F.mono, fontSize: 10, color: GREY }}>{D.codeSub}</Text>
            </View>
          </View>

          {/* fields */}
          <View style={{ marginTop: 20, marginHorizontal: 20, flexDirection: 'row', flexWrap: 'wrap', rowGap: 14, columnGap: 16 }}>
            {tfields.map(([k, v]) => (
              <View key={k} style={{ width: '45%', flexGrow: 1, gap: 4 }}>
                <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: GREY }}>{k}</Text>
                <Text style={{ fontFamily: F.sansBold, fontSize: 14, lineHeight: 18, color: C.ticketInk }}>{v}</Text>
              </View>
            ))}
          </View>

          {/* tear line */}
          <View style={{ marginTop: 22 }}>
            <Dashed color="#d6ccb8" />
            <View style={{ position: 'absolute', left: -11, top: -12, width: 22, height: 22, borderRadius: 11, backgroundColor: BG }} />
            <View style={{ position: 'absolute', right: -11, top: -12, width: 22, height: 22, borderRadius: 11, backgroundColor: BG }} />
          </View>

          {/* QR + gate note + stamp (kept off the serial) */}
          <View style={{ paddingVertical: 22, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 18 }}>
            <View style={{ padding: 5, borderWidth: 1, borderColor: '#d6ccb8' }}>
              <PseudoQR size={96} seed={seed} />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={{ fontFamily: F.block, fontSize: 22, lineHeight: 24, color: C.ticketInk }}>{D.roman} · {t('ESHIK')}</Text>
              <Text style={{ fontFamily: F.sans, fontSize: 12, lineHeight: 18, color: '#5f584d' }}>
                {t('Chiptani darvozada koʻrsating. Usta sizni {time} da kutadi.', { time: T0.time })}
              </Text>
              <Animated.View entering={ZoomIn.delay(300).duration(240)} style={{
                alignSelf: 'flex-start', marginTop: 4, transform: [{ rotate: '-8deg' }],
                paddingVertical: 2, paddingHorizontal: 7, borderWidth: 2, borderColor: used ? 'rgba(138,128,112,.7)' : 'rgba(31,122,74,.7)',
              }}>
                <Text style={{ fontFamily: F.block, fontSize: 14, letterSpacing: 1.8, color: used ? 'rgba(138,128,112,.9)' : 'rgba(31,122,74,.85)' }}>
                  {used ? t('ISHLATILGAN') : t('TOʻLANDI')}
                </Text>
              </Animated.View>
            </View>
          </View>
        </Animated.View>

        {/* actions */}
        <View style={{ marginTop: 18, marginHorizontal: 22, flexDirection: 'row', gap: 10 }}>
          <Btn kind="cream" label={t('Kalendarga')} icon="calendar-plus" height={50} onPress={calendar} style={{ flex: 1 }} textStyle={{ letterSpacing: 0.6, fontSize: 12 }} />
          <Btn kind="ghost" label={t('Yoʻnalish')} icon="map-pin" height={50} onPress={() => openMaps(D.place)} style={{ flex: 1 }} textStyle={{ letterSpacing: 0.6, fontSize: 12, color: C.ink }} />
        </View>
        <View style={{ marginTop: 18, marginHorizontal: 22, flexDirection: 'row', justifyContent: 'center', gap: 28 }}>
          <Press onPress={() => router.navigate('/ticket')} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="ticket" size={15} color={C.amber} />
            <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: C.amber }}>{t('Barcha chiptalar')}</Text>
          </Press>
          <Press onPress={home} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="door-open" size={15} color={C.amber} />
            <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: C.amber }}>{t('Bosh sahifaga')}</Text>
          </Press>
        </View>
      </ScrollView>
    </View>
  );
}
