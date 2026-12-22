import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { useQueryClient } from '@tanstack/react-query';
import { Icon } from '@/components/Icon';
import { KB_BEHAVIOR, cardNum } from '@/lib/account';
import { BottomBar, Btn, Empty, Header, Skeleton, Status, Tap } from '@/components/v3';
import { BAR_SPACE, Crumb, Fill, GroupLabel, PAD, useRefresh } from '@/components/v3/profile/kit';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { K, useAct, useCards, useMe } from '@/lib/queries';
import type { Card, User } from '@/lib/types';
import { useUI } from '@/store/ui';

/** Card face per brand: gradient, text colour, orb and tag tint. */
const FACE: Record<string, { bg: string; ink: string; orb: string; tag: string }> = {
  Uzcard: { bg: '#5B3D2A', ink: P.onDark, orb: 'rgba(247,242,234,.07)', tag: 'rgba(247,242,234,.16)' },
  Humo: { bg: '#CFA878', ink: P.ink, orb: 'rgba(46,33,26,.07)', tag: 'rgba(46,33,26,.12)' },
  Visa: { bg: '#21140D', ink: '#F3E6D6', orb: 'rgba(231,203,169,.08)', tag: 'rgba(231,203,169,.16)' },
  none: { bg: '#E2D4BF', ink: P.ink, orb: 'rgba(46,33,26,.06)', tag: 'rgba(46,33,26,.1)' },
};
const faceOf = (brand: string | null) => FACE[brand ?? 'none'] ?? FACE.none;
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
const STEP = 56;
const H = 200;

function Tag({ label, bg, ink }: { label: string; bg: string; ink: string }) {
  return (
    <View style={{ height: 24, borderRadius: 12, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: bg }}>
      <Text style={{ fontFamily: TF.bodySemi, fontSize: 11, color: ink }}>{label}</Text>
    </View>
  );
}

/** A bank card face: stack item and live preview of the add form. */
function Face({ brand, title, number, name, exp, tags, height = H, numSize = 17 }: {
  brand: string | null; title: string; number: string; name: string; exp?: string; tags: string[]; height?: number; numSize?: number;
}) {
  const f = faceOf(brand);
  return (
    <View style={{ height, borderRadius: 26, overflow: 'hidden', paddingVertical: 18, paddingHorizontal: 20, justifyContent: 'space-between' }}>
      <Fill color={f.bg} />
      <View pointerEvents="none" style={{ position: 'absolute', right: -50, top: -70, width: 220, height: 220, borderRadius: 110, borderWidth: 30, borderColor: f.orb }} />
      <View pointerEvents="none" style={{ position: 'absolute', right: 40, bottom: -90, width: 160, height: 160, borderRadius: 80, borderWidth: 1, borderColor: f.orb }} />
      <View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <Text style={{ fontFamily: TF.displaySemi, fontSize: 21, letterSpacing: -0.4, color: f.ink }}>{title}</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>{tags.map((x) => <Tag key={x} label={x} bg={f.tag} ink={f.ink} />)}</View>
        </View>
        <View style={{ marginTop: 26, width: 40, height: 30, borderRadius: 7, overflow: 'hidden' }}>
          <Fill color={P.latte} />
        </View>
      </View>
      <View style={{ gap: 6 }}>
        <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: numSize, letterSpacing: 0.2, color: f.ink }}>{number}</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
          <Text numberOfLines={1} style={{ flex: 1, fontFamily: TF.bodySemi, fontSize: 11, letterSpacing: 0.2, textTransform: 'uppercase', color: f.ink, opacity: 0.75 }}>{name}</Text>
          {!!exp && <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: f.ink }}>{exp}</Text>}
        </View>
      </View>
    </View>
  );
}

