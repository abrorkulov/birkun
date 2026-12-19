import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { Bookmark } from 'lucide-react-native';
import { Press, Skeleton } from '@/components/kit';
import { PhotoSlot } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { fmt, mln } from '@/lib/format';
import { useSaveToggle } from '@/lib/queries';
import type { Door } from '@/lib/types';

/** Premium (amber arch) vs job (green square) card look. */
export const LOOK = {
  premium: { pc: C.amber, frame: 'rgba(228,182,115,.45)', bbg: 'rgba(12,10,9,.78)', bc: C.amber, badge: 'PREMIUM', r1: 64, r2: 59 },
  job: { pc: C.greenSoft, frame: 'rgba(108,192,147,.5)', bbg: C.green, bc: C.onGreen, badge: 'ISH KUNI', r1: 4, r2: 2 },
} as const;

export const openDoor = (d: Pick<Door, 'id' | 'type'>) => router.push(d.type === 'premium' ? `/exp/${d.id}` : `/job/${d.id}`);

/** Round bookmark toggle; filled amber when the door is saved. */
export function SaveBtn({ doorId, size = 32, style }: { doorId: string; size?: number; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  const [saved, toggle] = useSaveToggle(doorId);
  return (
    <Press onPress={toggle} hitSlop={8} scale={0.86} accessibilityLabel={t(saved ? 'Saqlanganlardan olib tashlash' : 'Saqlash')}
      style={[{
        width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
        backgroundColor: saved ? C.amber : 'rgba(12,10,9,.72)', borderWidth: 1, borderColor: saved ? C.amberSoft : 'rgba(241,231,216,.18)',
      }, style]}>
      <Bookmark size={Math.round(size * 0.46)} color={saved ? C.onAmber : C.ink} fill={saved ? C.onAmber : 'transparent'} strokeWidth={1.9} />
    </Press>
  );
}

/** Price line: premium = what you pay, job = what you earn. */
export function priceOf(d: Door) {
  return d.type === 'premium' ? mln(d.amount) : '+' + fmt(d.amount) + ' soʻm';
}

/** Two-column catalog card: illustrated door poster, type badge, bookmark, title, price, meta. */
export function DoorCard({ d, width, height = 150 }: { d: Door; width: number; height?: number }) {
  const t = useT();
  const prem = d.type === 'premium';
  const e = LOOK[d.type];
  return (
    <View style={{ width }}>
    <Press onPress={() => openDoor(d)} scale={0.97} style={{ width, gap: 7 }} accessibilityLabel={d.title}>
      <View style={{
        height, overflow: 'hidden', backgroundColor: C.wood,
        borderTopLeftRadius: e.r1, borderTopRightRadius: e.r1, borderBottomLeftRadius: prem ? 2 : 4, borderBottomRightRadius: prem ? 2 : 4,
        boxShadow: `inset 0 0 0 1px ${e.frame}`,
      }}>
        <PhotoSlot uri={d.imageUrl} label={d.photoLabel} radius={e.r2} inset={5} door={d} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 10, bottom: 10, paddingVertical: 3, paddingHorizontal: 7, borderRadius: 2, backgroundColor: e.bbg }}>
          <Text numberOfLines={1} style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 0.9, color: e.bc }}>{t(e.badge)}</Text>
        </View>
        {!prem && d.free <= 3 && d.free > 0 && (
          <View pointerEvents="none" style={{ position: 'absolute', left: 10, top: 10, paddingVertical: 3, paddingHorizontal: 6, borderRadius: 2, backgroundColor: 'rgba(12,10,9,.78)' }}>
            <Text style={{ fontFamily: F.monoBold, fontSize: 8.5, letterSpacing: 0.8, color: C.amberSoft }}>{t('{n} OʻRIN QOLDI', { n: d.free })}</Text>
          </View>
        )}
      </View>
      <Text numberOfLines={1} style={{ marginTop: 2, fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.62, color: e.pc }}>{d.prof}</Text>
      <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 18, lineHeight: 20, color: C.ink, minHeight: 40 }}>{d.title}</Text>
      <Text style={{ fontFamily: F.monoBold, fontSize: 13, color: e.pc }}>{priceOf(d)}</Text>
      <Text numberOfLines={1} style={{ fontFamily: F.mono, fontSize: 11, color: C.dim }}>
        {prem ? t('{n} xat · {d}', { n: d.letters, d: d.dateLabel }) : t('{d} · {n} boʻsh', { n: d.free, d: d.dateLabel })}
      </Text>
    </Press>
    <SaveBtn doorId={d.id} style={{ position: 'absolute', top: prem ? 26 : 9, right: prem ? 16 : 9 }} />
    </View>
  );
}

/** Grid placeholder while the catalog loads. */
export function DoorCardSkeleton({ width, height = 150, arch }: { width: number; height?: number; arch?: boolean }) {
  return (
    <View style={{ width, gap: 9 }}>
      <Skeleton w={width} h={height} r={0} style={{ borderTopLeftRadius: arch ? 64 : 4, borderTopRightRadius: arch ? 64 : 4 }} />
      <Skeleton w="45%" h={8} />
      <Skeleton w="90%" h={16} />
      <Skeleton w="50%" h={12} />
    </View>
  );
}
