import { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, Polygon, RadialGradient, Rect, Stop, LinearGradient as SvgLinear } from 'react-native-svg';

/**
 * Vertical / angled linear gradient filling its parent (absolute).
 * `stops` mirrors CSS: [[color, 0..1], ...]. Hard stops (e.g. 62% / 62.2%) give the
 * "floor line" look used on Splash, Lang, Home.
 */
export function Linear({ stops, angle = 180, style }: {
  stops: [string, number][]; angle?: number; style?: StyleProp<ViewStyle>;
}) {
  // CSS angle → start/end points (180deg = top→bottom, 90deg = left→right)
  const a = ((angle - 90) * Math.PI) / 180;
  const dx = Math.cos(a) / 2, dy = Math.sin(a) / 2;
  return (
    <LinearGradient
      colors={stops.map((s) => s[0]) as [string, string, ...string[]]}
      locations={stops.map((s) => s[1]) as [number, number, ...number[]]}
      start={{ x: 0.5 - dx, y: 0.5 - dy }}
      end={{ x: 0.5 + dx, y: 0.5 + dy }}
      style={[StyleSheet.absoluteFill, style]}
      pointerEvents="none"
    />
  );
}

/**
 * CSS `radial-gradient(RX% RY% at CX% CY%, c1, c2 p2, c3)` as an absolute SVG layer.
 * cx, cy, rx, ry in 0..1 of the box.
 */
export function Radial({ cx = 0.5, cy = 0.5, rx = 0.7, ry = 0.6, stops, style }: {
  cx?: number; cy?: number; rx?: number; ry?: number; stops: [string, number][]; style?: StyleProp<ViewStyle>;
}) {
  const id = 'r' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={id} cx={cx * 100} cy={cy * 100} rx={rx * 100} ry={ry * 100} fx={cx * 100} fy={cy * 100} gradientUnits="userSpaceOnUse">
            {stops.map(([c, o], i) => <Stop key={i} offset={o} stopColor={c} />)}
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/**
 * Light cone falling from an open door (CSS clip-path polygon + fading gradient).
 * `top`/`bottom` are the x-ranges of the polygon in px, inside a box of width×height.
 */
export function LightCone({ width, height, topL, topR, color, style }: {
  width: number; height: number; topL: number; topR: number; color: string; style?: StyleProp<ViewStyle>;
}) {
  const id = 'c' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View style={[{ position: 'absolute', width, height }, style]} pointerEvents="none">
      <Svg width={width} height={height}>
        <Defs>
          <SvgLinear id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </SvgLinear>
        </Defs>
        <Polygon points={`${topL},0 ${topR},0 ${width},${height} 0,${height}`} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
