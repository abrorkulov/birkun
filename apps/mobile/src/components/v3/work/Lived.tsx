/** What the lived days add up to: days, hours and different professions. Hidden until the first one. */
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { discOf } from '@/components/v3/disc/art';
import { Disc } from '@/components/v3/disc/Drawing';
import { useCountUp } from '@/components/v3/disc/scenes';
import { useT } from '@/i18n';
import { useTickets } from '@/lib/queries';
import { TF } from '@/theme/v3';
import { dayHours, hoursText, memoriesOf } from './helpers';

export function Lived({ style }: { style?: StyleProp<ViewStyle> }) {
  const t = useT();
  const lived = memoriesOf(useTickets().data);
  const h = lived.reduce((s, x) => s + dayHours(x.door), 0);
  const n = useCountUp(lived.length);
  if (!lived.length) return null;
  const last = lived[lived.length - 1];
  const kinds = new Set(lived.map((x) => x.door.prof)).size;
  return (
    <View style={[{ height: 128, borderRadius: 26, overflow: 'hidden', backgroundColor: '#6A3D24', padding: 18, justifyContent: 'flex-end' }, style]}>
      <View style={{ position: 'absolute', right: -34, top: -26 }}><Disc kind={discOf(last.door.icon)} size={176} live="loop" /></View>
      <Text style={{ fontFamily: TF.display, fontSize: 44, lineHeight: 48, letterSpacing: -1.6, color: '#FBF3E6' }}>{n}</Text>
      <Text style={{ paddingRight: 130, fontFamily: TF.bodyMed, fontSize: 14, lineHeight: 19, color: '#F1D9BC' }}>{t('Yashalgan kunlar. Soat: {h}, kasb: {k}', { h: hoursText(h), k: kinds })}</Text>
    </View>
  );
}
