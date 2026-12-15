import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';

/** dc_script FAQ — exact copy. */
const FAQ: [string, string][] = [
  ['Xatim qachon koʻrib chiqiladi?', 'Avval kotibiyat 24 soat ichida oʻqiydi, keyin usta. Javob odatda 3–7 kunda konvertda keladi.'],
  ['Rad etilsam pul qaytadimi?', 'Premiumda pul faqat qabul qilingandan keyin olinadi. Rad etilsangiz, hech narsa toʻlamaysiz.'],
  ['Kunni boshqa sanaga koʻchirsa boʻladimi?', 'Ha, 72 soat oldin — bepul. Undan kech boʻlsa, “Nizo va qaytarish” boʻlimidan ariza yozing.'],
  ['Ish haqi qachon tushadi?', 'Smena yopilib, usta tasdiqlagach — odatda shu kuni kechqurun. Ish haqidan 5% xizmat haqi ushlanadi.'],
  ['Usta kelmasa yoki kun bekor boʻlsa?', 'Pul toʻliq qaytariladi va keyingi xatingizga ustuvorlik muhri qoʻyiladi.'],
  ['Maʼlumotlarimni kim koʻradi?', 'Telefon va lavozim faqat kotibiyatga koʻrinadi. Ustaga faqat ismingiz va xatingiz boradi.'],
];

/** Screen 49 · Savol-javob — design-ref/screens.html L389 */
export default function Faq() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const [open, setOpen] = useState(0);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <View style={{ paddingTop: 10, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Pressable hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}>
          <Icon name="arrow-left" size={22} />
        </Pressable>
        <Text style={{ fontFamily: F.serif, fontSize: 24, color: C.ink }}>{t('Savol-javob')}</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingTop: 10, paddingHorizontal: 22, paddingBottom: 40 + ins.bottom }} showsVerticalScrollIndicator={false}>
        {FAQ.map(([q, a], i) => {
          const on = i === open;
          return (
            <Pressable key={q} onPress={() => { tap(); setOpen(on ? -1 : i); }}
              style={{ paddingVertical: 16, gap: 10, borderBottomWidth: 1, borderBottomColor: C.line }}>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
                <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 19, lineHeight: 22.8, color: C.ink }}>{t(q)}</Text>
                <View style={{ marginTop: 3, transform: [{ rotate: on ? '180deg' : '0deg' }] }}>
                  <Icon name="chevron-down" size={16} color={C.amber} />
                </View>
              </View>
              {on && <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 22.4, color: C.muted }}>{t(a)}</Text>}
            </Pressable>
          );
        })}

        <View style={{ marginTop: 22, padding: 18, gap: 12, backgroundColor: '#15110e', borderWidth: 1, borderColor: C.line }}>
          <Text style={{ fontFamily: F.serifItalic, fontSize: 18, color: C.ink }}>{t('Javob topmadingizmi?')}</Text>
          <Pressable onPress={() => { tap(); router.push('/chat'); }}
            style={({ pressed }) => ({ height: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.amber, opacity: pressed ? 0.85 : 1 })}>
            <Icon name="message-circle" size={15} color={C.onAmber} />
            <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.76, color: C.onAmber }}>{t('KOTIBIYATGA YOZISH')}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
