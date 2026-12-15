import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linear } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Dashed } from '@/components/Ticket';
import { Status, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { fmt } from '@/lib/format';
import { useBooking, useCards } from '@/lib/queries';
import { useUI } from '@/store/ui';

const BG = '#0f1511';
const close = () => (router.canGoBack() ? router.back() : router.replace('/home'));

/** Screen · Ish haqi varaqasi — design-ref/screens.html L146 */
export default function Wage() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { setCat, setHome } = useUI();
  const booking = useBooking(id);
  const cards = useCards();
  const b = booking.data;
  const d = b?.door;

  if (!b || !d) {
    return (
      <View style={{ flex: 1, backgroundColor: BG, paddingTop: ins.top }}>
        <Pressable hitSlop={12} onPress={close} style={{ margin: 22 }}><Icon name="x" size={22} /></Pressable>
        <Status loading={booking.isLoading} error={booking.error} onRetry={() => booking.refetch()} />
      </View>
    );
  }

  const done = b.status === 'done';
  const r = b.receipt;
  const lines: [string, string, string][] = [
    [t('Ish haqi · {n} soat', { n: d.hours }), fmt(r.wage), C.paperInk],
    [t('Usta bonusi'), '+' + fmt(r.bonus), C.green],
    [t('BirKun xizmati · 5%'), '−' + fmt(r.fee), C.red],
  ];
  const card = (cards.data ?? []).find((c) => c.id === b.payoutCardId);
  const masterLast = d.master.split(' ').slice(-1)[0];

  const kicker = done ? d.endStamp : b.status === 'cancelled' ? t('BEKOR QILINGAN') : `${d.dateLabel.toUpperCase()} · ${d.startTime}`;
  const title = done ? t('Kun yakunlandi') : b.status === 'cancelled' ? t('Bron bekor qilindi') : t('Kutilayotgan ish haqi');
  const sub = done ? t('{m} ishingizni tasdiqladi.', { m: masterLast }) : b.status === 'cancelled' ? t('Bu smena uchun ish haqi hisoblanmaydi.') : t('Smena tugagach, usta ishingizni tasdiqlaydi.');

  const moreJobs = () => { tap(); setCat(2); router.navigate('/catalog'); };
  const toPremium = () => { tap(); setHome({ homeMode: 'premium', homeIdx: 0 }); router.navigate('/home'); };
  const btnBottom = Math.max(ins.bottom, 16) + 24;

  return (
    <View style={{ flex: 1, backgroundColor: BG, paddingTop: ins.top }}>
      <ScrollView contentContainerStyle={{ paddingBottom: btnBottom + 54 + 14 + 20 + 24 }} showsVerticalScrollIndicator={false}>
        <View style={{ paddingTop: 10, paddingHorizontal: 22, flexDirection: 'row' }}>
          <Pressable hitSlop={12} onPress={() => { tap(); close(); }}><Icon name="x" size={22} /></Pressable>
        </View>

        <View style={{ paddingTop: 14, paddingHorizontal: 28, gap: 8 }}>
          <Text style={{ fontFamily: F.monoBold, fontSize: 10, letterSpacing: 2, color: b.status === 'cancelled' ? C.redPale : C.greenSoft }}>{kicker}</Text>
          <Text style={{ fontFamily: F.serif, fontSize: 34, lineHeight: 35.7, color: C.ink }}>{title}</Text>
          <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 22.4, color: '#a9b8ad' }}>{sub}</Text>
        </View>

        {/* receipt */}
        <View style={{ marginTop: 24, marginHorizontal: 22, paddingTop: 22, paddingHorizontal: 20, paddingBottom: 26, gap: 14, boxShadow: '0 16px 30px -12px rgba(0,0,0,.7)' }}>
          <Linear stops={[['#f6eddb', 0], ['#eadbc0', 1]]} />
          <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.8, color: C.paperMuted }}>{t('BIRKUN · ISH HAQI VARAQASI')}</Text>
          {lines.map(([k, v, c]) => (
            <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
              <Text style={{ flexShrink: 1, fontFamily: F.sans, fontSize: 15, color: C.paperInk }}>{k}</Text>
              <Text style={{ fontFamily: F.monoBold, fontSize: 15, color: c }}>{v}</Text>
            </View>
          ))}
          <Dashed thickness={1.5} color={C.paperLine} />
          <View style={{ gap: 4, paddingRight: 100 }}>
            <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.44, color: C.paperMuted }}>
              {card ? `${t('JAMI · KARTAGA')} •••• ${card.last4}` : t('JAMI')}
            </Text>
            <Text style={{ fontFamily: F.block, fontSize: 34, lineHeight: 34, color: C.green }}>{fmt(r.total)} soʻm</Text>
          </View>

          {/* paid stamp */}
          {done && (
            <View pointerEvents="none" style={{
              position: 'absolute', right: 12, bottom: 14, width: 88, height: 88, borderRadius: 44, borderWidth: 3, borderColor: C.green,
              alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-14deg' }], opacity: 0.85,
            }}>
              <View style={{ position: 'absolute', left: 4, top: 4, right: 4, bottom: 4, borderRadius: 40, borderWidth: 1.5, borderColor: C.green }} />
              <Text style={{ fontFamily: F.block, fontSize: 17, lineHeight: 17, letterSpacing: 1.36, color: C.green, textAlign: 'center' }}>{t('TOʻLANDI')}</Text>
              <Text style={{ fontFamily: F.monoBold, fontSize: 8, letterSpacing: 0.96, color: C.green }}>{d.endRoman}</Text>
            </View>
          )}
        </View>

        {/* master quote */}
        {done && !!d.quote && (
          <View style={{ marginTop: 36, marginHorizontal: 28, gap: 6 }}>
            <Text style={{ fontFamily: F.fellItalic, fontSize: 20, lineHeight: 27, color: C.ink }}>{d.quote}</Text>
            <Text style={{ fontFamily: F.mono, fontSize: 11, color: '#8fa596' }}>{t('— {s}, USTA', { s: d.sign || d.masterShort })}</Text>
          </View>
        )}
      </ScrollView>

      <View style={{ position: 'absolute', left: 22, right: 22, bottom: btnBottom, gap: 14 }}>
        <Pressable onPress={toPremium} hitSlop={8}>
          <Text style={{ textAlign: 'center', fontFamily: F.sansMedium, fontSize: 13, color: C.amber }}>{t('Premium eshiklarni koʻrish')}</Text>
        </Pressable>
        <Pressable onPress={moreJobs}
          style={({ pressed }) => ({ height: 54, alignItems: 'center', justifyContent: 'center', backgroundColor: C.green, opacity: pressed ? 0.85 : 1 })}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 12, letterSpacing: 2.4, color: C.onGreen }}>{t('YANA ISH KUNI')}</Text>
        </Pressable>
      </View>
    </View>
  );
}
