/** Building blocks of the premium journey in the v3 "Kun almashinuvi" look. */
import { useEffect, useId, type ReactNode } from 'react';
import { Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, G as SvgG, Line, Path, RadialGradient, Rect, Stop, Text as SvgText, TextPath } from 'react-native-svg';
import { router } from 'expo-router';
import { Icon, type IconName } from '@/components/Icon';
import { BottomBar, Btn, IconBtn, Tap, FitText } from '@/components/v3';
import { G, P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import type { Door, Letter } from '@/lib/types';
import { iniOf } from './helpers';

const FILL = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 } as const;

/** Diagonal gradient filling its parent. */
export function Grad({ colors = G.premium, style }: { colors?: readonly [string, string, ...string[]]; style?: StyleProp<ViewStyle> }) {
  return <LinearGradient pointerEvents="none" colors={colors} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[FILL, style]} />;
}

/** Soft radial ball (door hero, master portrait, flip card). */
export function Orb({ size, stops, cx = 0.6, cy = 0.4, r = 0.75, style }: {
  size: number; stops: [string, number][]; cx?: number; cy?: number; r?: number; style?: StyleProp<ViewStyle>;
}) {
  const id = `orb${useId().replace(/[^a-z0-9]/gi, '')}`;
  return (
    <View pointerEvents="none" style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx={cx * size} cy={cy * size} r={r * size} fx={cx * size} fy={cy * size} gradientUnits="userSpaceOnUse">
            {stops.map(([c, o]) => <Stop key={o} offset={o} stopColor={c} />)}
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Large faint ring that gives dark cards their depth. */
export function Halo({ size = 180, w = 28, color = 'rgba(231,203,169,.07)', style }: { size?: number; w?: number; color?: string; style?: StyleProp<ViewStyle> }) {
  return <View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: w, borderColor: color }, style]} />;
}

/** 24-hour ring split into coloured pieces (butt ends, like the design's conic rings). */
export function SegRing({ segs, size, stroke, track, children }: {
  segs: { from: number; to: number; color: string }[]; size: number; stroke: number; track: string; children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const o = size / 2;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={o} cy={o} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        {segs.map((s, i) => (
          <SvgG key={i} transform={`rotate(${(s.from / 24) * 360 - 90} ${o} ${o})`}>
            <Circle cx={o} cy={o} r={r} stroke={s.color} strokeWidth={stroke} fill="none" strokeDasharray={`${(Math.max(0, Math.min(24, s.to - s.from)) / 24) * c} ${c}`} />
          </SvgG>
        ))}
      </Svg>
      {children}
    </View>
  );
}

/** Progress circle 0..1 starting at 12 o'clock. */
export function Meter({ value, size, stroke, color = P.coffee, track = P.line, children }: {
  value: number; size: number; stroke: number; color?: string; track?: string; children?: ReactNode;
}) {
  return <SegRing size={size} stroke={stroke} track={track} segs={[{ from: 0, to: 24 * Math.max(0, Math.min(1, value)), color }]}>{children}</SegRing>;
}

/** Heart, filled when saved. */
export function Heart({ on, size = 20, color = P.ink }: { on: boolean; size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill={on ? P.terra : 'none'} stroke={on ? P.terra : color} strokeWidth={1.8} strokeLinejoin="round" />
    </Svg>
  );
}

/** Caramel coin with the person's initials. */
export function Coin({ name, size = 48 }: { name: string; size?: number }) {
  return (
    <LinearGradient colors={['#E7CBA9', '#B98A62']} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: TF.display, fontSize: size * 0.35, color: P.ink }}>{iniOf(name)}</Text>
    </LinearGradient>
  );
}

/** Number + caption tile; `dark` for the one that matters. */
export function StatTile({ value, label, dark, size = 24 }: { value: string; label: string; dark?: boolean; size?: number }) {
  return (
    <View accessible accessibilityLabel={`${value} ${label}`} style={{ flex: 1, minWidth: 0, borderRadius: 20, paddingVertical: 14, paddingHorizontal: 12, backgroundColor: dark ? P.ink : P.linen, gap: 2 }}>
      <FitText style={{ fontFamily: TF.display, fontSize: size, lineHeight: size * 1.2, letterSpacing: -0.7, color: dark ? P.onDark : P.ink }}>{value}</FitText>
      <Text numberOfLines={2} style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 15, color: dark ? P.onDark2 : P.ink2 }}>{label}</Text>
    </View>
  );
}

/** The master's question as an italic quote on linen. */
export function Quote({ label, quote, style }: { label: string; quote: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ backgroundColor: P.linen, borderRadius: 24, padding: 18, gap: 8 }, style]}>
      <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.ink2 }}>{label}</Text>
      <Text style={{ fontFamily: TF.accent, fontSize: 24, lineHeight: 28, color: P.ink }}>{quote}</Text>
    </View>
  );
}

