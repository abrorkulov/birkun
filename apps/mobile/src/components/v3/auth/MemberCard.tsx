/** Live membership card of the anketa (artboard Anketa.dc.html). */
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { DayRing } from '@/components/v3';
import { initials } from '@/lib/format';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { Orb } from './kit';

export function MemberCard({ no, name, dream, city, secret, since, style }: {
  no: string; name: string; dream: string; city: string; secret: string; since?: string; style?: StyleProp<ViewStyle>;
}) {
  const t = useT();
  const d = since ? new Date(since) : new Date();
  const cells = [
    { k: t('SHAHAR'), v: city || '—', mono: false },
    // the profession itself is never shown, only that it is filled in
    { k: t('KASB'), v: secret ? '•'.repeat(Math.min(6, Math.max(4, secret.length))) : '—', mono: true },
    { k: t('AʼZO'), v: `${String(d.getMonth() + 1).padStart(2, '0')}·${String(d.getFullYear()).slice(2)}`, mono: true },
  ];
  return (
    <View accessible accessibilityLabel={`${t('Aʼzolik kartasi')}: ${name || t('Ismingiz')}`} style={[{ borderRadius: 26, boxShadow: '0 24px 40px -26px rgba(46,33,26,.7)' }, style]}>
      <LinearGradient colors={[P.mocha2, P.mocha3]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ height: 164, borderRadius: 26, overflow: 'hidden', paddingVertical: 18, paddingHorizontal: 20 }}>
        <Orb size={210} from="#6F4E37" to="#3A2A20" style={{ right: -54, bottom: -64 }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontFamily: TF.display, fontSize: 15, letterSpacing: -0.3, color: P.onDark }}>BirKun</Text>
          <Text style={{ fontFamily: TF.mono, fontSize: 11, letterSpacing: 0.9, color: P.latte }}>{t('AʼZO № {n}', { n: no })}</Text>
        </View>
        <View style={{ marginTop: 10, paddingRight: 24 }}>
          <Text numberOfLines={1} style={{ fontFamily: TF.display, fontSize: 27, lineHeight: 32, letterSpacing: -0.95, color: P.onDark, opacity: name ? 1 : 0.45 }}>{name || t('Ismingiz')}</Text>
          <Text numberOfLines={1} style={{ fontFamily: TF.accent, fontSize: 18, lineHeight: 22, color: P.latte, paddingRight: 56 }}>
            {dream ? t('bir kun — {d}', { d: dream.toLowerCase() }) : t('orzuingizni yozing')}
          </Text>
        </View>
        <View style={{ position: 'absolute', left: 20, right: 92, bottom: 16, flexDirection: 'row', gap: 12 }}>
          {cells.map((c, i) => (
            <View key={c.k} style={{ gap: 3, flexShrink: i === 0 ? 1 : 0 }}>
              <Text style={{ fontFamily: TF.bodyBold, fontSize: 10, letterSpacing: 1, color: '#B9A48F' }}>{c.k}</Text>
              <Text numberOfLines={1} style={{ fontFamily: c.mono ? TF.mono : TF.bodySemi, fontSize: 13, lineHeight: 17, letterSpacing: i === 1 ? 0.8 : 0, color: P.onDark }}>{c.v}</Text>
            </View>
          ))}
        </View>
        <View style={{ position: 'absolute', right: 20, bottom: 18 }}>
          <DayRing from={6.5} to={15} size={62} stroke={5} track="rgba(247,242,234,.1)">
            <Text style={{ fontFamily: TF.display, fontSize: 15, color: P.latte }}>{name ? initials(name) : 'BK'}</Text>
          </DayRing>
        </View>
      </LinearGradient>
    </View>
  );
}
