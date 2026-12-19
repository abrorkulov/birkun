import { Fragment, type ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Door } from '@/components/Door';
import { Icon } from '@/components/Icon';
import { Card, Header, Press, Section } from '@/components/kit';
import { PaperBg, WaxSeal } from '@/components/Paper';
import { Glow, TONE, type Tone } from '@/components/social/bits';
import { Dashed, TicketStock } from '@/components/Ticket';
import { Btn } from '@/components/ui';
import { AMBER, C, F, GREEN, R } from '@/theme';
import { useT } from '@/i18n';
import { fmt } from '@/lib/format';
import { useUI } from '@/store/ui';

type Step = { icon: string; title: string; text: string };

const PREMIUM: Step[] = [
  { icon: 'door-open', title: 'Eshik tanlang', text: 'Katalogdan oʻzingizni chaqirayotgan kasbni toping.' },
  { icon: 'calendar-plus', title: 'Sanani belgilang', text: 'Usta taklif qilgan kunlardan birini tanlang.' },
  { icon: 'pencil', title: 'Xat yozing', text: 'Nega aynan siz? Xat muhrlanib, ustaga yetkaziladi.' },
  { icon: 'mail', title: 'Usta javobi', text: 'Javob 3–7 kunda konvertda keladi: qabul yoki rad.' },
  { icon: 'credit-card', title: 'Toʻlov', text: 'Faqat qabul qilinsangiz toʻlaysiz. Rad etilsangiz — hech narsa.' },
  { icon: 'ticket', title: 'Chipta', text: 'Chipta ilovada paydo boʻladi — darvozada koʻrsatasiz.' },
];
const JOB: Step[] = [
  { icon: 'wheat', title: 'Smena tanlang', text: 'Ish kunlari — haqiqiy ish, haqiqiy jamoa, bir kun.' },
  { icon: 'check', title: 'Yoziling', text: 'Xat shart emas: boʻsh oʻrin boʻlsa, birinchi yozilgan oladi.' },
  { icon: 'ticket', title: 'Chipta', text: 'Chipta darhol beriladi. Kalendarga qoʻshing, yoʻnalishni oching.' },
  { icon: 'hand', title: 'Ishlang', text: 'Usta yonida smenani oxirigacha ishlang.' },
  { icon: 'banknote', title: 'Pul kartada', text: 'Usta tasdiqlagach, kechqurun ish haqi + bonus kartangizga tushadi.' },
];

