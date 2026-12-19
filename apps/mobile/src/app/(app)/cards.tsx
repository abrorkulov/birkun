import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linear, Radial } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Card as KitCard, Empty, Header, Press, Section, Skeleton } from '@/components/kit';
import { Btn, Radio, Status, tap } from '@/components/ui';
import { KB_BEHAVIOR, PLABEL, cardNum, useRefresh } from '@/components/profile/shared';
import { C, F, R } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { K, useAct, useCards, useMe } from '@/lib/queries';
import type { Card, User } from '@/lib/types';
import { useUI } from '@/store/ui';

/** Card face per brand: background gradient, accent line and the brand mark style. */
const FACE: Record<string, { bg: [string, number][]; glow: string; mark: string; ink: string }> = {
  Uzcard: { bg: [['#3a2a1a', 0], ['#20160e', 0.55], ['#120c08', 1]], glow: 'rgba(228,182,115,.28)', mark: '#e4b673', ink: '#f1e7d8' },
  Humo: { bg: [['#1d3a2c', 0], ['#12241b', 0.55], ['#0b140f', 1]], glow: 'rgba(108,192,147,.28)', mark: '#8fdcb0', ink: '#eef7f1' },
  Visa: { bg: [['#1f2a4d', 0], ['#141b33', 0.55], ['#0b0f1e', 1]], glow: 'rgba(159,180,216,.3)', mark: '#c9d6f2', ink: '#eef2fb' },
  Click: { bg: [['#1b2a40', 0], ['#111a29', 1]], glow: 'rgba(120,170,255,.25)', mark: '#8fb8ff', ink: '#eef2fb' },
};
const faceOf = (brand: string) => FACE[brand] ?? FACE.Visa;
/** Same rule as the API (apps/api/src/lib/util.ts brandOf). */
const brandOf = (d: string) => (d.startsWith('9860') ? 'Humo' : d.startsWith('8600') || d.startsWith('5614') ? 'Uzcard' : 'Visa');

/** "8600123412341234" -> "8600 1234 1234 1234" */
const groupNum = (s: string) => s.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
/** "1228" -> "12/28" */
const fmtExp = (s: string) => {
  const d = s.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};
const WEB_INPUT = Platform.OS === 'web' ? { outlineStyle: 'none' as never } : null;

function BrandMark({ brand, color }: { brand: string; color: string }) {
  if (brand === 'Visa') return <Text style={{ fontFamily: F.sansBold, fontStyle: 'italic', fontSize: 20, letterSpacing: 0.5, color }}>VISA</Text>;
  return <Text style={{ fontFamily: F.sansBold, fontSize: 13, letterSpacing: 2, color }}>{brand.toUpperCase()}</Text>;
}

