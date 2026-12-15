import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient as SvgLinear, Polygon, Stop } from 'react-native-svg';
import { Linear, Radial } from './Gradients';
import { C, F } from '@/theme';

/** Red wax seal with initials (Cinzel). */
export function WaxSeal({ size = 64, label = 'BK', style }: { size?: number; label?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{
      width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
      boxShadow: `0 ${size / 14}px ${size / 7}px rgba(0,0,0,.45), inset 0 0 0 ${Math.round(size / 13)}px rgba(0,0,0,.15)`,
    }, style]}>
      <Radial cx={0.35} cy={0.3} rx={0.75} ry={0.75} stops={[[C.wax, 0], [C.waxDark, 0.6], [C.waxDeep, 1]]} />
      {!!label && <Text style={{ fontFamily: F.romanSemi, fontSize: size * 0.28, color: '#f3d6b0' }}>{label}</Text>}
    </View>
  );
}

/** Parchment background (linear 170deg #f3e9d6 → #e3d2b2). */
export function PaperBg({ angle = 170, from = C.paper, to = C.paper2 }: { angle?: number; from?: string; to?: string }) {
  return <Linear angle={angle} stops={[[from, 0], [to, 1]]} />;
}

/** Envelope flap: triangle from the top edges to the centre, gradient filled. */
export function Flap({ width, height, opacity = 1 }: { width: number; height: number; opacity?: number }) {
  return (
    <View style={{ position: 'absolute', left: 0, top: 0, width, height, opacity }} pointerEvents="none">
      <Svg width={width} height={height}>
        <Defs>
          <SvgLinear id="flap" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={C.paperFlap} />
            <Stop offset="1" stopColor={C.paperFlap2} />
          </SvgLinear>
        </Defs>
        <Polygon points={`0,0 ${width},0 ${width / 2},${height}`} fill="url(#flap)" />
      </Svg>
    </View>
  );
}

/**
 * A sealed envelope: parchment, flap, centred wax seal, optional footer line.
 * Used on onboarding (II), registration, sealed-letter and reply screens.
 */
export function Envelope({ width, height, flapH, sealSize = 64, sealTop, sealLabel = 'BK', children, style }: {
  width: number; height: number; flapH: number; sealSize?: number; sealTop?: number; sealLabel?: string;
  children?: ReactNode; style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ width, height, boxShadow: '0 30px 40px -18px rgba(0,0,0,.85)' }, style]}>
      <PaperBg />
      <Flap width={width} height={flapH} />
      <WaxSeal size={sealSize} label={sealLabel} style={{ position: 'absolute', left: width / 2 - sealSize / 2, top: sealTop ?? flapH - sealSize / 2 - 4 }} />
      {children}
    </View>
  );
}

/** Small envelope glyph with a red dot seal (Home row, Mail list). */
export function MiniEnvelope({ width = 44, height = 30, sealed = true }: { width?: number; height?: number; sealed?: boolean }) {
  return (
    <View style={{ width, height, backgroundColor: C.paperFlap, borderWidth: 1, borderColor: '#c9b48f' }}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Polygon points={`0,0 ${width},0 ${width / 2},${height * 0.6}`} fill={C.paperFlap2} />
      </Svg>
      {sealed && (
        <WaxSeal size={16} label="" style={{ position: 'absolute', left: width / 2 - 8, top: height / 3 }} />
      )}
    </View>
  );
}

/** Rubber stamp text (MAXFIY, QABUL, RAD, TOʻLANDI). */
export function Stamp({ text, color, rotate = 6, size = 13, style }: {
  text: string; color: string; rotate?: number; size?: number; style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ paddingVertical: 4, paddingHorizontal: 8, borderWidth: 2, borderColor: color, transform: [{ rotate: `${rotate}deg` }] }, style]}>
      <Text style={{ fontFamily: F.block, fontSize: size, letterSpacing: size * 0.14, color }}>{text}</Text>
    </View>
  );
}
