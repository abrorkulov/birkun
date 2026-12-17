import { useId, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Pattern, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Icon, type IconName } from './Icon';
import { F } from '@/theme';

/**
 * Illustrated "poster" shown where a door has no photo yet: a lit room behind the door —
 * warm amber for Premium, green for Job days — light rays, a halo, the profession's icon drawn large,
 * and fine grain. Every door gets its own composition (seeded by its id), so the catalogue
 * looks curated instead of a grid of grey placeholders.
 */
const PAL = {
  premium: { top: '#3b2615', mid: '#24170e', bot: '#120c08', glow: '#f2b766', ray: '#ffd89a', line: '#f6d9a8', ring: 'rgba(246,217,168,.24)' },
  job: { top: '#163323', mid: '#10231a', bot: '#09130e', glow: '#6cc093', ray: '#bff0d2', line: '#cfeedd', ring: 'rgba(207,238,221,.22)' },
} as const;

/** tiny deterministic PRNG so the same door always gets the same art */
function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
    return ((h >>> 0) % 10000) / 10000;
  };
}

export function DoorArt({ icon, type, seed, label, showLabel = false, iconScale = 0.34, style }: {
  icon: IconName; type: 'premium' | 'job'; seed: string; label?: string; showLabel?: boolean;
  /** icon size relative to the smaller side of the box */
  iconScale?: number; style?: StyleProp<ViewStyle>;
}) {
  const p = PAL[type];
  const id = 'a' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const [box, setBox] = useState({ w: 0, h: 0 });
  const r = rng(seed + type);
  const rays = Array.from({ length: 4 }, (_, i) => {
    const x = 18 + r() * 64;
    const w = 4 + r() * 9;
    const spread = 14 + r() * 26;
    return { pts: `${x - w / 2},0 ${x + w / 2},0 ${x + spread},100 ${x - spread},100`, o: 0.05 + r() * 0.08 + (i === 0 ? 0.04 : 0) };
  });
  const gx = 40 + r() * 20;
  const gy = 42 + r() * 12;
  const side = Math.min(box.w, box.h);
  const iconSize = Math.max(14, Math.round(side * iconScale));
  const halo = Math.round(iconSize * 2.1);

  return (
    <View
      style={[StyleSheet.absoluteFill, { overflow: 'hidden' }, style]}
      pointerEvents="none"
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={`${id}bg`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={p.top} />
            <Stop offset="0.6" stopColor={p.mid} />
            <Stop offset="1" stopColor={p.bot} />
          </LinearGradient>
          <RadialGradient id={`${id}gl`} cx={gx} cy={gy} rx="58" ry="46" fx={gx} fy={gy} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={p.glow} stopOpacity="0.5" />
            <Stop offset="0.45" stopColor={p.glow} stopOpacity="0.14" />
            <Stop offset="1" stopColor={p.glow} stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id={`${id}ray`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={p.ray} stopOpacity="1" />
            <Stop offset="1" stopColor={p.ray} stopOpacity="0" />
          </LinearGradient>
          <Pattern id={`${id}gr`} x="0" y="0" width="2.4" height="2.4" patternUnits="userSpaceOnUse">
            <Circle cx="0.5" cy="0.5" r="0.2" fill="#fff" fillOpacity="0.06" />
            <Circle cx="1.7" cy="1.6" r="0.18" fill="#000" fillOpacity="0.2" />
          </Pattern>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={`url(#${id}bg)`} />
        <Rect x="0" y="0" width="100" height="100" fill={`url(#${id}gl)`} />
        {rays.map((ry, i) => <Polygon key={i} points={ry.pts} fill={`url(#${id}ray)`} opacity={ry.o} />)}
        <Ellipse cx={gx} cy="96" rx="48" ry="8" fill="#000" fillOpacity="0.35" />
        <Rect x="0" y="0" width="100" height="100" fill={`url(#${id}gr)`} />
      </Svg>

      {side > 0 && (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', paddingBottom: showLabel ? 14 : 0 }]}>
          <View style={{ width: halo, height: halo, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={halo} height={halo} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
              <Circle cx="50" cy="50" r="48.5" stroke={p.ring} strokeWidth="0.8" fill="none" />
              <Circle cx="50" cy="50" r="39" stroke={p.ring} strokeWidth="0.6" strokeDasharray="1.2 2.6" fill="none" />
            </Svg>
            <Icon name={icon} size={iconSize} color={p.line} strokeWidth={iconSize > 40 ? 1 : 1.3} />
          </View>
        </View>
      )}

      {showLabel && !!label && (
        <Text numberOfLines={1} style={{
          position: 'absolute', left: 12, right: 12, bottom: 10, textAlign: 'center',
          fontFamily: F.fellItalic, fontSize: 12, color: 'rgba(241,231,216,.55)',
        }}>{label}</Text>
      )}
    </View>
  );
}