/** Sticky footer of the journey: a short fact on the left, the next step on the right. */
export function StepBar({ title, sub, label, onPress, disabled, titleSize = 22 }: {
  title: string; sub: string; label: string; onPress: () => void; disabled?: boolean; titleSize?: number;
}) {
  return (
    <BottomBar style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <FitText style={{ fontFamily: TF.display, fontSize: titleSize, letterSpacing: -0.5, color: P.ink }}>{title}</FitText>
        <Text numberOfLines={2} style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 15, color: P.ink2 }}>{sub}</Text>
      </View>
      <Btn label={label} onPress={onPress} disabled={disabled} showArrow={!disabled} />
    </BottomBar>
  );
}

/** Close + mono date row of a reply. */
export function CloseRow({ date }: { date?: string }) {
  const t = useT();
  const ins = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: ins.top + 8, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <IconBtn icon="x" label={t('Yopish')} onPress={() => router.navigate('/mail')} />
      {!!date && <Text style={{ fontFamily: TF.mono, fontSize: 12, color: P.ink2 }}>{date}</Text>}
    </View>
  );
}

/** Expanding ring behind a live dot. */
export function LiveDot({ color = P.latte, size = 8 }: { color?: string; size?: number }) {
  const still = useReducedMotion();
  const v = useSharedValue(0);
  useEffect(() => { if (!still) v.set(withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1)); }, [still, v]);
  const a = useAnimatedStyle(() => ({ opacity: still ? 0 : 0.6 * (1 - v.value), transform: [{ scale: 1 + v.value * 1.8 }] }));
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={[FILL, { borderRadius: size / 2, backgroundColor: color }, a]} />
      <View style={[FILL, { borderRadius: size / 2, backgroundColor: color }]} />
    </View>
  );
}

/** Gentle fade in/out (blinking status dot, text caret). */
export function Blink({ children, ms = 1000, min = 0.25, style }: { children?: ReactNode; ms?: number; min?: number; style?: StyleProp<ViewStyle> }) {
  const still = useReducedMotion();
  const v = useSharedValue(1);
  useEffect(() => { if (!still) v.set(withRepeat(withTiming(min, { duration: ms }), -1, true)); }, [min, ms, still, v]);
  const a = useAnimatedStyle(() => ({ opacity: v.value }));
  return <Animated.View style={[style, a]}>{children}</Animated.View>;
}

/** Dashed hairline (perforations, dividers) — SVG, because one-sided dashed borders fail on Android. */
export function Dashes({ color = P.line, w = 1, dash = '4 4', style }: { color?: string; w?: number; dash?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View pointerEvents="none" style={[{ height: w }, style]}>
      <Svg width="100%" height={w}><Line x1="0" y1={w / 2} x2="100%" y2={w / 2} stroke={color} strokeWidth={w} strokeDasharray={dash} /></Svg>
    </View>
  );
}

/** Round postmark: text on a circle, month and year in the middle. */
export function Stamp({ ring, mid, sub, size = 84, style }: { ring: string; mid: string; sub: string; size?: number; style?: StyleProp<ViewStyle> }) {
  const id = `st${useId().replace(/[^a-z0-9]/gi, '')}`;
  const c = size / 2;
  const r = c - 11;
  return (
    <View pointerEvents="none" style={[{ width: size, height: size, transform: [{ rotate: '-12deg' }], alignItems: 'center', justifyContent: 'center' }, style]}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Defs><Path id={id} d={`M ${c} ${c + r} A ${r} ${r} 0 1 1 ${c + 0.1} ${c + r}`} /></Defs>
        <Circle cx={c} cy={c} r={c - 1.5} stroke={P.coffee} strokeWidth={1.5} fill="none" />
        <Circle cx={c} cy={c} r={c - 18} stroke={P.coffee} strokeWidth={1} fill="none" />
        <SvgText fill={P.coffee} fontSize={7.6} fontFamily={TF.mono} letterSpacing={1.1}><TextPath href={`#${id}`}>{ring}</TextPath></SvgText>
      </Svg>
      <Text numberOfLines={1} style={{ fontFamily: TF.accent, fontSize: 16, lineHeight: 17, color: P.coffee }}>{mid}</Text>
      <Text style={{ fontFamily: TF.mono, fontSize: 8, color: P.coffee }}>{sub}</Text>
    </View>
  );
}

/** Decorative pass code drawn from the ticket serial (staff check the serial itself). */
export function PassCode({ serial, size = 92 }: { serial: string; size?: number }) {
  const n = 9;
  const pad = 7;
  const step = (size - pad * 2) / n;
  let seed = [...serial].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const cells: boolean[] = [];
  for (let i = 0; i < n * n; i++) { seed = (seed * 1103515245 + 12345) >>> 0; cells.push(((seed >>> 16) & 7) < 4); }
  const finder = (x: number, y: number) => {
    for (const [fx, fy] of [[0, 0], [6, 0], [0, 6]]) {
      const dx = x - fx; const dy = y - fy;
      if (dx >= -1 && dx <= 3 && dy >= -1 && dy <= 3) return dx >= 0 && dx < 3 && dy >= 0 && dy < 3 && !(dx === 1 && dy === 1) ? 1 : 0;
    }
    return -1;
  };
  return (
    <View style={{ width: size, height: size, borderRadius: 14, backgroundColor: P.bone }}>
      <Svg width={size} height={size}>
        {cells.map((on, i) => {
          const x = i % n; const y = Math.floor(i / n); const f = finder(x, y);
          return (f === -1 ? on : f === 1) ? <Rect key={i} x={pad + x * step + 0.5} y={pad + y * step + 0.5} width={step - 1} height={step - 1} rx={1.5} fill={P.ink} /> : null;
        })}
      </Svg>
    </View>
  );
}

