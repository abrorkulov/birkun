import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Radial } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Dashed, PseudoQR, TicketStock } from '@/components/Ticket';
import { Status, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { fmt } from '@/lib/format';
import { useTicket } from '@/lib/queries';
import { useUI } from '@/store/ui';

const BG = '#0c100d';
const NOTCH_BG = '#12251a';
const GREY = '#8a8070';
const SOFT = '#a9b8ad';

const close = () => (router.canGoBack() ? router.back() : router.replace('/home'));
const seedOf = (s: string) => [...s].reduce((a, ch) => a + ch.charCodeAt(0), 0);

/** Screen · Ish kuni chiptasi — design-ref/screens.html L132 */
export default function JobTicket() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const say = useUI((s) => s.say);
  const ticket = useTicket(id);
  const tk = ticket.data;
  const d = tk?.door;

  const background = (<>
    <View style={[StyleSheet.absoluteFill, { backgroundColor: BG }]} />
    <Radial cx={0.5} cy={0.25} rx={1} ry={0.5} stops={[['#163222', 0], [BG, 0.75], [BG, 1]]} />
  </>);

  if (!tk || !d) {
    return (
      <View style={{ flex: 1, paddingTop: ins.top }}>
        {background}
        <Pressable hitSlop={12} onPress={close} style={{ margin: 22 }}><Icon name="x" size={22} /></Pressable>
        <Status loading={ticket.isLoading} error={ticket.error} onRetry={() => ticket.refetch()} />
      </View>
    );
  }

  const pay = `+${fmt(d.amount)} soʻm`;
  const fields: [string, string][] = [
    [t('SANA'), d.dateFull], [t('YIGʻILISH'), d.startTime], [t('JOY'), d.place],
    [t('USTA'), d.masterShort], [t('KIYIM'), d.dress], [t('SMENA'), `${d.startTime} — ${d.endTime}`],
  ];
  const toWage = () => { if (tk.bookingId) { tap(); router.push(`/wage/${tk.bookingId}`); } };
  const share = () => {
    tap();
    Share.share({
      message: t('BirKun · Ish kuni: {title}\n{date} · {time}\n{place}\nChipta № {serial}', {
        title: d.title, date: d.dateFull, time: d.startTime, place: d.place, serial: tk.serial,
      }),
    }).catch(() => {});
  };
  const inactive = tk.status !== 'active';
  const btnBottom = Math.max(ins.bottom, 16) + 24;

  return (
    <View style={{ flex: 1, paddingTop: ins.top }}>
      {background}
      <ScrollView contentContainerStyle={{ paddingBottom: btnBottom + 52 + 24 }} showsVerticalScrollIndicator={false}>
        {/* top bar */}
        <View style={{ paddingTop: 10, paddingHorizontal: 22, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Pressable hitSlop={12} onPress={() => { tap(); close(); }}><Icon name="x" size={22} /></Pressable>
          <Text style={{ fontFamily: F.mono, fontSize: 11, letterSpacing: 1.54, color: '#8fa596' }}>{t('ISH KUNI')} № {tk.serial}</Text>
        </View>

        {/* heading */}
        <View style={{ paddingTop: 22, paddingHorizontal: 28, gap: 8 }}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: inactive ? C.redPale : C.greenSoft }}>
            {tk.status === 'cancelled' ? t('BEKOR QILINGAN') : tk.status === 'used' ? t('ISHLATILGAN') : t('OʻRIN SIZNIKI')}
          </Text>
          <Text style={{ fontFamily: F.serif, fontSize: 34, lineHeight: 35.7, color: C.ink }}>{t('Ishga yozildingiz')}</Text>
          <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 22.4, color: SOFT }}>{t('Oddiy eshikda javob kutilmaydi — chipta darhol beriladi.')}</Text>
        </View>

        {/* ticket */}
        <Pressable onPress={toWage} style={({ pressed }) => ({ marginTop: 24, marginHorizontal: 22, opacity: pressed ? 0.92 : inactive ? 0.6 : 1 })}>
          <TicketStock radius={10} style={{ boxShadow: '0 30px 40px -20px rgba(0,0,0,.8)' }}>
            <View style={{ paddingTop: 16, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: GREY }}>{t('BIRKUN · ISH KUNI')}</Text>
              <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: GREY }}>№ {tk.serial}</Text>
            </View>

            <View style={{ paddingTop: 12, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View>
                <Text style={{ fontFamily: F.block, fontSize: 50, lineHeight: 45, paddingTop: 4, color: C.ticketInk }}>{t('SIZ')}</Text>
                <Text style={{ fontFamily: F.mono, fontSize: 10, color: GREY }}>{t('bugungi kasb')}</Text>
              </View>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Dashed thickness={1} color={GREY} style={{ flex: 1 }} />
                <Icon name={d.icon} size={16} color={C.ticketInk} />
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontFamily: F.block, fontSize: 50, lineHeight: 45, paddingTop: 4, color: C.green }}>{d.code}</Text>
                <Text style={{ fontFamily: F.mono, fontSize: 10, color: GREY }}>{d.codeSub}</Text>
              </View>
            </View>

            <View style={{ marginTop: 18, marginHorizontal: 20, flexDirection: 'row', flexWrap: 'wrap', rowGap: 12, columnGap: 16 }}>
              {fields.map(([k, v]) => (
                <View key={k} style={{ width: '46%', flexGrow: 1, gap: 4 }}>
                  <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: GREY }}>{k}</Text>
                  <Text style={{ fontFamily: F.sansBold, fontSize: 14, lineHeight: 17.5, color: C.ticketInk }}>{v}</Text>
                </View>
              ))}
            </View>

            {/* tear line with punched notches */}
            <View style={{ marginTop: 20 }}>
              <Dashed color="#d6ccb8" />
              <View style={{ position: 'absolute', left: -11, top: -12, width: 22, height: 22, borderRadius: 11, backgroundColor: NOTCH_BG }} />
              <View style={{ position: 'absolute', right: -11, top: -12, width: 22, height: 22, borderRadius: 11, backgroundColor: NOTCH_BG }} />
            </View>

            <View style={{ paddingTop: 16, paddingHorizontal: 20, paddingBottom: 18, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flexShrink: 1, gap: 4 }}>
                <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: GREY }}>{t('SIZGA TOʻLANADI')}</Text>
                <Text style={{ fontFamily: F.block, fontSize: 34, lineHeight: 34, color: C.green }}>{pay}</Text>
                <Text style={{ fontFamily: F.sans, fontSize: 11, lineHeight: 15.4, color: '#5f584d' }}>{t('kun oxirida, kartangizga')}</Text>
              </View>
              <View style={{ padding: 4, boxShadow: 'inset 0 0 0 1px #d6ccb8' }}>
                <PseudoQR size={66} seed={seedOf(tk.serial)} />
              </View>
            </View>
          </TicketStock>
        </Pressable>

        {/* wage link + wallet / share */}
        <View style={{ marginTop: 16, marginHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable onPress={toWage} hitSlop={8} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="banknote" size={16} color={C.greenSoft} />
            <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.76, color: C.greenSoft }}>{t('ISH HAQI')}</Text>
            <Icon name="arrow-right" size={14} color={C.greenSoft} />
          </Pressable>
          <Pressable onPress={() => { tap(); say(t('Chipta Wallet’ga qoʻshildi')); }}
            style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', boxShadow: 'inset 0 0 0 1px rgba(108,192,147,.5)' }}>
            <Icon name="wallet" size={17} />
          </Pressable>
          <Pressable onPress={share}
            style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', boxShadow: 'inset 0 0 0 1px rgba(108,192,147,.5)' }}>
            <Icon name="share" size={17} />
          </Pressable>
        </View>

        <View style={{ marginTop: 14, marginHorizontal: 22, flexDirection: 'row', gap: 8 }}>
          <View style={{ marginTop: 2 }}><Icon name="info" size={13} color={C.greenSoft} /></View>
          <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 12, lineHeight: 18, color: SOFT }}>{t('Chiptani bosing — ish haqi varaqasini koʻrasiz.')}</Text>
        </View>
      </ScrollView>

      {/* actions */}
      <View style={{ position: 'absolute', left: 22, right: 22, bottom: btnBottom, flexDirection: 'row', gap: 10 }}>
        <Pressable onPress={() => { tap(); say(t('Kalendarga qoʻshildi')); }}
          style={({ pressed }) => ({ flex: 1, height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: BG, boxShadow: 'inset 0 0 0 1px rgba(108,192,147,.5)', opacity: pressed ? 0.85 : 1 })}>
          <Icon name="calendar-plus" size={16} />
          <Text style={{ fontFamily: F.sansBold, fontSize: 12, color: C.ink }}>{t('Kalendarga')}</Text>
        </Pressable>
        <Pressable onPress={() => { tap(); say(t('Xaritada yoʻnalish ochildi')); }}
          style={({ pressed }) => ({ flex: 1, height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.ink, opacity: pressed ? 0.85 : 1 })}>
          <Icon name="map-pin" size={16} color={C.ticketInk} />
          <Text style={{ fontFamily: F.sansBold, fontSize: 12, color: C.ticketInk }}>{t('Yoʻnalish')}</Text>
        </Pressable>
      </View>
    </View>
  );
}
