import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { C } from '@/theme';

/**
 * Ticket stock: off-white card with punched half-circle notches cut by the
 * page background colour. `notchX` positions notches on top/bottom edges
 * (stub divider); `notchY` positions them on left/right edges (tear line).
 */
export function TicketStock({ children, bg = C.ticket, pageBg = C.bg, notchX, notchY, notch = 18, radius = 6, style }: {
  children: ReactNode; bg?: string; pageBg?: string; notchX?: number; notchY?: number; notch?: number; radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const n = notch / 2;
  const dot = { position: 'absolute' as const, width: notch, height: notch, borderRadius: n, backgroundColor: pageBg };
  return (
    <View style={[{ backgroundColor: bg, borderRadius: radius }, style]}>
      {children}
      {notchX !== undefined && (<>
        <View style={[dot, { right: notchX, top: -n }]} />
        <View style={[dot, { right: notchX, bottom: -n }]} />
      </>)}
      {notchY !== undefined && (<>
        <View style={[dot, { left: -n, top: notchY }]} />
        <View style={[dot, { right: -n, top: notchY }]} />
      </>)}
    </View>
  );
}

/** Horizontal dashed line (ticket tear / separator). */
export function Dashed({ color = C.paperDash, vertical = false, thickness = 2, style }: {
  color?: string; vertical?: boolean; thickness?: number; style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        vertical
          ? { width: 0, alignSelf: 'stretch', borderLeftWidth: thickness, borderStyle: 'dashed', borderColor: color }
          : { height: 0, alignSelf: 'stretch', borderTopWidth: thickness, borderStyle: 'dashed', borderColor: color },
        style,
      ]}
    />
  );
}

/** Decorative pseudo-QR (11×11) from the design. Deterministic per `seed`. */
export function PseudoQR({ size = 88, seed = 0, color = C.ticketInk }: { size?: number; seed?: number; color?: string }) {
  const N = 11, cell = size / N;
  const fin = (r: number, c: number) => {
    const f = (r0: number, c0: number) => r >= r0 && r < r0 + 3 && c >= c0 && c < c0 + 3;
    return f(0, 0) || f(0, 8) || f(8, 0);
  };
  const cells = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (fin(r, c) || (r * 7 + c * 13 + r * c + seed) % 5 < 2) {
      cells.push(<View key={`${r}-${c}`} style={{ position: 'absolute', left: c * cell, top: r * cell, width: cell, height: cell, backgroundColor: color }} />);
    }
  }
  return <View style={{ width: size, height: size }}>{cells}</View>;
}