/** Icon-over-label tile for ticket actions. */
export function ActionTile({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} label={label} style={{ flex: 1, minWidth: 0, minHeight: 58, borderRadius: 20, paddingVertical: 11, paddingHorizontal: 4, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}`, alignItems: 'center', justifyContent: 'center', gap: 5 }}>
      <Icon name={icon} size={18} color={P.coffee} />
      <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.ink }}>{label}</Text>
    </Tap>
  );
}

/** White side of the reply card when the master said yes. */
export function YesFace({ l, name, style }: { l: Letter; name: string; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  return (
    <View style={[{ backgroundColor: P.white, borderRadius: 34, padding: 24, boxShadow: '0 30px 50px -30px rgba(46,33,26,.45)' }, style]}>
      <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, height: 32, paddingHorizontal: 13, borderRadius: 16, backgroundColor: P.ink }}>
        <Icon name="check" size={14} color={P.latte} />
        <Text style={{ fontFamily: TF.bodyBold, fontSize: 11, letterSpacing: 0.8, color: P.onDark }}>{t('QABUL QILINDI')}</Text>
      </View>
      <Hand size={26} style={{ marginTop: 18 }}>{t('Hurmatli {n},', { n: name })}</Hand>
      <Text style={{ marginTop: 10, fontFamily: TF.body, fontSize: 16, lineHeight: 25, color: '#4E3D31' }}>{l.verdictBody || t('Xatingiz menga yoqdi. Sizni shu kuni kutaman.')}</Text>
      <View style={{ flex: 1, minHeight: 18 }} />
      <Sign d={l.door} />
    </View>
  );
}

/** Handwritten line in the accent italic. */
export function Hand({ children, size = 26, style }: { children: string; size?: number; style?: StyleProp<TextStyle> }) {
  return <Text style={[{ fontFamily: TF.accent, fontSize: size, lineHeight: size * 1.2, color: P.ink }, style]}>{children}</Text>;
}

/** Signature with the master's role in mono. */
export function Sign({ d, short }: { d: Door; short?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
      <Hand size={30} style={{ flexShrink: 0 }}>{d.sign}</Hand>
      <Text numberOfLines={2} style={{ flex: 1, minWidth: 0, textAlign: 'right', fontFamily: TF.mono, fontSize: 10, lineHeight: 14, letterSpacing: 0.4, color: P.meta, marginBottom: 5 }}>
        {short ? d.signSub.split('·')[0].trim() : d.signSub}
      </Text>
    </View>
  );
}

/** Two-line linen info tile. */
export function InfoTile({ top, bottom }: { top: string; bottom: string }) {
  return (
    <View style={{ flex: 1, minWidth: 0, borderRadius: 20, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: P.linen, gap: 2 }}>
      <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: TF.displaySemi, fontSize: 16, color: P.ink }}>{top}</Text>
      <Text numberOfLines={2} style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 16, color: P.ink2 }}>{bottom}</Text>
    </View>
  );
}

/** White side of the reply card when the master said "not this time". */
export function NoFace({ l, name, style, lines }: { l: Letter; name: string; style?: StyleProp<ViewStyle>; lines?: number }) {
  const t = useT();
  return (
    <View style={[{ backgroundColor: P.white, borderRadius: 30, paddingTop: 20, paddingHorizontal: 22, paddingBottom: 16, boxShadow: '0 30px 50px -30px rgba(46,33,26,.45)' }, style]}>
      <View style={{ alignSelf: 'flex-start', height: 32, paddingHorizontal: 13, borderRadius: 16, justifyContent: 'center', backgroundColor: P.linen }}>
        <Text style={{ fontFamily: TF.bodyBold, fontSize: 12, letterSpacing: 1, color: '#4E3D31' }}>{t('BU SAFAR EMAS')}</Text>
      </View>
      <Hand size={25} style={{ marginTop: 16 }}>{t('Aziz {n},', { n: name })}</Hand>
      <Text numberOfLines={lines} style={{ marginTop: 8, fontFamily: TF.body, fontSize: 15, lineHeight: 24, color: '#4E3D31' }}>
        {l.verdictBody || t('Xatingiz uchun rahmat. Bu safar boshqa nomzodni tanladim, lekin yozganingizni oʻqib quvondim.')}
      </Text>
      <View style={{ flex: 1, minHeight: 14 }} />
      <Sign d={l.door} short />
    </View>
  );
}
