import { useState } from 'react';
import { Platform, ScrollView, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { Backdrop } from '@/components/v3/Backdrop';
import { Btn, Header, Tap, Title } from '@/components/v3';
import { Crumb, DashLine, Fill, PAD } from '@/components/v3/profile/kit';
import { G, P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { callPhone } from '@/lib/actions';

type Q = { g: number; q: string; a: string };
const PHONE = '+998712000412';
const PHONE_TEXT = '+998 71 200 04 12';
const WEB_INPUT = Platform.OS === 'web' ? { outlineStyle: 'none' as never } : null;

/** Text with every match of `q` on a latte highlight. */
function Hl({ text, q, style }: { text: string; q: string; style: object }) {
  if (!q) return <Text style={style}>{text}</Text>;
  const low = text.toLowerCase();
  const parts: { s: string; on: boolean }[] = [];
  let i = 0;
  for (let j = low.indexOf(q); j >= 0; j = low.indexOf(q, i)) {
    if (j > i) parts.push({ s: text.slice(i, j), on: false });
    parts.push({ s: text.slice(j, j + q.length), on: true });
    i = j + q.length;
  }
  if (i < text.length) parts.push({ s: text.slice(i), on: false });
  return <Text style={style}>{parts.map((p, k) => (p.on ? <Text key={k} style={{ backgroundColor: P.latte }}>{p.s}</Text> : p.s))}</Text>;
}

function Item({ x, q, on, first, cat, onToggle }: { x: Q; q: string; on: boolean; first: boolean; cat: string; onToggle: () => void }) {
  const t = useT();
  const [vote, setVote] = useState<0 | 1 | 2>(0);
  const plus = useAnimatedStyle(() => ({ transform: [{ rotate: withTiming(on ? '45deg' : '0deg', { duration: 220 }) }] }));
  return (
    <Animated.View layout={LinearTransition.duration(220)} style={{ borderTopWidth: first ? 0 : 1, borderTopColor: P.lineSoft }}>
      <Tap onPress={onToggle} label={x.q} selected={on} scale={0.99} style={{ minHeight: 64, paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Hl text={x.q} q={q} style={{ flex: 1, fontFamily: on ? TF.bodySemi : TF.bodyMed, fontSize: 15, lineHeight: 21, color: P.ink }} />
        <Animated.View style={[{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? P.ink : P.linen }, plus]}>
          <Icon name="plus" size={16} color={on ? P.latte : P.ink} />
        </Animated.View>
      </Tap>
      {on && (
        <Animated.View entering={FadeIn.duration(200)} style={{ paddingHorizontal: 16, paddingBottom: 16, gap: 12 }}>
          <View style={{ alignSelf: 'flex-start', height: 22, borderRadius: 11, paddingHorizontal: 9, justifyContent: 'center', backgroundColor: P.linen }}>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 11, color: P.ink2 }}>{cat}</Text>
          </View>
          <Hl text={x.a} q={q} style={{ fontFamily: TF.body, fontSize: 14, lineHeight: 21.7, color: P.ink2 }} />
          <DashLine color={P.line} />
          {vote === 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ flex: 1, fontFamily: TF.displayMed, fontSize: 13, color: P.meta }}>{t('Yordam berdimi?')}</Text>
              {[t('Ha'), t('Yoʻq')].map((l, i) => (
                <Tap key={l} onPress={() => setVote(i === 0 ? 1 : 2)} label={l}
                  style={{ height: 36, minWidth: 56, borderRadius: 18, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: P.line }}>
                  <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.ink }}>{l}</Text>
                </Tap>
              ))}
            </View>
          ) : vote === 1 ? (
            <Text style={{ fontFamily: TF.displayMed, fontSize: 13, color: P.coffee }}>{t('Rahmat — bilib turamiz.')}</Text>
          ) : (
            <View style={{ gap: 10 }}>
              <Text style={{ fontFamily: TF.displayMed, fontSize: 13, color: P.meta }}>{t('Kechirasiz. Odam bilan gaplashing:')}</Text>
              <Btn kind="outline" label={t('Kotibiyatga yozish')} icon="message-circle" height={44} onPress={() => router.push('/chat')} showArrow={false} />
            </View>
          )}
        </Animated.View>
      )}
    </Animated.View>
  );
}