/** Qanday ishlaydi — both paths (Premium and Job day), fees, refunds and privacy in one place. */
export default function How() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const toCatalog = (cat: number) => { useUI.getState().setCat(cat); router.navigate('/catalog'); };
  const wage = 280_000, bonus = 40_000;
  const fee = Math.round((wage + bonus) * 0.05);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 + ins.bottom }} showsVerticalScrollIndicator={false}>
        <Glow tone="amber" top={0} size={380} />
        <Header kicker={t('BIRKUN')} title={t('Qanday ishlaydi')} sub={t('Yopiq klub: bitta eshik — bitta kun. Ikki yoʻl bor: ustaga xat yozib kirasiz yoki ish kuniga yozilib, pul topasiz.')} />

        {/* two doors */}
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 34, marginTop: 26 }}>
          <DoorLabel tone="amber" label={t('Premium')} sub={t('siz toʻlaysiz')}>
            <Door open theme={AMBER} width={84} height={128} radius={42} roman="I" />
          </DoorLabel>
          <DoorLabel tone="green" label={t('Ish kuni')} sub={t('sizga toʻlanadi')}>
            <Door open theme={GREEN} width={84} height={128} radius={0} roman="II" />
          </DoorLabel>
        </View>

        <Path tone="amber" kicker={t('I · PREMIUM')} title={t('Ustaga xat — orzu qilgan kuningiz')} steps={PREMIUM} />
        <Path tone="green" kicker={t('II · ISH KUNI')} title={t('Bir kunlik ish — kechqurun pul')} steps={JOB} />

        {/* fees: a sample wage slip */}
        <Section title={t('XIZMAT HAQI')} style={{ marginTop: 30 }} />
        <View style={{ marginTop: 14, marginHorizontal: 22, padding: 20, gap: 12, overflow: 'hidden', boxShadow: '0 16px 30px -14px rgba(0,0,0,.8)' }}>
          <PaperBg />
          <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.8, color: C.paperMuted }}>{t('NAMUNA · ISH HAQI VARAQASI')}</Text>
          {[
            [t('Ish haqi'), fmt(wage), C.paperInk],
            [t('Usta bonusi'), '+' + fmt(bonus), C.green],
            [t('BirKun xizmati · 5%'), '−' + fmt(fee), C.red],
          ].map(([k, v, c]) => (
            <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: F.sans, fontSize: 14, color: C.paperInk }}>{k}</Text>
              <Text style={{ fontFamily: F.monoBold, fontSize: 14, color: c }}>{v}</Text>
            </View>
          ))}
          <Dashed thickness={1.5} color={C.paperLine} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.4, color: C.paperMuted }}>{t('JAMI · KARTAGA')}</Text>
            <Text style={{ fontFamily: F.block, fontSize: 28, lineHeight: 30, color: C.green }}>{fmt(wage + bonus - fee)} soʻm</Text>
          </View>
        </View>
        <View style={{ marginTop: 12, marginHorizontal: 22, gap: 8 }}>
          <Note icon="badge-percent" color={C.greenSoft} text={t('Ish kunida: ish haqi va usta bonusidan 5% xizmat haqi ushlanadi. Usta odatda +40 000 soʻm bonus qoʻshadi.')} />
          <Note icon="credit-card" color={C.amber} text={t('Premiumda: narx sugʻurta va formani oʻz ichiga oladi. Promokod chegirma beradi.')} />
        </View>

        {/* refunds & disputes */}
        <Section title={t('QAYTARISH VA NIZOLAR')} style={{ marginTop: 30 }} />
        <Card style={{ marginTop: 14, marginHorizontal: 22 }} pad={16}>
          <View style={{ gap: 14 }}>
            <Note icon="mail" color={C.amber} text={t('Rad etilsangiz — hech narsa toʻlamaysiz.')} />
            <Note icon="calendar-plus" color={C.amber} text={t('Sanani 72 soat oldin bepul koʻchirish mumkin.')} />
            <Note icon="x" color={C.redPale} text={t('Usta kelmasa yoki kun bekor boʻlsa — pul toʻliq qaytadi.')} />
            <Note icon="scale" color={C.muted} text={t('Muammo boʻlsa, toʻlov tarixidan soʻrov oching — kotibiyat 24 soatda koʻrib chiqadi.')} />
          </View>
        </Card>
        <Press onPress={() => router.push('/disputes')} style={{ marginTop: 10, marginHorizontal: 22, alignSelf: 'flex-start' }} hitSlop={8}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: C.amber }}>{t('Nizo va qaytarish')}</Text>
            <Icon name="arrow-right" size={14} color={C.amber} />
          </View>
        </Press>

        {/* privacy */}
        <Section title={t('XAVFSIZLIK VA MAXFIYLIK')} style={{ marginTop: 30 }} />
        <View style={{ marginTop: 14, marginHorizontal: 22, flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <WaxSeal size={52} label="BK" />
          <Text style={{ flex: 1, fontFamily: F.fellItalic, fontSize: 16, lineHeight: 23, color: C.ink }}>
            {t('Telefon va lavozimingizni faqat kotibiyat koʻradi. Ustaga faqat ismingiz va xatingiz boradi.')}
          </Text>
        </View>
        <View style={{ marginTop: 14, marginHorizontal: 22, gap: 8 }}>
          <Note icon="shield-check" color={C.greenSoft} text={t('Har bir usta va joy kotibiyat tomonidan tekshirilgan.')} />
          <Note icon="eye-off" color={C.muted} text={t('Sozlamalarda profilingizni yashirishingiz mumkin.')} />
        </View>

        {/* CTA ticket */}
        <View style={{ marginTop: 34, marginHorizontal: 22 }}>
          <TicketStock radius={10} notchY={88} pageBg={C.bg} style={{ paddingTop: 20, paddingHorizontal: 20, paddingBottom: 20 }}>
            <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.4, color: '#8a8070' }}>{t('BIRKUN · KIRISH')}</Text>
            <Text style={{ marginTop: 8, fontFamily: F.serif, fontSize: 26, lineHeight: 28, color: C.ticketInk }}>{t('Qaysi eshik sizniki?')}</Text>
            <View style={{ marginTop: 24, gap: 10 }}>
              <Btn kind="gold" label={t('PREMIUM ESHIKLAR')} iconRight="arrow-right" onPress={() => toCatalog(1)} />
              <Btn kind="green" label={t('ISH KUNLARI')} iconRight="arrow-right" onPress={() => toCatalog(2)} />
            </View>
          </TicketStock>
        </View>
        <Press onPress={() => router.push('/faq')} style={{ marginTop: 18, alignSelf: 'center' }} hitSlop={8}>
          <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: C.muted }}>{t('Savol-javob')} →</Text>
        </Press>
      </ScrollView>
    </View>
  );
}