/** A bank card face (list item and live preview in the add form). */
function CardFace({ brand, number, exp, main }: { brand: string; number: string; exp?: string; main?: boolean }) {
  const t = useT();
  const f = faceOf(brand);
  return (
    <View style={{
      height: 168, borderRadius: 14, padding: 18, justifyContent: 'space-between', overflow: 'hidden',
      borderWidth: main ? 1.5 : 1, borderColor: main ? C.amber : 'rgba(241,231,216,.12)',
      boxShadow: main ? '0 16px 30px -14px rgba(228,182,115,.45)' : '0 16px 30px -16px rgba(0,0,0,.9)',
    }}>
      <Linear angle={135} stops={f.bg} />
      <Radial cx={0.9} cy={0} rx={0.8} ry={0.9} stops={[[f.glow, 0], ['rgba(0,0,0,0)', 1]]} />
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,.18)' }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <BrandMark brand={brand} color={f.mark} />
        {main && (
          <View style={{ paddingVertical: 3, paddingHorizontal: 8, borderRadius: 3, backgroundColor: C.amber }}>
            <Text style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.26, color: C.onAmber }}>{t('ASOSIY')}</Text>
          </View>
        )}
      </View>
      {/* chip */}
      <View style={{ width: 38, height: 28, borderRadius: 5, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(0,0,0,.25)' }}>
        <Linear angle={135} stops={[['#f6d9a8', 0], ['#c79a55', 0.6], ['#8a6a35', 1]]} />
        <View style={{ position: 'absolute', top: 13, left: 0, right: 0, height: 1, backgroundColor: 'rgba(0,0,0,.25)' }} />
        <View style={{ position: 'absolute', left: 18, top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(0,0,0,.25)' }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1, fontFamily: F.monoBold, fontSize: 18, letterSpacing: 1.4, color: f.ink }}>{number}</Text>
        {!!exp && <Text style={{ marginLeft: 10, fontFamily: F.mono, fontSize: 12, color: 'rgba(241,231,216,.7)' }}>{exp}</Text>}
      </View>
    </View>
  );
}

/** Screen 47 · Toʻlov usullari — design-ref/screens.html L365 */
export default function Cards() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const confirm = useUI((s) => s.confirm);
  const me = useMe();
  const cards = useCards();
  const refresh = useRefresh(cards.refetch, me.refetch);
  const scroll = useRef<ScrollViewInstance>(null);

  const update = useAct(api.me.update, [K.me]);
  const remove = useAct(api.cards.remove, [K.cards, K.me]);
  const add = useAct(api.cards.add, [K.cards, K.me]);

  const [open, setOpen] = useState(false);
  const [num, setNum] = useState('');
  const [exp, setExp] = useState('');
  const [tried, setTried] = useState(false);

  const list = cards.data ?? [];
  const u = me.data;
  const payoutable = list.filter((c) => c.brand !== 'Click');

  /** Patch the cached user right away, roll back if the server refuses. */
  const patchMe = (p: Parameters<typeof api.me.update>[0], ok?: string) => {
    const prev = qc.getQueryData<User>(K.me);
    if (prev) qc.setQueryData<User>(K.me, { ...prev, ...p });
    update.mutate(p, {
      onSuccess: () => { if (ok) say(ok); },
      onError: () => { if (prev) qc.setQueryData<User>(K.me, prev); },
    });
  };

  const askRemove = (c: Card) => confirm({
    title: t('Kartani oʻchirasizmi?'),
    body: `${c.brand} ${cardNum(c)}` + (c.id === u?.mainCardId || c.id === u?.payoutCardId
      ? ` · ${t('Bu karta asosiy yoki ish haqi kartasi — boshqasini tanlashni unutmang.')}` : ''),
    ok: t('OʻCHIRISH'),
    danger: true,
    onOk: () => remove.mutate(c.id, { onSuccess: () => say(t('{brand} •••• {n} oʻchirildi', { brand: c.brand, n: c.last4 })) }),
  });

  const digits = num.replace(/\D/g, '');
  const mm = +exp.slice(0, 2);
  const yy = +exp.slice(3, 5);
  const now = new Date();
  const curYY = now.getFullYear() % 100;
  const numErr = digits.length < 16 ? t('Karta raqami 16 ta raqam boʻlsin') : '';
  const expErr = !/^\d{2}\/\d{2}$/.test(exp) || mm < 1 || mm > 12 ? t('Muddat OO/YY koʻrinishida boʻlsin')
    : yy < curYY || (yy === curYY && mm < now.getMonth() + 1) ? t('Karta muddati oʻtgan') : '';
  const dup = list.some((c) => c.last4 === digits.slice(-4) && c.brand === brandOf(digits)) && digits.length === 16;

  const closeForm = () => { setOpen(false); setNum(''); setExp(''); setTried(false); };

  const submitAdd = () => {
    setTried(true);
    if (numErr || expErr) return;
    add.mutate({ number: digits, exp }, {
      onSuccess: (c) => {
        closeForm();
        say(t('{brand} •••• {n} qoʻshildi', { brand: c.brand, n: c.last4 }));
      },
    });
  };

  const input = (err: boolean) => ({
    height: 40, padding: 0, fontFamily: F.monoBold, fontSize: 18, color: C.paperInk,
    borderBottomWidth: 1.5, borderBottomColor: err ? C.red : C.paperLine, ...WEB_INPUT,
  });

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={KB_BEHAVIOR}>
        <ScrollView ref={scroll} refreshControl={refresh} contentContainerStyle={{ paddingBottom: 40 + ins.bottom, gap: 14 }}
          keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Header title={t('Toʻlov usullari')} sub={t('Asosiy karta Premium toʻlovi uchun, ish haqi esa tanlangan kartaga tushadi.')} />

          <Section title={t('KARTALARIM')} style={{ paddingTop: 8 }} />

          {cards.isLoading ? (
            <View style={{ paddingHorizontal: 22, gap: 14 }}><Skeleton h={168} r={14} /><Skeleton h={168} r={14} /></View>
          ) : cards.error && !cards.data ? (
            <Status error={cards.error} onRetry={() => cards.refetch()} />
          ) : list.length === 0 && !open ? (
            <Empty icon="credit-card" title={t('Karta yoʻq')}
              text={t('Hali karta qoʻshilmagan. Premium toʻlovi va ish haqi uchun karta kerak boʻladi.')} />
          ) : (
            <View style={{ paddingHorizontal: 22, gap: 18 }}>
              {list.map((c, i) => {
                const main = c.id === u?.mainCardId;
                const payout = c.id === u?.payoutCardId;
                return (
                  <Animated.View key={c.id} entering={FadeInDown.delay(Math.min(i, 8) * 50).duration(260)} layout={LinearTransition.duration(220)} style={{ gap: 10 }}>
                    <Press scale={0.98} accessibilityLabel={`${c.brand} ${c.last4}`}
                      onPress={() => { if (!main) patchMe({ mainCardId: c.id }, t('{brand} asosiy karta qilindi', { brand: c.brand })); }}>
                      <CardFace brand={c.brand} number={cardNum(c)} main={main} />
                    </Press>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      {main ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                          <Icon name="check" size={14} color={C.amber} />
                          <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.2, color: C.amber }}>{t('ASOSIY KARTA')}</Text>
                        </View>
                      ) : (
                        <Pressable hitSlop={8} style={{ flex: 1 }} onPress={() => { tap(); patchMe({ mainCardId: c.id }, t('{brand} asosiy karta qilindi', { brand: c.brand })); }}>
                          <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.2, color: C.muted }}>{t('ASOSIY QILISH')}</Text>
                        </Pressable>
                      )}
                      {payout && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginRight: 8 }}>
                          <Icon name="banknote" size={14} color={C.greenSoft} />
                          <Text style={{ fontFamily: F.sans, fontSize: 11, color: C.greenSoft }}>{t('ish haqi')}</Text>
                        </View>
                      )}
                      <Press onPress={() => askRemove(c)} hitSlop={8} scale={0.9} accessibilityLabel={t('Oʻchirish')}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        <Icon name="trash-2" size={14} color={C.redPale} />
                        <Text style={{ fontFamily: F.sans, fontSize: 12, color: C.redPale }}>{t('Oʻchirish')}</Text>
                      </Press>
                    </View>
                  </Animated.View>
                );
              })}
            </View>
          )}

          {/* payout card */}
          {payoutable.length > 0 && (<>
            <Section title={t('ISH HAQI QAYSI KARTAGA')} style={{ paddingTop: 12 }} />
            <KitCard pad={0} style={{ marginHorizontal: 22, paddingHorizontal: 14 }}>
              {payoutable.map((c, i) => {
                const on = c.id === u?.payoutCardId;
                return (
                  <Pressable key={c.id} onPress={() => { if (on) return; tap(); patchMe({ payoutCardId: c.id }, t('Ish haqi {brand} kartasiga tushadi', { brand: c.brand })); }}
                    accessibilityRole="radio" accessibilityState={{ checked: on }}
                    style={({ pressed }) => ({ height: 54, flexDirection: 'row', alignItems: 'center', gap: 14, borderTopWidth: i ? 1 : 0, borderTopColor: C.line, opacity: pressed ? 0.7 : 1 })}>
                    <Icon name="banknote" size={18} color={C.greenSoft} />
                    <Text style={{ flex: 1, fontFamily: F.sansMedium, fontSize: 15, color: C.ink }}>{c.brand} {cardNum(c)}</Text>
                    <Radio on={on} color={C.greenSoft} />
                  </Pressable>
                );
              })}
            </KitCard>
          </>)}

          {/* add card */}
          <View style={{ paddingHorizontal: 22, paddingTop: 8 }}>
            {!open ? (
              <Btn kind="outline" icon="plus" label={t('KARTA QOʻSHISH')} onPress={() => { setOpen(true); setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 120); }} />
            ) : (
              <Animated.View entering={FadeIn.duration(220)} style={{ gap: 14 }}>
                <CardFace brand={digits.length >= 4 ? brandOf(digits) : 'Uzcard'} number={num || '0000 0000 0000 0000'} exp={exp || 'OO/YY'} />
                <View style={{ padding: 18, gap: 16, borderRadius: R.xs, overflow: 'hidden' }}>
                  <Linear stops={[[C.paper, 0], ['#eadbc0', 1]]} />
                  <View style={{ gap: 6 }}>
                    <Text style={PLABEL}>{t('KARTA RAQAMI')}</Text>
                    <TextInput value={num} onChangeText={(s) => setNum(groupNum(s))} placeholder="8600 0000 0000 0000"
                      placeholderTextColor="rgba(43,32,22,.35)" keyboardType="number-pad" maxLength={19} autoFocus
                      autoComplete="cc-number" textContentType="creditCardNumber" style={input(tried && !!numErr)} />
                    {tried && !!numErr && <Text style={{ fontFamily: F.sansMedium, fontSize: 12, color: C.red }}>{numErr}</Text>}
                    {dup && <Text style={{ fontFamily: F.sansMedium, fontSize: 12, color: C.paperMuted }}>{t('Bu karta allaqachon qoʻshilgan')}</Text>}
                  </View>
                  <View style={{ gap: 6, maxWidth: 140 }}>
                    <Text style={PLABEL}>{t('MUDDATI')}</Text>
                    <TextInput value={exp} onChangeText={(s) => setExp(fmtExp(s))} placeholder="12/28"
                      placeholderTextColor="rgba(43,32,22,.35)" keyboardType="number-pad" maxLength={5}
                      autoComplete="cc-exp" style={input(tried && !!expErr)} onSubmitEditing={submitAdd} />
                  </View>
                  {tried && !!expErr && <Text style={{ fontFamily: F.sansMedium, fontSize: 12, color: C.red, marginTop: -8 }}>{expErr}</Text>}
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Pressable onPress={() => { tap(); closeForm(); }}
                      style={{ flex: 1, height: 46, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.paperLine, borderRadius: R.xs }}>
                      <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.54, color: C.paperInk }}>{t('BEKOR')}</Text>
                    </Pressable>
                    <Pressable disabled={add.isPending} onPress={() => { tap(); submitAdd(); }}
                      style={{ flex: 1.4, height: 46, alignItems: 'center', justifyContent: 'center', backgroundColor: C.paperInk, borderRadius: R.xs, opacity: add.isPending ? 0.6 : 1 }}>
                      <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.54, color: C.paper }}>{add.isPending ? t('QOʻSHILMOQDA…') : t('QOʻSHISH')}</Text>
                    </Pressable>
                  </View>
                </View>
              </Animated.View>
            )}
          </View>

          <View style={{ marginTop: 4, marginHorizontal: 22, flexDirection: 'row', gap: 10 }}>
            <View style={{ marginTop: 2 }}><Icon name="shield-check" size={15} color={C.amber} /></View>
            <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 12, lineHeight: 18.6, color: C.muted }}>
              {t('Karta maʼlumotlari bankda saqlanadi — BirKun ularni koʻrmaydi.')}
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
