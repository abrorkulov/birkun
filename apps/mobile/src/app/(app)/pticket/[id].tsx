import { Pressable, ScrollView, Share, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { Dashed, PseudoQR } from '@/components/Ticket';
import { Status, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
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

  const home = () => { tap(); router.navigate('/home'); };

  const header = (
    <View style={{ paddingTop: 10, paddingHorizontal: 22, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Pressable hitSlop={12} onPress={home}><Icon name="arrow-left" size={22} /></Pressable>
      <Text style={{ fontFamily: F.serif, fontSize: 22, color: C.ink }}>{t('Chiptangiz')}</Text>
      <Pressable hitSlop={12} disabled={!T0} onPress={() => {
        if (!T0) return;
        tap();
        Share.share({ message: t('BirKun chiptam: {title} · {date} · {time}', { title: T0.door.title, date: T0.dateLabel, time: T0.time }) }).catch(() => {});
      }}>
        <Icon name="share" size={19} />
      </Pressable>
    </View>
  );

  if (!T0) {
    return (
      <View style={{ flex: 1, backgroundColor: BG, paddingTop: ins.top }}>
        {header}
        <Status loading={q.isLoading} error={q.error} onRetry={() => q.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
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

  return (
    <View style={{ flex: 1, backgroundColor: BG, paddingTop: ins.top }}>
      {header}
      <ScrollView contentContainerStyle={{ paddingBottom: Math.max(ins.bottom, 16) + 24 }} showsVerticalScrollIndicator={false}>
        {/* ticket stock */}
        <View style={{
          marginTop: 18, marginHorizontal: 22, minHeight: 548, borderRadius: 10, backgroundColor: C.ticket,
          boxShadow: '0 30px 40px -20px rgba(0,0,0,.8)', opacity: used ? 0.7 : 1,
        }}>
          <View style={{ paddingTop: 18, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: GREY }}>{t('BIRKUN · BIR KUNLIK CHIPTA')}</Text>
            <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: GREY }}>№ {T0.serial}</Text>
          </View>

          {/* SIZ ——— CODE */}
          <View style={{ paddingTop: 16, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View>
              <Text style={{ fontFamily: F.block, fontSize: 58, lineHeight: 54, color: C.ticketInk }}>{t('SIZ')}</Text>
              <Text style={{ fontFamily: F.mono, fontSize: 10, color: GREY }}>{t('hozirgi hayot')}</Text>
            </View>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Dashed color={GREY} thickness={1} style={{ flex: 1, alignSelf: 'center' }} />
              <Icon name={D.icon} size={16} color={C.ticketInk} />
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontFamily: F.block, fontSize: 58, lineHeight: 54, color: C.green }}>{D.code}</Text>
              <Text style={{ fontFamily: F.mono, fontSize: 10, color: GREY }}>{D.codeSub}</Text>
            </View>
          </View>

          {/* fields */}
          <View style={{ marginTop: 20, marginHorizontal: 20, flexDirection: 'row', flexWrap: 'wrap', rowGap: 14, columnGap: 16 }}>
            {tfields.map(([k, v]) => (
              <View key={k} style={{ width: '46%', flexGrow: 1, gap: 4 }}>
                <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: GREY }}>{k}</Text>
                <Text style={{ fontFamily: F.sansBold, fontSize: 14, lineHeight: 17.5, color: C.ticketInk }}>{v}</Text>
              </View>
            ))}
          </View>

          {/* tear line */}
          <View style={{ marginTop: 22 }}>
            <Dashed color="#d6ccb8" />
            <View style={{ position: 'absolute', left: -11, top: -12, width: 22, height: 22, borderRadius: 11, backgroundColor: BG }} />
            <View style={{ position: 'absolute', right: -11, top: -12, width: 22, height: 22, borderRadius: 11, backgroundColor: BG }} />
          </View>

          {/* QR + gate note */}
          <View style={{ flex: 1, minHeight: 150, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 18 }}>
            <View style={{ padding: 5, borderWidth: 1, borderColor: '#d6ccb8' }}>
              <PseudoQR size={99} seed={seed} />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={{ fontFamily: F.block, fontSize: 22, lineHeight: 24, color: C.ticketInk }}>{D.roman} · {t('ESHIK')}</Text>
              <Text style={{ fontFamily: F.sans, fontSize: 12, lineHeight: 18, color: '#5f584d' }}>
                {t('Chiptani darvozada koʻrsating. Usta sizni {time} da kutadi.', { time: T0.time })}
              </Text>
            </View>
          </View>

          {/* paid stamp */}
          <View pointerEvents="none" style={{
            position: 'absolute', top: 14, right: 90, transform: [{ rotate: '-12deg' }],
            paddingVertical: 3, paddingHorizontal: 7, borderWidth: 2, borderColor: 'rgba(31,122,74,.55)',
          }}>
            <Text style={{ fontFamily: F.block, fontSize: 15, letterSpacing: 1.8, color: 'rgba(31,122,74,.55)' }}>
              {used ? t('ISHLATILGAN') : t('TOʻLANDI')}
            </Text>
          </View>
        </View>

        {/* actions */}
        <View style={{ marginTop: 16, marginHorizontal: 22, flexDirection: 'row', gap: 10 }}>
          <Pressable onPress={() => { tap(); say(t('Chipta Wallet’ga qoʻshildi')); }}
            style={({ pressed }) => ({ flex: 1, height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.ink, opacity: pressed ? 0.85 : 1 })}>
            <Icon name="wallet" size={16} color={C.ticketInk} />
            <Text style={{ fontFamily: F.sansBold, fontSize: 12, color: C.ticketInk }}>Wallet</Text>
          </Pressable>
          <Pressable onPress={() => { tap(); say(t('Xaritada yoʻnalish ochildi')); }}
            style={({ pressed }) => ({ flex: 1, height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: 'inset 0 0 0 1px rgba(241,231,216,.35)', opacity: pressed ? 0.7 : 1 })}>
            <Icon name="map-pin" size={16} />
            <Text style={{ fontFamily: F.sansBold, fontSize: 12, color: C.ink }}>{t('Yoʻnalish')}</Text>
          </Pressable>
        </View>
        <View style={{ marginTop: 18, marginHorizontal: 22, flexDirection: 'row', justifyContent: 'center', gap: 28 }}>
          <Pressable hitSlop={8} onPress={() => { tap(); say(t('Kalendarga qoʻshildi')); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="calendar-plus" size={15} color={C.amber} />
            <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: C.amber }}>{t('Kalendarga')}</Text>
          </Pressable>
          <Pressable hitSlop={8} onPress={home} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="door-open" size={15} color={C.amber} />
            <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: C.amber }}>{t('Bosh sahifaga')}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