/** Payment methods: card stack, main and payout card, add with live brand detection, remove. */
export default function Cards() {
  const t = useT();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const confirm = useUI((s) => s.confirm);
  const me = useMe();
  const cards = useCards();
  const refresh = useRefresh(cards.refetch, me.refetch);
  const update = useAct(api.me.update, [K.me]);
  const remove = useAct(api.cards.remove, [K.cards, K.me]);
  const add = useAct(api.cards.add, [K.cards, K.me]);

  const [open, setOpen] = useState(false);
  const [num, setNum] = useState('');
  const [exp, setExp] = useState('');
  const [picked, setPicked] = useState<string | null>(null);

  const list = cards.data ?? [];
  const u = me.data;
  const holder = u ? `${u.name} ${u.surname}`.trim() : '';
  const payoutable = list.filter((c) => c.brand !== 'Click');
  const front = list.find((c) => c.id === picked) ?? list.find((c) => c.id === u?.mainCardId) ?? list[0];
  const order = front ? [...list.filter((c) => c.id !== front.id), front] : list;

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
    onOk: () => remove.mutate(c.id, { onSuccess: () => { setPicked(null); say(t('{brand} •••• {n} oʻchirildi', { brand: c.brand, n: c.last4 })); } }),
  });

  const digits = num.replace(/\D/g, '');
  const mm = +exp.slice(0, 2);
  const yy = +exp.slice(3, 5);
  const now = new Date();
  const curYY = now.getFullYear() % 100;
  const expFull = /^\d{2}\/\d{2}$/.test(exp);
  const expErr = !expFull || mm < 1 || mm > 12 ? t('Muddat OO/YY koʻrinishida boʻlsin')
    : yy < curYY || (yy === curYY && mm < now.getMonth() + 1) ? t('Karta muddati oʻtgan') : '';
  const dup = list.some((c) => c.last4 === digits.slice(-4) && c.brand === brandOf(digits)) && digits.length === 16;
  const detected = digits.length >= 4 ? brandOf(digits) : null;

  const closeForm = () => { setOpen(false); setNum(''); setExp(''); };
  const submitAdd = () => {
    if (digits.length < 16 || expErr) return;
    add.mutate({ number: digits, exp }, {
      onSuccess: (c) => {
        closeForm();
        setPicked(c.id);
        say(t('{brand} •••• {n} qoʻshildi', { brand: c.brand, n: c.last4 }));
      },
    });
  };

  const tagsOf = (c: Card) => [
    ...(c.id === u?.mainCardId ? [t('Asosiy')] : []),
    ...(c.id === u?.payoutCardId ? [t('Maosh')] : []),
  ];

  /* ---------- add mode ---------- */
  if (open) {
    const left = 16 - digits.length;
    const saveLabel = left > 0 ? t('{n} ta raqam qoldi', { n: left }) : !expFull ? t('Muddatni kiriting') : expErr || t('Kartani saqlash');
    const shown = (digits + '•'.repeat(16 - digits.length)).replace(/(.{4})(?=.)/g, '$1 ');
    return (
      <View style={{ flex: 1, backgroundColor: P.bone }}>
        <StatusBar style="dark" />
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={KB_BEHAVIOR}>
          <Header onBack={closeForm} right={<Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: P.meta }}>{digits.length}/16</Text>}>
            <Crumb top={t('Toʻlov usullari')} title={t('Yangi karta')} />
          </Header>
          <ScrollView contentContainerStyle={{ paddingTop: 18, paddingBottom: BAR_SPACE + 10 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Animated.View entering={FadeInDown.duration(240)} style={{ marginHorizontal: PAD, boxShadow: '0 26px 40px -22px rgba(46,33,26,.55)', borderRadius: 26 }}>
              <Face brand={detected} title={detected ?? t('Yangi karta')} number={shown} numSize={20} height={206}
                name={holder || t('Ism Familiya')} exp={exp || 'OO/YY'} tags={[detected ? t('Aniqlandi') : t('Raqamni kiriting')]} />
            </Animated.View>

            <View style={{ marginTop: 18, marginHorizontal: PAD, borderRadius: 24, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}` }}>
              <View style={{ minHeight: 70, paddingHorizontal: 16, paddingVertical: 12, gap: 6 }}>
                <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{t('Karta raqami')}</Text>
                <TextInput value={num} onChangeText={(s) => setNum(groupNum(s))} placeholder="8600 0000 0000 0000" placeholderTextColor={P.faint}
                  keyboardType="number-pad" maxLength={19} autoFocus autoComplete="cc-number" textContentType="creditCardNumber" accessibilityLabel={t('Karta raqami')}
                  style={{ padding: 0, fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: 17, letterSpacing: 0.2, color: P.ink, ...WEB_INPUT }} />
                {dup && <Text style={{ fontFamily: TF.bodyMed, fontSize: 12, color: P.terra }}>{t('Bu karta allaqachon qoʻshilgan')}</Text>}
              </View>
              <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: P.lineSoft }}>
                <View style={{ flex: 1, minHeight: 70, paddingHorizontal: 16, paddingVertical: 12, gap: 6 }}>
                  <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{t('Amal qilish muddati')}</Text>
                  <TextInput value={exp} onChangeText={(s) => setExp(fmtExp(s))} placeholder="12/28" placeholderTextColor={P.faint}
                    keyboardType="number-pad" maxLength={5} autoComplete="cc-exp" accessibilityLabel={t('Amal qilish muddati')} onSubmitEditing={submitAdd}
                    style={{ padding: 0, fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: 17, color: expFull && expErr ? P.danger : P.ink, ...WEB_INPUT }} />
                </View>
                <View style={{ width: 1, backgroundColor: P.lineSoft }} />
                <View style={{ flex: 1, minHeight: 70, paddingHorizontal: 16, paddingVertical: 12, gap: 6 }}>
                  <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{t('Turi')}</Text>
                  <Text style={{ fontFamily: detected ? TF.bodySemi : TF.body, fontSize: detected ? 17 : 13, color: detected ? P.ink : P.faint }}>{detected ?? t('Raqamdan aniqlanadi')}</Text>
                </View>
              </View>
            </View>
            <View style={{ marginTop: 16, marginHorizontal: PAD + 4, flexDirection: 'row', gap: 8 }}>
              <Icon name="shield-check" size={14} color={P.meta} />
              <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 12, lineHeight: 17, color: P.meta }}>{t('Karta maʼlumotlari bankda saqlanadi — BirKun ularni koʻrmaydi.')}</Text>
            </View>
          </ScrollView>
          <BottomBar style={{ flexDirection: 'row', gap: 10 }}>
            <Btn kind="outline" label={t('Bekor')} onPress={closeForm} style={{ width: 108 }} showArrow={false} />
            <Btn label={saveLabel} onPress={submitAdd} loading={add.isPending} disabled={left > 0 || !!expErr} style={{ flex: 1 }} iconRight="check" />
          </BottomBar>
        </KeyboardAvoidingView>
      </View>
    );
  }

  /* ---------- list mode ---------- */
  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <StatusBar style="dark" />
      <Header right={list.length ? <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: P.meta }}>{t('{n} ta karta', { n: list.length })}</Text> : undefined}>
        <Crumb top={t('Pasport')} title={t('Toʻlov usullari')} />
      </Header>
      <ScrollView refreshControl={refresh} contentContainerStyle={{ paddingTop: 18, paddingBottom: BAR_SPACE + 10 }} showsVerticalScrollIndicator={false}>
        {cards.isLoading ? (
          <View style={{ paddingHorizontal: PAD, gap: 14 }}>
            <Skeleton h={H} r={26} />
            <Skeleton h={64} r={20} />
          </View>
        ) : cards.error && !cards.data ? (
          <Status error={cards.error} onRetry={() => cards.refetch()} />
        ) : list.length === 0 ? (
          <Empty icon="credit-card" title={t('Karta yoʻq')}
            text={t('Hali karta qoʻshilmagan. Premium toʻlovi va ish haqi uchun karta kerak boʻladi.')}
            action={t('Karta qoʻshish')} onAction={() => setOpen(true)} />
        ) : (<>
          {/* stack */}
          <View style={{ marginHorizontal: PAD, height: H + (order.length - 1) * STEP }}>
            {order.map((c, i) => {
              const isFront = c.id === front?.id;
              return (
                <Animated.View key={c.id} layout={LinearTransition.duration(260)} style={{
                  position: 'absolute', left: 0, right: 0, top: i * STEP, zIndex: i,
                  borderRadius: 26, boxShadow: isFront ? '0 26px 40px -22px rgba(46,33,26,.65)' : '0 -6px 18px -10px rgba(46,33,26,.35)',
                }}>
                  <Tap onPress={() => setPicked(c.id)} disabled={isFront} scale={0.98} label={`${c.brand} ${c.last4}`} selected={isFront}>
                    <Face brand={c.brand} title={c.brand} number={`•••• •••• •••• ${c.last4}`} name={holder} tags={tagsOf(c)} />
                  </Tap>
                </Animated.View>
              );
            })}
          </View>
          {list.length > 1 && (
            <Text style={{ marginTop: 14, textAlign: 'center', fontFamily: TF.body, fontSize: 12, color: P.meta }}>{t('Kartani oldinga chiqarish uchun ustiga bosing')}</Text>
          )}
          {!!front && (
            <Animated.View entering={FadeIn.duration(200)} style={{ marginTop: 6, flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
              <Tap onPress={() => askRemove(front)} label={t('Oʻchirish')} style={{ height: 40, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name="trash-2" size={14} color={P.danger} />
                <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.danger }}>{t('{brand} •••• {n} ni oʻchirish', { brand: front.brand, n: front.last4 })}</Text>
              </Tap>
            </Animated.View>
          )}

          {/* main card */}
          <GroupLabel style={{ marginTop: 14 }}>{t('Premium toʻlovlar uchun')}</GroupLabel>
          <View style={{ marginHorizontal: PAD, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {list.map((c) => (
              <Radio key={c.id} c={c} on={c.id === u?.mainCardId}
                onPress={() => patchMe({ mainCardId: c.id }, t('{brand} asosiy karta qilindi', { brand: c.brand }))} />
            ))}
          </View>

          {/* payout card */}
          {payoutable.length > 0 && (<>
            <GroupLabel style={{ marginTop: 22 }}>{t('Ish kuni maoshi tushadi')}</GroupLabel>
            <View style={{ marginHorizontal: PAD, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {payoutable.map((c) => (
                <Radio key={c.id} c={c} on={c.id === u?.payoutCardId}
                  onPress={() => patchMe({ payoutCardId: c.id }, t('Ish haqi {brand} kartasiga tushadi', { brand: c.brand }))} />
              ))}
            </View>
          </>)}

          <View style={{ marginTop: 22, marginHorizontal: PAD, padding: 14, borderRadius: 22, backgroundColor: P.linen, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: P.ink }}>
              <Icon name="shield-check" size={18} color={P.latte} />
            </View>
            <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 13, lineHeight: 18, color: P.ink2 }}>{t('Karta maʼlumotlari bankda saqlanadi — BirKun ularni koʻrmaydi.')}</Text>
          </View>
        </>)}
      </ScrollView>
      {!cards.isLoading && !(cards.error && !cards.data) && (
        <BottomBar>
          <Btn label={t('Karta qoʻshish')} icon="plus" onPress={() => setOpen(true)} showArrow={false} />
        </BottomBar>
      )}
    </View>
  );
}

function Radio({ c, on, onPress }: { c: Card; on: boolean; onPress: () => void }) {
  return (
    <Tap onPress={on ? undefined : onPress} role="radio" selected={on} label={`${c.brand} ${c.last4}`} scale={0.96}
      style={{
        width: '31.6%', height: 64, borderRadius: 20, paddingHorizontal: 12, justifyContent: 'center', gap: 3,
        backgroundColor: on ? P.white : 'transparent', borderWidth: on ? 1.5 : 1, borderColor: on ? P.ink : P.line,
      }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.ink }}>{c.brand}</Text>
        <View style={{ width: 16, height: 16, borderRadius: 8, borderWidth: on ? 5 : 1.5, borderColor: on ? P.ink : P.faint }} />
      </View>
      <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.meta }}>•• {c.last4}</Text>
    </Tap>
  );
}
