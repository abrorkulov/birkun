import { useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linear } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Status, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { K, useAct, useCards, useMe } from '@/lib/queries';
import type { Card, User } from '@/lib/types';
import { useUI } from '@/store/ui';

const cardNum = (c: Card) => (c.brand === 'Click' ? `+998 ••• •• ${c.last4.slice(-2)}` : `•••• ${c.last4}`);
/** Mini bank-card backgrounds (dc_script cardsV, 135deg). */
const cardBg = (brand: string): [string, number][] =>
  brand === 'Humo' ? [['#1d2a24', 0], ['#0f1713', 1]]
    : brand === 'Click' ? [['#1b2233', 0], ['#0e121c', 1]]
      : [['#2c2016', 0], ['#140e0a', 1]];
const LABEL = { fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.dim } as const;
const PLABEL = { fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.62, color: C.paperMuted } as const;
const PINPUT = {
  height: 34, padding: 0, fontFamily: F.monoBold, fontSize: 17, color: C.paperInk,
  borderBottomWidth: 1.5, borderBottomColor: C.paperLine,
} as const;

/** "8600123412341234" -> "8600 1234 1234 1234" */
const groupNum = (s: string) => s.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
/** "1228" -> "12/28" */
const fmtExp = (s: string) => {
  const d = s.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

/** Screen 47 · Toʻlov usullari — design-ref/screens.html L365 */
export default function Cards() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const me = useMe();
  const cards = useCards();
  const scroll = useRef<ScrollViewInstance>(null);

  const update = useAct(api.me.update, [K.me]);
  const remove = useAct(api.cards.remove, [K.cards, K.me]);
  const add = useAct(api.cards.add, [K.cards, K.me]);

  const [open, setOpen] = useState(false);
  const [num, setNum] = useState('');
  const [exp, setExp] = useState('');

  const list = cards.data ?? [];
  const u = me.data;

  /** Patch the cached user right away, roll back if the server refuses. */
  const patchMe = (p: Parameters<typeof api.me.update>[0], ok?: string) => {
    const prev = qc.getQueryData<User>(K.me);
    if (prev) qc.setQueryData<User>(K.me, { ...prev, ...p });
    update.mutate(p, {
      onSuccess: () => { if (ok) say(ok); },
      onError: () => { if (prev) qc.setQueryData<User>(K.me, prev); },
    });
  };

  const askRemove = (c: Card) => {
    tap();
    Alert.alert(t('Kartani oʻchirasizmi?'), `${c.brand} ${cardNum(c)}`, [
      { text: t('Bekor qilish'), style: 'cancel' },
      {
        text: t('Oʻchirish'), style: 'destructive',
        onPress: () => remove.mutate(c.id, { onSuccess: () => say(t('{brand} •••• {n} oʻchirildi', { brand: c.brand, n: c.last4 })) }),
      },
    ]);
  };

  const submitAdd = () => {
    const d = num.replace(/\D/g, '');
    if (d.length < 16) return say(t('Karta raqami 16 ta raqam boʻlsin'));
    if (!/^\d{2}\/\d{2}$/.test(exp) || +exp.slice(0, 2) < 1 || +exp.slice(0, 2) > 12) return say(t('Muddat OO/YY koʻrinishida boʻlsin'));
    add.mutate({ number: d, exp }, {
      onSuccess: (c) => {
        setOpen(false); setNum(''); setExp('');
        say(t('{brand} •••• {n} qoʻshildi', { brand: c.brand, n: c.last4 }));
      },
    });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flex: 1, paddingTop: ins.top }}>
        <View style={{ paddingTop: 10, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Pressable hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}>
            <Icon name="arrow-left" size={22} />
          </Pressable>
          <Text style={{ fontFamily: F.serif, fontSize: 24, color: C.ink }}>{t('Toʻlov usullari')}</Text>
        </View>

        <ScrollView ref={scroll} contentContainerStyle={{ paddingTop: 16, paddingHorizontal: 22, paddingBottom: 40 + ins.bottom, gap: 12 }}
          keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text style={LABEL}>{t('PREMIUM TOʻLOVI UCHUN')}</Text>

          {cards.isLoading || cards.error ? (
            <Status loading={cards.isLoading} error={cards.error} onRetry={() => cards.refetch()} />
          ) : list.length === 0 ? (
            <Text style={{ fontFamily: F.serifItalic, fontSize: 17, lineHeight: 24, color: C.muted }}>
              {t('Hali karta qoʻshilmagan. Premium toʻlovi va ish haqi uchun karta kerak boʻladi.')}
            </Text>
          ) : list.map((c) => {
            const main = c.id === u?.mainCardId;
            return (
              <Pressable key={c.id}
                onPress={() => { if (main) return; tap(); patchMe({ mainCardId: c.id }, t('{brand} asosiy karta qilindi', { brand: c.brand })); }}
                onLongPress={() => askRemove(c)}
                style={({ pressed }) => ({
                  height: 84, paddingVertical: 14, paddingHorizontal: 16, justifyContent: 'space-between', overflow: 'hidden',
                  borderWidth: main ? 1.5 : 1, borderColor: main ? C.amber : 'rgba(241,231,216,.1)', opacity: pressed ? 0.85 : 1,
                })}>
                <Linear angle={135} stops={cardBg(c.brand)} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontFamily: F.sansBold, fontSize: 12, letterSpacing: 1.92, color: C.ink }}>{c.brand.toUpperCase()}</Text>
                  {main && (
                    <View style={{ paddingVertical: 3, paddingHorizontal: 7, backgroundColor: C.amber }}>
                      <Text style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.26, color: C.onAmber }}>{t('ASOSIY')}</Text>
                    </View>
                  )}
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontFamily: F.monoBold, fontSize: 17, letterSpacing: 1.36, color: '#cbbba6' }}>{cardNum(c)}</Text>
                  <Pressable hitSlop={10} onPress={() => askRemove(c)}>
                    <Icon name="trash-2" size={16} color={C.dim} />
                  </Pressable>
                </View>
              </Pressable>
            );
          })}

          {/* payout card */}
          {list.some((c) => c.brand !== 'Click') && (<>
            <Text style={[LABEL, { paddingTop: 10 }]}>{t('ISH HAQI QAYSI KARTAGA')}</Text>
            <View>
              {list.filter((c) => c.brand !== 'Click').map((c) => {
                const on = c.id === u?.payoutCardId;
                return (
                  <Pressable key={c.id} onPress={() => { if (on) return; tap(); patchMe({ payoutCardId: c.id }); }}
                    style={{ height: 50, flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: 1, borderBottomColor: C.line }}>
                    <Icon name="banknote" size={18} color={C.greenSoft} />
                    <Text style={{ flex: 1, fontFamily: F.sansMedium, fontSize: 15, color: C.ink }}>{c.brand} {cardNum(c)}</Text>
                    <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: on ? 5 : 1.5, borderColor: C.greenSoft }} />
                  </Pressable>
                );
              })}
            </View>
          </>)}

          {/* add card */}
          {!open ? (
            <Pressable onPress={() => { tap(); setOpen(true); }}
              style={({ pressed }) => ({
                marginTop: 6, height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
                borderWidth: 1, borderColor: 'rgba(228,182,115,.4)', opacity: pressed ? 0.8 : 1,
              })}>
              <Icon name="plus" size={15} color={C.amber} />
              <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.76, color: C.amber }}>{t('KARTA QOʻSHISH')}</Text>
            </Pressable>
          ) : (
            <View style={{ marginTop: 6, padding: 18, gap: 14 }}
              onLayout={() => setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50)}>
              <Linear stops={[[C.paper, 0], ['#eadbc0', 1]]} />
              <View style={{ gap: 6 }}>
                <Text style={PLABEL}>{t('KARTA RAQAMI')}</Text>
                <TextInput value={num} onChangeText={(s) => setNum(groupNum(s))} placeholder="8600 0000 0000 0000"
                  placeholderTextColor="rgba(43,32,22,.35)" keyboardType="number-pad" maxLength={19} autoFocus style={PINPUT} />
              </View>
              <View style={{ gap: 6, maxWidth: 120 }}>
                <Text style={PLABEL}>{t('MUDDATI')}</Text>
                <TextInput value={exp} onChangeText={(s) => setExp(fmtExp(s))} placeholder="12/28"
                  placeholderTextColor="rgba(43,32,22,.35)" keyboardType="number-pad" maxLength={5} style={PINPUT} />
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Pressable onPress={() => { tap(); setOpen(false); }}
                  style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.paperLine }}>
                  <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.54, color: C.paperInk }}>{t('BEKOR')}</Text>
                </Pressable>
                <Pressable disabled={add.isPending} onPress={() => { tap(); submitAdd(); }}
                  style={{ flex: 1.4, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: C.paperInk, opacity: add.isPending ? 0.6 : 1 }}>
                  <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.54, color: C.paper }}>{t('QOʻSHISH')}</Text>
                </Pressable>
              </View>
            </View>
          )}

          <View style={{ marginTop: 8, flexDirection: 'row', gap: 10 }}>
            <View style={{ marginTop: 2 }}><Icon name="shield-check" size={15} color={C.amber} /></View>
            <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 12, lineHeight: 18.6, color: C.muted }}>
              {t('Karta maʼlumotlari bankda saqlanadi — BirKun ularni koʻrmaydi.')}
            </Text>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
