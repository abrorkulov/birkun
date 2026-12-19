import { useState } from 'react';
import { Platform, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useQueryClient } from '@tanstack/react-query';
import { Linear } from '@/components/Gradients';
import { Btn } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { K } from '@/lib/queries';
import type { Card } from '@/lib/types';
import { useUI } from '@/store/ui';

/** "8600123412341234" → "8600 1234 1234 1234" */
export const fmtCard = (v: string) => v.replace(/\D/g, '').slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');
/** "1228" → "12/28" */
export const fmtExp = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};
/** Same brand rule as the API (apps/api/src/lib/util.ts brandOf). */
export const brandOf = (digits: string) =>
  digits.startsWith('9860') ? 'Humo' : digits.startsWith('8600') || digits.startsWith('5614') ? 'Uzcard' : digits.startsWith('4') ? 'Visa' : digits.length >= 4 ? 'Visa' : '';

/** Returns an error key (Uzbek source) or null when the expiry is a valid, future MM/YY. */
export function expError(exp: string, now = new Date()) {
  const m = exp.match(/^(\d{2})\/(\d{2})$/);
  if (!m) return 'Muddat OO/YY koʻrinishida boʻlsin';
  const mm = Number(m[1]);
  const yy = 2000 + Number(m[2]);
  if (mm < 1 || mm > 12) return 'Oy 01 dan 12 gacha boʻlsin';
  if (yy < now.getFullYear() || (yy === now.getFullYear() && mm < now.getMonth() + 1)) return 'Karta muddati tugagan';
  return null;
}

const webInput = Platform.OS === 'web' ? { outlineStyle: 'none' as never } : null;

/**
 * Inline "add a card" form on paper. Only brand + last 4 digits are stored by the API.
 * Calls `onAdded` with the new card (already put into the cards cache).
 */
export function AddCardForm({ onAdded, onCancel }: { onAdded: (c: Card) => void; onCancel?: () => void }) {
  const t = useT();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const [num, setNum] = useState('');
  const [exp, setExp] = useState('');
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);
  const digits = num.replace(/\D/g, '');
  const numErr = digits.length !== 16 ? 'Karta raqami 16 ta raqam boʻlsin' : null;
  const eErr = expError(exp);
  const brand = brandOf(digits);

  const submit = async () => {
    setTried(true);
    if (numErr || eErr || busy) return;
    setBusy(true);
    try {
      const card = await api.cards.add({ number: digits, exp });
      qc.setQueryData<Card[]>(K.cards, (old) => [...(old ?? []), card]);
      qc.invalidateQueries({ queryKey: K.cards });
      say(t('Karta qoʻshildi'));
      onAdded(card);
    } catch (e) {
      say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi'));
    } finally {
      setBusy(false);
    }
  };

  const field = { height: 46, paddingHorizontal: 12, borderBottomWidth: 1.5, borderColor: C.paperLine, fontFamily: F.monoBold, fontSize: 17, letterSpacing: 1, color: C.paperInk, ...webInput };

  return (
    <Animated.View entering={FadeInDown.duration(240)} style={{ marginTop: 12, padding: 18, gap: 14, overflow: 'hidden', borderRadius: 2, boxShadow: '0 14px 26px -12px rgba(0,0,0,.7)' }}>
      <Linear stops={[['#f6eddb', 0], ['#eadbc0', 1]]} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.8, color: C.paperMuted }}>{t('YANGI KARTA')}</Text>
        {!!brand && <Text style={{ fontFamily: F.sansBold, fontSize: 12, color: C.paperInk }}>{brand}</Text>}
      </View>
      <View style={{ gap: 4 }}>
        <Text style={{ fontFamily: F.sans, fontSize: 11, color: C.paperMuted }}>{t('Karta raqami')}</Text>
        <TextInput value={num} onChangeText={(v) => setNum(fmtCard(v))} keyboardType="number-pad" inputMode="numeric" maxLength={19}
          placeholder="8600 0000 0000 0000" placeholderTextColor="rgba(43,32,22,.28)" autoComplete="off" style={field} accessibilityLabel={t('Karta raqami')} />
        {tried && numErr && <Text style={{ fontFamily: F.sans, fontSize: 11, color: C.red }}>{t(numErr)}</Text>}
      </View>
      <View style={{ flexDirection: 'row', gap: 16, alignItems: 'flex-start' }}>
        <View style={{ width: 120, gap: 4 }}>
          <Text style={{ fontFamily: F.sans, fontSize: 11, color: C.paperMuted }}>{t('Amal qilish muddati')}</Text>
          <TextInput value={exp} onChangeText={(v) => setExp(fmtExp(v))} keyboardType="number-pad" inputMode="numeric" maxLength={5}
            placeholder={t('OO/YY')} placeholderTextColor="rgba(43,32,22,.28)" autoComplete="off" style={field} accessibilityLabel={t('Amal qilish muddati')} />
        </View>
        <Text style={{ flex: 1, marginTop: 20, fontFamily: F.sans, fontSize: 11, lineHeight: 16, color: C.paperMuted }}>
          {t('Faqat karta turi va oxirgi 4 raqami saqlanadi.')}
        </Text>
      </View>
      {tried && eErr && <Text style={{ marginTop: -8, fontFamily: F.sans, fontSize: 11, color: C.red }}>{t(eErr)}</Text>}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {onCancel && <Btn kind="ghost" label={t('BEKOR QILISH')} height={46} onPress={onCancel} style={{ flex: 1 }} textStyle={{ letterSpacing: 1.2, color: C.paperMuted }} />}
        <Btn kind="dark" label={t('QOʻSHISH')} height={46} loading={busy} onPress={submit} style={{ flex: 1 }} textStyle={{ letterSpacing: 1.6 }} />
      </View>
    </Animated.View>
  );
}
