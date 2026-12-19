/**
 * Small building blocks shared by the Premium journey (door → date → letter → sealed → mail →
 * reply → verdict → pay → ticket). Screen-local, so the shared kit stays untouched.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linear } from '@/components/Gradients';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { ApiError } from '@/lib/api';

export const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
/** Full month names (genitive in ru via dict). */
export const MON = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
/** Short month names. */
export const MON3 = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];

/** "№ 0412" style number from the letter uuid. */
export const letterNo = (id: string) => {
  const n = parseInt(id.replace(/[^0-9a-f]/gi, '').slice(0, 6), 16);
  return String(Number.isNaN(n) ? 0 : n % 10000).padStart(4, '0');
};
/** "12.XI" */
export const dRom = (x: Date) => `${x.getDate()}.${ROM[x.getMonth()]}`;
export const hhmm = (x: Date) => `${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`;

/** "24-dekabr" in the current language. */
export function useDayMonth() {
  const t = useT();
  return (x: Date | string) => {
    const d = typeof x === 'string' ? new Date(x) : x;
    return `${d.getDate()}-${t(MON[d.getMonth()])}`;
  };
}

/** Re-renders every `ms` (countdowns, "delivered" step). */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const h = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(h);
  }, [ms]);
  return now;
}

export const isConflict = (e: unknown) => e instanceof ApiError && e.status === 409;

const rgba0 = (hex: string) => {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},0)`;
};

/**
 * Pinned bottom action area: a soft fade into a solid panel so scrolled content never shows
 * through the buttons. Reports its height so the scroll view can pad for it.
 */
export function BottomBar({ children, bg = C.bg, onHeight, style }: {
  children: ReactNode; bg?: string; onHeight?: (h: number) => void; style?: StyleProp<ViewStyle>;
}) {
  const ins = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}
      onLayout={(e) => onHeight?.(Math.ceil(e.nativeEvent.layout.height))}>
      <View pointerEvents="none" style={{ height: 34 }}>
        <Linear stops={[[rgba0(bg), 0], [bg, 1]]} />
      </View>
      <View style={[{ backgroundColor: bg, paddingHorizontal: 22, paddingTop: 2, paddingBottom: Math.max(ins.bottom, 14) + 12 }, style]}>
        {children}
      </View>
    </View>
  );
}

/** The master's question, framed in amber hairline (door detail + letter). */
export function MasterQuote({ quote, sign, label, style }: { quote: string; sign?: string; label: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ paddingVertical: 16, paddingHorizontal: 18, gap: 8, borderWidth: 1, borderColor: 'rgba(228,182,115,.4)', borderRadius: 2 }, style]}>
      <Text style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.8, color: C.amber }}>{label}</Text>
      <Text style={{ fontFamily: F.fellItalic, fontSize: 19, lineHeight: 26, color: C.ink }}>{quote}</Text>
      {!!sign && <Text style={{ fontFamily: F.mono, fontSize: 11, color: '#9c8572' }}>— {sign}</Text>}
      <Text style={{ position: 'absolute', right: 12, top: -6, fontFamily: F.serif, fontSize: 54, lineHeight: 54, color: 'rgba(228,182,115,.18)' }}>”</Text>
    </View>
  );
}

/** Small caps kicker with hairline, padded for screens that don't use Section. */
export function Kick({ children, color = C.dim, style }: { children: string; color?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 12 }, style]}>
      <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color }}>{children}</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
    </View>
  );
}
