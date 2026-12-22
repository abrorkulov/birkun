/** Card that says whether this phone will ring before a booked day, and turns it on. Shown only where the phone can ring. */
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/v3';
import { monthName } from '@/components/v3/discover/dates';
import { uzParts } from '@/components/v3/work/helpers';
import { useT } from '@/i18n';
import { useMe, useTickets } from '@/lib/queries';
import { remindersFor, useAllowed } from '@/lib/remind';
import { usePrefs } from '@/store/session';
import { P, TF } from '@/theme/v3';

/** `quiet`: say nothing once reminders are on (used outside settings). */
export function Ring({ style, quiet }: { style?: StyleProp<ViewStyle>; quiet?: boolean }) {
  const t = useT();
  const lang = usePrefs((s) => s.lang);
  const { state, ask } = useAllowed();
  const tickets = useTickets().data ?? [];
  const wanted = useMe().data?.notif?.shift;
  if (state === 'none' || (quiet && (state === 'on' || !wanted))) return null;
  const next = remindersFor(tickets, t)[0];
  const p = next && uzParts(next.at);
  const on = state === 'on';
  const text = !on ? t('Kuningizdan bir kun va 2 soat oldin telefon oʻzi eslatadi')
    : !wanted ? t('Smena eslatmasi oʻchirilgan')
      : p ? t('Keyingisi: {d} {m}, {h}', { d: p.d, m: monthName(lang, p.m).slice(0, 3).toLowerCase(), h: `${String(p.h).padStart(2, '0')}:${String(p.min).padStart(2, '0')}` }) : t('Kun band qilsangiz, eslatma oʻzi qoʻyiladi');
  return (
    <View style={[{ borderRadius: 24, backgroundColor: on ? '#D3B893' : '#D9A066', padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }, style]}>
      <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: P.ink }}><Icon name="bell" size={19} color="#EFA94A" /></View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: TF.bodySemi, fontSize: 15, color: P.ink }}>{on ? t('Telefon eslatadi') : t('Telefon eslatsinmi?')}</Text>
        <Text style={{ fontFamily: TF.body, fontSize: 13, lineHeight: 17, color: '#4A2F1B' }}>{text}</Text>
      </View>
      {!on && (
        <Tap onPress={ask} label={t('Yoqish')} style={{ height: 42, paddingHorizontal: 16, borderRadius: 21, justifyContent: 'center', backgroundColor: P.ink }}>
          <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.onDark }}>{t('Yoqish')}</Text>
        </Tap>
      )}
    </View>
  );
}