function DoorLabel({ tone, label, sub, children }: { tone: Tone; label: string; sub: string; children: ReactNode }) {
  return (
    <View style={{ alignItems: 'center', gap: 10 }}>
      {children}
      <View style={{ alignItems: 'center', gap: 2 }}>
        <Text style={{ fontFamily: F.serifMedium, fontSize: 19, color: TONE[tone].main }}>{label}</Text>
        <Text style={{ fontFamily: F.mono, fontSize: 10, color: C.dim }}>{sub}</Text>
      </View>
    </View>
  );
}

function Path({ tone, kicker, title, steps }: { tone: Tone; kicker: string; title: string; steps: Step[] }) {
  const t = useT();
  const k = TONE[tone];
  return (
    <View style={{ marginTop: 30, marginHorizontal: 22 }}>
      <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: k.main }}>{kicker}</Text>
      <Text style={{ marginTop: 6, fontFamily: F.serif, fontSize: 26, lineHeight: 29, color: C.ink }}>{title}</Text>
      <View style={{ marginTop: 16, borderRadius: R.md, borderWidth: 1, borderColor: tone === 'amber' ? 'rgba(228,182,115,.2)' : 'rgba(108,192,147,.2)', paddingVertical: 8, paddingHorizontal: 14 }}>
        {steps.map((s, i) => (
          <Fragment key={s.title}>
            <Animated.View entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(260)} style={{ flexDirection: 'row', gap: 14, paddingVertical: 10 }}>
              <View style={{ alignItems: 'center' }}>
                <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: k.faint, borderWidth: 1, borderColor: k.ring }}>
                  <Icon name={s.icon} size={16} color={k.main} />
                </View>
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ fontFamily: F.sansBold, fontSize: 14, color: C.ink }}>
                  <Text style={{ fontFamily: F.monoBold, color: k.main }}>{i + 1}. </Text>{t(s.title)}
                </Text>
                <Text style={{ fontFamily: F.sans, fontSize: 13, lineHeight: 19, color: C.muted }}>{t(s.text)}</Text>
              </View>
            </Animated.View>
            {i < steps.length - 1 && <View style={{ height: 1, marginLeft: 50, backgroundColor: C.line }} />}
          </Fragment>
        ))}
      </View>
    </View>
  );
}

function Note({ icon, color, text }: { icon: string; color: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ marginTop: 2 }}><Icon name={icon} size={14} color={color} /></View>
      <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 13, lineHeight: 19, color: C.muted }}>{text}</Text>
    </View>
  );
}
