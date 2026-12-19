import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { Card, Header, Segmented } from '@/components/kit';
import { Btn, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';

type Q = { q: string; a: string; g: 0 | 1 | 2 };

/** One accordion row: chevron turns, answer fades in, the list reflows smoothly. */
function Item({ q, a, on, onPress, first }: { q: string; a: string; on: boolean; onPress: () => void; first: boolean }) {
  const chev = useAnimatedStyle(() => ({ transform: [{ rotate: withTiming(on ? '180deg' : '0deg', { duration: 220 }) }] }));
  return (
    <Animated.View layout={LinearTransition.duration(220)} style={{ borderTopWidth: first ? 0 : 1, borderTopColor: C.line }}>
      <Pressable onPress={() => { tap(); onPress(); }} accessibilityRole="button" accessibilityState={{ expanded: on }}
        style={({ pressed }) => ({ paddingVertical: 16, gap: 10, opacity: pressed ? 0.75 : 1 })}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
          <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 19, lineHeight: 23, color: on ? C.amberSoft : C.ink }}>{q}</Text>
          <Animated.View style={[{ marginTop: 3 }, chev]}><Icon name="chevron-down" size={16} color={C.amber} /></Animated.View>
        </View>
        {on && (
          <Animated.Text entering={FadeIn.duration(220)} style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 22.4, color: C.muted }}>{a}</Animated.Text>
        )}
      </Pressable>
    </Animated.View>
  );
}

/** Screen 49 · Savol-javob — design-ref/screens.html L389 */
export default function Faq() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const [group, setGroup] = useState(0);
  const [open, setOpen] = useState(0);

  const all: Q[] = [
    { g: 0, q: t('Xatim qachon koʻrib chiqiladi?'), a: t('Avval kotibiyat 24 soat ichida oʻqiydi, keyin usta. Javob odatda 3–7 kunda konvertda keladi.') },
    { g: 0, q: t('Rad etilsam pul qaytadimi?'), a: t('Premiumda pul faqat qabul qilingandan keyin olinadi. Rad etilsangiz, hech narsa toʻlamaysiz.') },
    { g: 0, q: t('Kunni boshqa sanaga koʻchirsa boʻladimi?'), a: t('Ha, 72 soat oldin — bepul. Undan kech boʻlsa, “Nizo va qaytarish” boʻlimidan ariza yozing.') },
    { g: 1, q: t('Ish haqi qachon tushadi?'), a: t('Smena yopilib, usta tasdiqlagach — odatda shu kuni kechqurun. Ish haqidan 5% xizmat haqi ushlanadi.') },
    { g: 1, q: t('Usta kelmasa yoki kun bekor boʻlsa?'), a: t('Pul toʻliq qaytariladi va keyingi xatingizga ustuvorlik muhri qoʻyiladi.') },
    { g: 2, q: t('Maʼlumotlarimni kim koʻradi?'), a: t('Telefon va lavozim faqat kotibiyatga koʻrinadi. Ustaga faqat ismingiz va xatingiz boradi.') },
    { g: 2, q: t('Promo kod qayerga kiritiladi?'), a: t('Profil → Promo va taklif kodi. Chegirma keyingi Premium toʻloviga avtomatik qoʻllanadi.') },
  ];
  const list = group === 0 ? all : all.filter((x) => x.g === group - 1);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 + ins.bottom, gap: 16 }} showsVerticalScrollIndicator={false}>
        <Header kicker={t('YORDAM')} title={t('Savol-javob')} sub={t('Eng koʻp soʻraladigan savollar')} />
        <Segmented items={[t('Barchasi'), t('Premium'), t('Ish kuni'), t('Hisob')]} value={group}
          onChange={(i) => { setGroup(i); setOpen(0); }} style={{ marginHorizontal: 22 }} />

        <Animated.View key={group} entering={FadeInDown.duration(240)} style={{ marginHorizontal: 22 }}>
          <Card pad={0} style={{ paddingHorizontal: 16 }}>
            {list.map((x, i) => <Item key={x.q} q={x.q} a={x.a} first={i === 0} on={i === open} onPress={() => setOpen(i === open ? -1 : i)} />)}
          </Card>
        </Animated.View>

        <View style={{ marginHorizontal: 22 }}>
          <Card accent="amber" style={{ gap: 12 }}>
            <Text style={{ fontFamily: F.serifItalic, fontSize: 20, color: C.ink }}>{t('Javob topmadingizmi?')}</Text>
            <Text style={{ fontFamily: F.sans, fontSize: 13, lineHeight: 20, color: C.muted }}>{t('Kotibiyat odatda 5 daqiqada javob beradi.')}</Text>
            <Btn icon="message-circle" label={t('KOTIBIYATGA YOZISH')} height={48} onPress={() => router.push('/chat')} />
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}
