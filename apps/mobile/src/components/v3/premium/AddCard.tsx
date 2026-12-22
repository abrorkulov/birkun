import { useState } from 'react';
import { Platform, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useQueryClient } from '@tanstack/react-query';
import { Icon } from '@/components/Icon';
import { Btn } from '@/components/v3';
import { brandOf, expError, fmtCard, fmtExp } from '@/lib/premium';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { K } from '@/lib/queries';
import type { Card } from '@/lib/types';
import { useUI } from '@/store/ui';

const webInput = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;

/** Inline "add a card" form (v3). Only brand + last 4 digits are stored by the API. */
export function AddCardV3({ onAdded, onCancel }: { onAdded: (c: Card) => void; onCancel?: () => void }) {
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
  const field = (err: boolean) => ({
    height: 50, borderRadius: 16, paddingHorizontal: 14, backgroundColor: P.bone,
    borderWidth: 1, borderColor: err ? P.danger : P.line, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 10,
  });
  return (
    <Animated.View entering={FadeInDown.duration(220)} style={{ marginTop: 10, borderRadius: 24, padding: 16, backgroundColor: P.white, gap: 10, boxShadow: `0 1px 0 ${P.hairline}` }}>
      <Text style={{ fontFamily: TF.bodyBold, fontSize: 11, letterSpacing: 0.2, color: P.meta }}>{t('YANGI KARTA')}</Text>
      <View>
        <Text style={{ fontFamily: TF.bodyMed, fontSize: 12, color: P.ink2, marginBottom: 6 }}>{t('Karta raqami')}</Text>
        <View style={field(tried && !!numErr)}>
          <Icon name="credit-card" size={17} color={P.coffee} />
          <TextInput value={fmtCard(num)} onChangeText={setNum} keyboardType="number-pad" maxLength={19} placeholder="8600 0000 0000 0000" placeholderTextColor={P.faint}
            accessibilityLabel={t('Karta raqami')} style={[{ flex: 1, height: 48, fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 15, letterSpacing: 0.2, color: P.ink }, webInput]} />
          {!!brand && <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.coffee }}>{brand}</Text>}
        </View>
        {tried && !!numErr && <Text style={{ marginTop: 4, fontFamily: TF.body, fontSize: 12, color: P.danger }}>{t(numErr)}</Text>}
      </View>
      <View>
        <Text style={{ fontFamily: TF.bodyMed, fontSize: 12, color: P.ink2, marginBottom: 6 }}>{t('Amal qilish muddati')}</Text>
        <View style={[field(tried && !!eErr), { width: 140 }]}>
          <TextInput value={fmtExp(exp)} onChangeText={setExp} keyboardType="number-pad" maxLength={5} placeholder={t('OO/YY')} placeholderTextColor={P.faint}
            accessibilityLabel={t('Amal qilish muddati')} style={[{ flex: 1, height: 48, fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 15, letterSpacing: 0.2, color: P.ink }, webInput]} />
        </View>
        {tried && !!eErr && <Text style={{ marginTop: 4, fontFamily: TF.body, fontSize: 12, color: P.danger }}>{t(eErr)}</Text>}
      </View>
      <Text style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 17, color: P.meta }}>{t('Faqat karta turi va oxirgi 4 raqami saqlanadi.')}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {onCancel && <Btn kind="outline" label={t('Bekor qilish')} height={46} onPress={onCancel} style={{ flex: 1, paddingHorizontal: 10 }} />}
        <Btn label={t('Qoʻshish')} height={46} loading={busy} onPress={submit} style={{ flex: 1, paddingHorizontal: 10 }} />
      </View>
    </Animated.View>
  );
}
