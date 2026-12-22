import { useState, type ReactNode } from 'react';
import { ScrollView, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, { FadeIn, FadeInDown, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Icon } from '@/components/Icon';
import { Backdrop } from '@/components/v3/Backdrop';
import { BottomBar, Btn, FitText, Header, Tap, Title } from '@/components/v3';
import { GROUND } from '@/components/v3/disc/art';
import { Disc } from '@/components/v3/disc/Drawing';
import { BAR_SPACE, DashLine, Fill, GroupLabel, PAD, Ring, RoundStamp } from '@/components/v3/profile/kit';
import { toCatalog } from '@/components/v3/work/helpers';
import { G, P, TF } from '@/theme/v3';
import { useT } from '@/i18n';

type T = ReturnType<typeof useT>;

const ART = { width: 112, height: 124, alignItems: 'center' as const, justifyContent: 'center' as const };
const mono = (size: number, color: string = P.ink) => ({ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: size, color });
const serif = (size: number, color: string = P.coffee) => ({ fontFamily: TF.displayMed, fontSize: size, color });

/* ---------- step pictures (decorative) ---------- */

function DoorCard({ t }: { t: T }) {
  const g = GROUND.horizon;
  return (
    <View style={ART}>
      <View style={{ position: 'absolute', width: 92, height: 112, borderRadius: 16, overflow: 'hidden', transform: [{ rotate: '8deg' }, { translateX: 8 }] }}>
        <Fill color={GROUND.bread.bg} />
      </View>
      <View style={{ width: 92, height: 112, borderRadius: 16, overflow: 'hidden', padding: 9, justifyContent: 'flex-end', transform: [{ rotate: '-4deg' }] }}>
        <Fill color={g.bg} />
        <View style={{ position: 'absolute', right: -14, top: -12 }}><Disc kind="horizon" size={86} live="loop" /></View>
        <FitText style={{ fontFamily: TF.display, fontSize: 18, letterSpacing: -0.6, color: g.ink }}>{t('Kapitan')}</FitText>
      </View>
    </View>
  );
}

function LetterNote({ t }: { t: T }) {
  return (
    <View style={ART}>
      <View style={{ width: 96, height: 112, borderRadius: 6, backgroundColor: '#FBF6EE', paddingVertical: 12, paddingHorizontal: 8, transform: [{ rotate: '3deg' }], boxShadow: `0 1px 0 ${P.hairline}, 0 10px 18px -12px rgba(46,33,26,.45)` }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <View key={i} style={{ position: 'absolute', left: 0, right: 0, top: 27 + i * 16, height: 1, backgroundColor: '#EADFCF' }} />
        ))}
        <Text numberOfLines={1} style={[serif(11, P.ink), { lineHeight: 16 }]}>{t('Rustam aka,')}</Text>
        <Text numberOfLines={1} style={[serif(11, P.ink2), { lineHeight: 16 }]}>{t('bolaligimdan beri')}</Text>
        <Text numberOfLines={1} style={[serif(11, P.ink2), { lineHeight: 16 }]}>{t('dengizni orzu…')}</Text>
      </View>
      <View style={{ position: 'absolute', right: 2, bottom: 2, width: 34, height: 34, borderRadius: 17, backgroundColor: P.coffee, alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 4px rgba(46,33,26,.35)' }}>
        <Text style={serif(15, P.latte)}>b.</Text>
      </View>
    </View>
  );
}

function ReplyFlip({ t, open, onFlip }: { t: T; open: boolean; onFlip: () => void }) {
  const r = useSharedValue(open ? 1 : 0);
  const front = useAnimatedStyle(() => ({ transform: [{ perspective: 600 }, { rotateY: `${interpolate(r.get(), [0, 1], [0, 180])}deg` }] }));
  const back = useAnimatedStyle(() => ({ transform: [{ perspective: 600 }, { rotateY: `${interpolate(r.get(), [0, 1], [180, 360])}deg` }] }));
  const face = { position: 'absolute' as const, width: 92, height: 112, borderRadius: 16, overflow: 'hidden' as const, alignItems: 'center' as const, justifyContent: 'center' as const, backfaceVisibility: 'hidden' as const };
  const flip = () => { r.set(withTiming(open ? 0 : 1, { duration: 420 })); onFlip(); };
  return (
    <Tap onPress={flip} label={open ? t('Javob kartasini yopish') : t('Javob kartasini ochish')} scale={0.96} style={ART}>
      <Animated.View style={[face, front]}>
        <Fill color={G.premium} />
        <Text style={{ fontFamily: TF.display, fontSize: 40, color: P.latte }}>?</Text>
        <Text style={[mono(7, P.onDark2), { position: 'absolute', bottom: 10, letterSpacing: 0.2 }]}>{t('BOSING')}</Text>
      </Animated.View>
      <Animated.View style={[face, back, { backgroundColor: '#FBF6EE', borderWidth: 1, borderColor: P.line }]}>
        <Text style={[serif(18, P.ink), { textAlign: 'center', paddingHorizontal: 6, lineHeight: 20 }]}>{t('Ha! kutaman')}</Text>
        <Text style={[mono(7, P.coffee), { position: 'absolute', bottom: 10, letterSpacing: 0.2 }]}>R. ALIYEV</Text>
      </Animated.View>
    </Tap>
  );
}

function TicketStub({ day, city, time }: { day: string; city: string; time: string }) {
  return (
    <View style={ART}>
      <View style={{ width: 108, height: 78, borderRadius: 14, overflow: 'hidden', paddingVertical: 10, paddingHorizontal: 12, justifyContent: 'space-between', transform: [{ rotate: '-4deg' }], boxShadow: '0 10px 20px -10px rgba(46,33,26,.5)' }}>
        <Fill color={G.premium} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text numberOfLines={1} style={[mono(8, P.latte), { letterSpacing: 0.5 }]}>{day}</Text>
          <Text style={[mono(8, P.latte), { letterSpacing: 0.5 }]}>{city}</Text>
        </View>
        <DashLine color="rgba(231,203,169,.35)" />
        <Text style={[mono(22, P.onDark), { lineHeight: 24 }]}>{time}</Text>
        <View style={{ position: 'absolute', left: -7, top: 31, width: 14, height: 14, borderRadius: 7, backgroundColor: P.white }} />
        <View style={{ position: 'absolute', right: -7, top: 31, width: 14, height: 14, borderRadius: 7, backgroundColor: P.white }} />
      </View>
    </View>
  );
}

function ShiftRing({ t }: { t: T }) {
  return (
    <View style={ART}>
      <Ring size={104} stroke={9} value={105 / 360} color={P.coffee} track="rgba(46,33,26,.08)">
        <Text style={{ fontFamily: TF.display, fontSize: 22, letterSpacing: -0.6, color: P.ink }}>{t('7 soat')}</Text>
        <Text style={[mono(10, P.meta), { marginTop: 3 }]}>08:00–15:00</Text>
      </Ring>
    </View>
  );
}

function CheckIn({ t }: { t: T }) {
  return (
    <View style={ART}>
      <View style={{ width: 104, padding: 12, borderRadius: 18, backgroundColor: P.bone, borderWidth: 1, borderColor: P.line, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: P.ink, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" size={10} color={P.onDark} />
          </View>
          <Text numberOfLines={1} style={{ flex: 1, fontFamily: TF.bodySemi, fontSize: 10, color: P.ink }}>{t('Keldingiz')}</Text>
        </View>
        <Text style={[mono(24), { lineHeight: 26 }]}>08:02</Text>
        <Text numberOfLines={1} style={serif(11)}>{t('ustoz: Madina R.')}</Text>
      </View>
    </View>
  );
}

function PaySlip({ t }: { t: T }) {
  const rows: [string, string][] = [[t('Smena'), '220 000'], [t('Xizmat'), '−11 000'], [t('Bonus'), '+40 000']];
  return (
    <View style={ART}>
      <View style={{ width: 100, paddingTop: 10, paddingBottom: 12, paddingHorizontal: 10, borderTopLeftRadius: 6, borderTopRightRadius: 6, backgroundColor: '#FBF6EE', transform: [{ rotate: '-3deg' }], boxShadow: `0 1px 0 ${P.hairline}, 0 10px 18px -12px rgba(46,33,26,.45)` }}>
        {rows.map(([l, v]) => (
          <View key={l} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text numberOfLines={1} style={[mono(8.5, P.ink2), { lineHeight: 15, flexShrink: 1 }]}>{l}</Text>
            <Text style={[mono(8.5, P.ink2), { lineHeight: 15 }]}>{v}</Text>
          </View>
        ))}
        <View style={{ marginTop: 3, paddingTop: 3, borderTopWidth: 1, borderStyle: 'dashed', borderColor: '#C9B6A2', flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: 10, color: P.ink, flexShrink: 1 }}>{t('Jami')}</Text>
          <Text style={{ fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: 10, color: P.ink }}>249 000</Text>
        </View>
      </View>
    </View>
  );
}

/* ---------- screen ---------- */

type Step = { title: string; text: string; art: ReactNode };
type Row = { t: string; d: string; v: string; ink?: string; big?: boolean };

/** How BirKun works: premium vs job day in four steps, where the money goes, the promise. */
export default function How() {
  const t = useT();
  const [mode, setMode] = useState(0);
  const [w, setW] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const x = useSharedValue(0);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const pick = (m: number) => { setMode(m); x.set(withTiming(m * (w / 2), { duration: 240 })); };
  const onLayout = (e: LayoutChangeEvent) => {
    const nw = e.nativeEvent.layout.width - 8;
    setW(nw);
    x.set(mode * (nw / 2));
  };
  const prem = mode === 0;
  const h1 = t('Bir kun — *boshqa* hayot').split('*').map((s) => s.trim());
  const h2 = t('Pul *qayerga* ketadi').split('*').map((s) => s.trim());

  const steps: Step[] = prem
    ? [
        { title: t('Kunni tanlang'), text: t('Kapitan, shef, parfyumer, kulol — har biri bir kunga oʻz dunyosini ochadi.'), art: <DoorCard t={t} /> },
        { title: t('Ustaga xat yozing'), text: t('Nega aynan shu kun? Usta pulni emas, sababingizni oʻqiydi.'), art: <LetterNote t={t} /> },
        {
          title: t('Javobni oching'),
          text: flipped ? t('Rustam aka rozi! Endi toʻlov va chipta.') : t('Odatda 3–7 kunda keladi. Kartani bosib koʻring.'),
          art: <ReplyFlip t={t} open={flipped} onFlip={() => setFlipped((f) => !f)} />,
        },
        { title: t('Toʻlang — chipta sizda'), text: t('Pul seyfda turadi va faqat kun oʻtgach ustaga oʻtadi.'), art: <TicketStub day={t('PA, 24-DEK')} city="TAS" time="06:30" /> },
      ]
    : [
        { title: t('Smenani band qiling'), text: t('Kofexona, nonvoyxona, aeroport — haqiqiy ish, aniq soatlar.'), art: <ShiftRing t={t} /> },
        { title: t('Chipta keladi'), text: t('Manzil, kiyim talabi va ustoz ismi — hammasi chiptada.'), art: <TicketStub day={t('JU, 25-DEK')} city="TOSH" time="08:00" /> },
        { title: t('Ishlang'), text: t('Kelganingizni usta belgilaydi. Ustoz butun smena yoningizda.'), art: <CheckIn t={t} /> },
        { title: t('Maosh kartaga'), text: t('Smena yopilgach 24 soat ichida — Uzcard yoki Humo.'), art: <PaySlip t={t} /> },
      ];

  const money: Row[] = prem
    ? [
        { t: t('Kun narxi'), d: t('Kapitan · promo-kod bilan'), v: '9 310 000' },
        { t: t('Seyfda turadi'), d: t('Kun oʻtguncha pul bizda'), v: t('19–24 dek'), ink: P.ink2 },
        { t: t('Usta bekor qilsa'), d: t('Toʻliq, 3 ish kunida'), v: '100%', ink: P.ink2 },
        { t: t('Ustaga oʻtadi'), d: t('Kun oʻtgach, 25-dek'), v: '9 310 000', big: true },
      ]
    : [
        { t: t('Smena haqi'), d: t('Barista · Kofe Uyi'), v: '220 000' },
        { t: t('Xizmat haqi'), d: t('BirKun · 5%'), v: '−11 000', ink: P.danger },
        { t: t('Usta bonusi'), d: t('Yaxshi smena uchun'), v: '+40 000', ink: P.coffee },
        { t: t('Kartangizga'), d: 'Uzcard •••• 4127', v: '+249 000', big: true },
      ];

  const notes = [
    t('Rad etilsangiz — hech narsa toʻlamaysiz.'),
    t('Sanani 72 soat oldin bepul koʻchirish mumkin.'),
    t('Muammo boʻlsa, toʻlov tarixidan soʻrov oching — kotibiyat 24 soatda koʻrib chiqadi.'),
    t('Telefon va lavozimingizni faqat kotibiyat koʻradi. Ustaga faqat ismingiz va xatingiz boradi.'),
    t('Har bir usta va joy kotibiyat tomonidan tekshirilgan.'),
  ];

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <Backdrop kind="suzani" />
      <StatusBar style="dark" />
      <Header right={<Text style={mono(12, P.meta)}>{t('2 daqiqa oʻqish')}</Text>}>
        <Text style={{ fontFamily: TF.body, fontSize: 14, color: P.ink2 }}>{t('Qanday ishlaydi')}</Text>
      </Header>
      <ScrollView contentContainerStyle={{ paddingBottom: BAR_SPACE + 10 }} showsVerticalScrollIndicator={false}>
        <Title a={h1[0]} size={40} style={{ marginTop: 18, marginHorizontal: PAD }} />
        <Title iFirst i={h1[1]} a={h1[2]} size={40} style={{ marginHorizontal: PAD }} />
        <Animated.Text key={mode} entering={FadeIn.duration(220)} style={{ marginTop: 12, marginHorizontal: PAD, fontFamily: TF.body, fontSize: 15, lineHeight: 22, color: P.ink2 }}>
          {prem
            ? t('Siz toʻlaysiz — noyob kasb ustasi sizni bir kunga oʻz dunyosiga olib kiradi.')
            : t('Sizga toʻlashadi — haqiqiy smena, haqiqiy ustoz, kechqurun kartada maosh.')}
        </Animated.Text>

        {/* mode toggle */}
        <View onLayout={onLayout} style={{ marginTop: 18, marginHorizontal: PAD, height: 52, borderRadius: 26, padding: 4, backgroundColor: P.linen, flexDirection: 'row' }}>
          {w > 0 && <Animated.View style={[{ position: 'absolute', top: 4, left: 4, width: w / 2, height: 44, borderRadius: 22, backgroundColor: P.ink }, knob]} />}
          {[t('Premium · toʻlaysiz'), t('Ish kuni · olasiz')].map((l, i) => (
            <Tap key={l} onPress={() => pick(i)} role="tab" selected={mode === i} label={l} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: TF.bodySemi, fontSize: 13, color: mode === i ? P.onDark : P.ink2 }}>{l}</Text>
            </Tap>
          ))}
        </View>

        {/* steps */}
        <View key={`s${mode}`} style={{ marginTop: 16, marginHorizontal: PAD }}>
          <View style={{ position: 'absolute', left: 33, top: 40, bottom: 40 }}><DashLine vertical color={P.faint} /></View>
          {steps.map((s, i) => (
            <Animated.View key={i} entering={FadeInDown.delay(i * 50).duration(240)}
              style={{ marginBottom: 12, minHeight: 148, borderRadius: 26, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}`, paddingVertical: 18, paddingLeft: 18, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={{ flex: 1, gap: 6 }}>
                <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: P.ink, marginBottom: 4 }}>
                  <Text style={mono(11, P.latte)}>{String(i + 1).padStart(2, '0')}</Text>
                </View>
                <Text style={{ fontFamily: TF.display, fontSize: 19, letterSpacing: -0.4, color: P.ink }}>{s.title}</Text>
                <Text style={{ fontFamily: TF.body, fontSize: 13, lineHeight: 19, color: P.ink2 }}>{s.text}</Text>
              </View>
              {s.art}
            </Animated.View>
          ))}
        </View>

        {/* money */}
        <Title a={h2[0]} i={h2[1]} b={h2[2]} size={22} style={{ marginTop: 16, marginHorizontal: PAD }} />
        <View style={{ marginTop: 12, marginHorizontal: PAD, borderRadius: 26, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}`, paddingHorizontal: 18, paddingVertical: 6 }}>
          {money.map((m, i) => (
            <View key={m.t} style={{ paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: P.lineSoft, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontFamily: m.big ? TF.bodyBold : TF.bodyMed, fontSize: 14, color: P.ink }}>{m.t}</Text>
                <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{m.d}</Text>
              </View>
              <Text style={{ fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: m.big ? 16 : 14, color: m.ink ?? P.ink }}>{m.v}</Text>
            </View>
          ))}
        </View>
        <Text style={{ marginTop: 8, marginHorizontal: PAD + 4, fontFamily: TF.body, fontSize: 11, color: P.faint }}>{t('Namuna: raqamlar misol uchun.')}</Text>

        {/* promise */}
        <Tap onPress={() => router.push('/disputes')} label={t('Nizo va qaytarish')} scale={0.98}
          style={{ marginTop: 14, marginHorizontal: PAD, borderRadius: 26, backgroundColor: P.linen, paddingVertical: 16, paddingLeft: 16, paddingRight: 18, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          {prem
            ? <RoundStamp size={64} ring={t('TOʻLIQ QAYTARISH KAFOLATI · BIRKUN · ')} big="100%" rotate={0} />
            : <RoundStamp size={64} ring={t('KOTIBIYAT JAVOBI · BIRKUN · ')} big="24" rotate={0} />}
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 15, color: P.ink }}>{prem ? t('Usta bekor qilsa — 100% qaytadi') : t('Maosh kelmasa — ariza yozing')}</Text>
            <Text style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 17, color: P.ink2 }}>
              {prem ? t('Sanani 72 soat oldin bepul koʻchirish mumkin.') : t('Kotibiyat arizani 24 soat ichida koʻrib chiqadi.')}
            </Text>
          </View>
          <Icon name="chevron-right" size={18} color={P.coffee} />
        </Tap>

        {/* good to know */}
        <GroupLabel style={{ marginTop: 24 }}>{t('Bilib qoʻying')}</GroupLabel>
        <View style={{ marginHorizontal: PAD, gap: 10 }}>
          {notes.map((n) => (
            <View key={n} style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 8, backgroundColor: P.coffee }} />
              <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 13, lineHeight: 19, color: P.ink2 }}>{n}</Text>
            </View>
          ))}
        </View>
        <Tap onPress={() => router.push('/faq')} label={t('Savol-javob')} style={{ marginTop: 10, alignSelf: 'flex-start', marginLeft: PAD - 4, minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}>
          <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.coffee }}>{t('Savol-javob')} →</Text>
        </Tap>

        <Text style={[serif(18), { marginTop: 18, marginHorizontal: PAD, textAlign: 'center', lineHeight: 24 }]}>
          {t('“Bir kun yetadi — hayotni boshqa koʻz bilan koʻrish uchun.”')}
        </Text>
      </ScrollView>
      <BottomBar>
        <Btn kind="ink" showArrow label={prem ? t('Premium kunlarni koʻrish') : t('Smenalarni koʻrish')} onPress={() => toCatalog(prem ? 1 : 2)} />
      </BottomBar>
    </View>
  );
}