/** Help: search, groups, accordion with feedback, and a live person to reach. */
export default function Faq() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const [group, setGroup] = useState(0);
  const [open, setOpen] = useState<number | null>(0);
  const [query, setQuery] = useState('');

  const all: Q[] = [
    { g: 0, q: t('Xatim qachon koʻrib chiqiladi?'), a: t('Avval kotibiyat 24 soat ichida oʻqiydi, keyin usta. Javob odatda 3–7 kunda konvertda keladi.') },
    { g: 0, q: t('Rad etilsam pul qaytadimi?'), a: t('Premiumda pul faqat qabul qilingandan keyin olinadi. Rad etilsangiz, hech narsa toʻlamaysiz.') },
    { g: 0, q: t('Kunni boshqa sanaga koʻchirsa boʻladimi?'), a: t('Ha, 72 soat oldin — bepul. Undan kech boʻlsa, “Nizo va qaytarish” boʻlimidan ariza yozing.') },
    { g: 1, q: t('Ish haqi qachon tushadi?'), a: t('Smena yopilib, usta tasdiqlagach — odatda shu kuni kechqurun. Ish haqidan 5% xizmat haqi ushlanadi.') },
    { g: 1, q: t('Usta kelmasa yoki kun bekor boʻlsa?'), a: t('Pul toʻliq qaytariladi va keyingi xatingizga ustuvorlik muhri qoʻyiladi.') },
    { g: 2, q: t('Maʼlumotlarimni kim koʻradi?'), a: t('Telefon va lavozim faqat kotibiyatga koʻrinadi. Ustaga faqat ismingiz va xatingiz boradi.') },
    { g: 2, q: t('Promo kod qayerga kiritiladi?'), a: t('Profil → Promo va taklif kodi. Chegirma keyingi Premium toʻloviga avtomatik qoʻllanadi.') },
  ];
  const groups = [t('Hammasi'), t('Premium'), t('Ish kuni'), t('Hisob')];
  const q = query.trim().toLowerCase();
  const hits = q ? all.filter((x) => (x.q + ' ' + x.a).toLowerCase().includes(q)) : all;
  const count = (g: number) => (g === 0 ? hits.length : hits.filter((x) => x.g === g - 1).length);
  const list = group === 0 ? hits : hits.filter((x) => x.g === group - 1);

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <Backdrop kind="tiles" />
      <StatusBar style="dark" />
      <Header><Crumb top={t('Pasport · Yordam')} /></Header>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 + ins.bottom }} showsVerticalScrollIndicator={false}>
        <Title a={t('Savol bormi?')} i={t('Javob')} b={t('shu yerda')} size={34} style={{ marginTop: 18, marginHorizontal: PAD }} />

        {/* search */}
        <View style={{ marginTop: 18, marginHorizontal: PAD, height: 54, borderRadius: 27, paddingLeft: 18, paddingRight: 6, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: P.white, borderWidth: 1.5, borderColor: q ? '#B89A7C' : P.hairline }}>
          <Icon name="search" size={18} color={P.meta} />
          <TextInput value={query} onChangeText={(s) => { setQuery(s); setOpen(null); }} placeholder={t('Masalan: qaytarish, maosh, karta')} placeholderTextColor={P.faint}
            accessibilityLabel={t('Savol qidirish')} returnKeyType="search"
            style={{ flex: 1, padding: 0, fontFamily: TF.body, fontSize: 15, color: P.ink, ...WEB_INPUT }} />
          {!!query && (
            <Tap onPress={() => setQuery('')} label={t('Tozalash')} style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="x" size={16} color={P.meta} />
            </Tap>
          )}
        </View>

        {/* groups */}
        <View style={{ marginTop: 12, marginHorizontal: PAD, padding: 4, borderRadius: 24, backgroundColor: P.linen, flexDirection: 'row' }}>
          {groups.map((g, i) => {
            const on = group === i;
            return (
              <Tap key={g} onPress={() => setGroup(i)} role="tab" selected={on} label={g}
                style={{ flexGrow: 1, paddingHorizontal: 10, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 4, backgroundColor: on ? P.white : 'transparent', boxShadow: on ? '0 1px 3px rgba(46,33,26,.12)' : undefined }}>
                <Text numberOfLines={1} style={{ fontFamily: on ? TF.bodySemi : TF.bodyMed, fontSize: 12, color: on ? P.ink : P.ink2 }}>{g}</Text>
                {!!q && <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 10, color: P.meta }}>{count(i)}</Text>}
              </Tap>
            );
          })}
        </View>

        {/* list */}
        {list.length ? (
          <Animated.View entering={FadeInDown.duration(220)} style={{ marginTop: 16, marginHorizontal: PAD, borderRadius: 24, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}`, overflow: 'hidden' }}>
            {list.map((x, i) => (
              <Item key={x.q} x={x} q={q} first={i === 0} on={open === all.indexOf(x)} cat={groups[x.g + 1]}
                onToggle={() => setOpen(open === all.indexOf(x) ? null : all.indexOf(x))} />
            ))}
          </Animated.View>
        ) : (
          <Animated.View entering={FadeIn.duration(200)} style={{ marginTop: 16, marginHorizontal: PAD, padding: 22, borderRadius: 24, backgroundColor: P.white, alignItems: 'center', gap: 12 }}>
            <Text style={{ fontFamily: TF.displayMed, fontSize: 16.5, color: P.ink }}>{t('Bunday savol hali yoʻq')}</Text>
            <Btn kind="outline" label={t('Savolni kotibiyatga yuborish')} icon="send" height={46} onPress={() => router.push('/chat')} showArrow={false} />
          </Animated.View>
        )}

        {/* live person */}
        <View style={{ marginTop: 22, marginHorizontal: PAD, borderRadius: 26, overflow: 'hidden', padding: 18, gap: 14 }}>
          <Fill color={G.premium} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: P.latte }}>
              <Text style={{ fontFamily: TF.display, fontSize: 22, color: P.ink }}>b.</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 11, letterSpacing: 0.2, color: P.latte }}>{t('TIRIK ODAM BILAN')}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#8DBF8B' }} />
                <Text style={{ fontFamily: TF.bodyMed, fontSize: 14, color: P.onDark }}>{t('Kotibiyat · onlayn')}</Text>
              </View>
            </View>
            <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.onDark3 }}>{PHONE_TEXT}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn kind="latte" label={t('Chatga yozish')} icon="message-circle" height={48} onPress={() => router.push('/chat')} style={{ flex: 1 }} showArrow={false} />
            <Tap onPress={() => callPhone(PHONE)} label={t('Qoʻngʻiroq')}
              style={{ height: 48, borderRadius: 24, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: 'rgba(231,203,169,.35)' }}>
              <Icon name="phone" size={16} color={P.latte} />
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.onDark }}>{t('Qoʻngʻiroq')}</Text>
            </Tap>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
