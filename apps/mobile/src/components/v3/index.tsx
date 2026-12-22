/**
 * BirKun UI kit v3 — the "Kun almashinuvi" design (see the design canvas and src/theme/v3.ts).
 * Every migrated screen builds from these pieces so spacing, radii and type stay identical everywhere.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useStill } from '@/lib/motion';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, G as SvgG } from 'react-native-svg';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { tap } from '@/lib/haptics';
import { P, RR, TF } from '@/theme/v3';
import { fitSize } from './auth/words';
import { SunScene } from './disc/Drawing';
import { Vignette, type Scene } from '@/components/v3/disc/Vignette';
import { useT } from '@/i18n';

const APress = Animated.createAnimatedComponent(Pressable);

/** Pressable with a soft scale + haptic tick. */
export function Tap({ onPress, onLongPress, disabled, children, style, scale = 0.97, label, role = 'button', selected }: {
  onPress?: () => void; onLongPress?: () => void; disabled?: boolean; children: ReactNode; style?: StyleProp<ViewStyle>;
  scale?: number; label?: string; role?: 'button' | 'link' | 'tab' | 'radio' | 'checkbox' | 'switch'; selected?: boolean;
}) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <APress
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, selected }}
      disabled={disabled}
      hitSlop={4}
      onPressIn={() => { s.set(withTiming(scale, { duration: 90 })); }}
      onPressOut={() => { s.set(withTiming(1, { duration: 160 })); }}
      onPress={onPress && (() => { tap(); onPress(); })}
      onLongPress={onLongPress}
      style={[a, style]}
    >
      {children}
    </APress>
  );
}

/** Screen heading. `i` is the emphasised word of the copy; it only sets word order now. */
export function Title({ a, i, b, size = 36, style, color = P.ink, iFirst }: {
  a?: string; i?: string; b?: string; size?: number; style?: StyleProp<TextStyle>; color?: string; iFirst?: boolean;
}) {
  return (
    <Text accessibilityRole="header" style={[{ fontFamily: TF.display, fontSize: size, lineHeight: size * 1.08, letterSpacing: -size * 0.035, color }, style]}>
      {(iFirst ? [i, a, b] : [a, i, b]).filter(Boolean).join(' ')}
    </Text>
  );
}

/** Round icon button (44): white with hairline, or dark/glass on dark heroes. */
export function IconBtn({ icon, onPress, label, tone = 'light', badge, size = 44, color, filled }: {
  filled?: boolean; icon: IconName; onPress: () => void; label: string; tone?: 'light' | 'dark' | 'glass' | 'cream'; badge?: number | boolean; size?: number; color?: string;
}) {
  const bg = tone === 'dark' ? P.ink : tone === 'glass' ? 'rgba(247,242,234,.12)' : tone === 'cream' ? P.onDark : P.white;
  const fg = color ?? (tone === 'dark' || tone === 'glass' ? P.onDark : P.ink);
  // the icon jumps when it becomes filled (saved), not when the screen opens
  const hop = useSharedValue(1);
  const was = useRef(filled);
  useEffect(() => {
    if (filled && was.current === false) hop.set(withSequence(withTiming(0.6, { duration: 90 }), withSpring(1, { damping: 7, stiffness: 260 })));
    was.current = filled;
  }, [filled, hop]);
  const hopSt = useAnimatedStyle(() => ({ transform: [{ scale: hop.get() }] }));
  return (
    <Tap onPress={onPress} label={label} scale={0.9} style={{
      width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center',
      boxShadow: tone === 'light' ? `0 1px 0 ${P.hairline}` : undefined,
    }}>
      <Animated.View style={hopSt}><Icon name={icon} size={Math.round(size * 0.43)} color={fg} fill={filled ? fg : undefined} /></Animated.View>
      {!!badge && (
        <View style={{ position: 'absolute', top: 7, right: 7, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 4, backgroundColor: P.terra, alignItems: 'center', justifyContent: 'center' }}>
          {typeof badge === 'number' && <Text style={{ fontFamily: TF.bodyBold, fontSize: 10, color: '#fff' }}>{badge > 9 ? '9+' : badge}</Text>}
        </View>
      )}
    </Tap>
  );
}

/** Screen header: back + right actions, optional title block. Pads for the status bar. */
export function Header({ back = true, onBack, right, children, style, tone = 'light' }: {
  back?: boolean; onBack?: () => void; right?: ReactNode; children?: ReactNode; style?: StyleProp<ViewStyle>; tone?: 'light' | 'glass';
}) {
  const ins = useSafeAreaInsets();
  const goBack = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/home')));
  return (
    <View style={[{ paddingTop: ins.top + 8, paddingHorizontal: 22 }, style]}>
      <View style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {back && <IconBtn icon="arrow-left" label="Orqaga" onPress={goBack} tone={tone === 'glass' ? 'glass' : 'light'} />}
        <View style={{ flex: 1 }}>{children}</View>
        {right}
      </View>
    </View>
  );
}

/** Primary pill button (58). kinds: ink (mocha), latte, outline, ghost. */
export function Btn({ label, onPress, kind = 'ink', icon, iconRight = 'arrow-right', loading, disabled, height = 58, style, showArrow }: {
  label: string; onPress?: () => void; kind?: 'ink' | 'latte' | 'outline' | 'ghost' | 'danger'; icon?: IconName; iconRight?: IconName;
  loading?: boolean; disabled?: boolean; height?: number; style?: StyleProp<ViewStyle>; showArrow?: boolean;
}) {
  const off = disabled || loading;
  const bg = off && (kind === 'ink' || kind === 'latte' || kind === 'danger') ? P.faint
    : kind === 'ink' ? P.ink : kind === 'latte' ? P.latte : kind === 'danger' ? P.danger : kind === 'outline' ? P.bone : 'transparent';
  const fg = kind === 'latte' ? P.ink : kind === 'outline' || kind === 'ghost' ? (off ? P.faint : P.ink) : P.onDark;
  return (
    <Tap onPress={off ? undefined : onPress} disabled={off} label={label} style={[{
      height, borderRadius: RR.btn, backgroundColor: bg, borderWidth: kind === 'outline' ? 1 : 0, borderColor: P.line,
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 22,
    }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : (<>
        {icon && <Icon name={icon} size={18} color={fg} />}
        <Text style={{ fontFamily: TF.bodySemi, fontSize: 16, color: fg }}>{label}</Text>
        {showArrow && <Icon name={iconRight} size={18} color={fg} />}
      </>)}
    </Tap>
  );
}

/** Bottom action area: padded, sits on a bone fade so content never shows through. */
export function BottomBar({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const ins = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 22, paddingTop: 30, paddingBottom: Math.max(ins.bottom, 12) + 22 }, style]}>
      <LinearGradient pointerEvents="none" colors={['rgba(247,242,234,0)', P.bone, P.bone]} locations={[0, 0.35, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      {children}
    </View>
  );
}

/** White card with hairline edge. */
export function Card({ children, style, onPress, pad = 16, radius = RR.card, label }: {
  children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; pad?: number; radius?: number; label?: string;
}) {
  const st: StyleProp<ViewStyle> = [{ backgroundColor: P.white, borderRadius: radius, padding: pad, boxShadow: `0 1px 0 ${P.hairline}` }, style];
  return onPress ? <Tap onPress={onPress} label={label} style={st}>{children}</Tap> : <View style={st}>{children}</View>;
}

/** Chip / filter pill. */
export function Chip({ label, on, onPress, dot, style }: { label: string; on?: boolean; onPress?: () => void; dot?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Tap onPress={onPress} label={label} role="button" selected={on} style={[{
      height: 40, paddingHorizontal: 16, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 8,
      backgroundColor: on ? P.ink : P.white, borderWidth: 1, borderColor: on ? P.ink : P.line,
    }, style]}>
      {dot && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: on ? P.latte : P.line }} />}
      <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: on ? P.onDark : P.ink }}>{label}</Text>
    </Tap>
  );
}

/** Pill segmented control on a linen track; the dark pill slides to the chosen item. */
export function Segmented({ items, value, onChange, style, compact }: {
  items: string[]; value: number; onChange: (i: number) => void; style?: StyleProp<ViewStyle>; compact?: boolean;
}) {
  const still = useStill();
  const [spots, setSpots] = useState<Record<number, { x: number; w: number }>>({});
  const spot = spots[value];
  const x = useSharedValue(0);
  const w = useSharedValue(0);
  const placed = useRef(false);
  useEffect(() => {
    if (!spot) return;
    const slide = placed.current && !still;
    placed.current = true;
    x.set(slide ? withTiming(spot.x, { duration: 220 }) : spot.x);
    w.set(slide ? withTiming(spot.w, { duration: 220 }) : spot.w);
  }, [spot, still, x, w]);
  const pill = useAnimatedStyle(() => ({ width: w.get(), transform: [{ translateX: x.get() }] }));
  return (
    <View accessibilityRole="tablist" style={[{ flexDirection: 'row', padding: 4, gap: 4, borderRadius: 999, backgroundColor: P.linen }, style]}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 4, height: 38, borderRadius: 999, backgroundColor: P.ink }, pill]} />
      {items.map((it, i) => (
        <Pressable key={i} accessibilityRole="tab" accessibilityState={{ selected: i === value }} onPress={() => { if (i !== value) { tap(); onChange(i); } }}
          onLayout={({ nativeEvent: { layout: l } }) => setSpots((s) => (s[i]?.x === l.x && s[i]?.w === l.width ? s : { ...s, [i]: { x: l.x, w: l.width } }))}
          style={{ ...(compact ? null : { flexGrow: 1, flexShrink: 1, flexBasis: items.length > 2 ? 'auto' : 0 }), height: 38, paddingHorizontal: items.length > 2 ? 12 : 16, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: i === value && !spot ? P.ink : 'transparent' }}>
          <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 13, color: i === value ? P.onDark : P.ink }}>{it}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** iOS-like switch in the palette. */
export function Toggle({ on, onPress, label }: { on: boolean; onPress: () => void; label?: string }) {
  const x = useSharedValue(on ? 20 : 0);
  useEffect(() => { x.set(withTiming(on ? 20 : 0, { duration: 180 })); }, [on, x]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={label} hitSlop={8}
      onPress={() => { tap(); onPress(); }}
      style={{ width: 50, height: 30, borderRadius: 15, backgroundColor: on ? P.ink : P.line, justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', left: 3, width: 24, height: 24, borderRadius: 12, backgroundColor: on ? P.latte : P.white }, st]} />
    </Pressable>
  );
}

/** Small pill label. */
export function Pill({ label, tone = 'linen', style }: { label: string; tone?: 'linen' | 'ink' | 'terra' | 'latte' | 'glass'; style?: StyleProp<ViewStyle> }) {
  const bg = { linen: P.linen, ink: P.ink, terra: P.terra, latte: P.latte, glass: 'rgba(247,242,234,.12)' }[tone];
  const fg = tone === 'ink' || tone === 'terra' || tone === 'glass' ? P.onDark : P.ink;
  return (
    <View style={[{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: bg }, style]}>
      <Text style={{ fontFamily: TF.bodyBold, fontSize: 11, letterSpacing: 0.2, color: fg }}>{label}</Text>
    </View>
  );
}

/**
 * The signature 24-hour day ring: an arc from `from` to `to` (hours, decimals ok) on a faint track,
 * with optional centre content.
 */
export function DayRing({ from, to, size = 92, stroke = 7, color = P.latte, track = 'rgba(247,242,234,.14)', children }: {
  from: number; to: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const len = Math.max(0, Math.min(24, to - from)) / 24 * c;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <SvgG transform={`rotate(${(from / 24) * 360 - 90} ${size / 2} ${size / 2})`}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeDasharray={`${len} ${c}`} strokeLinecap="round" />
        </SvgG>
      </Svg>
      {children}
    </View>
  );
}

/** "06:30" → 6.5 */
export const hours = (t: string) => { const m = /(\d{1,2}):(\d{2})/.exec(t || ''); return m ? Number(m[1]) + Number(m[2]) / 60 : 0; };

/**
 * One line that shrinks to its box. adjustsFontSizeToFit does nothing on web, so the size comes from the measured width
 *.
 */
export function FitText({ children, style, ...rest }: Omit<TextProps, 'children' | 'style'> & { children: string; style: TextStyle & { fontSize: number } }) {
  const [w, setW] = useState(0);
  const size = w ? fitSize(children, w, style.fontSize, style.letterSpacing) : style.fontSize;
  return (
    <Text {...rest} numberOfLines={1} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={[style, { fontSize: size }]}>{children}</Text>
  );
}

/** Section label row: "Sizning yoʻlingiz" + optional action. */
export function Section({ title, action, onAction, style }: { title: string; action?: string; onAction?: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22 }, style]}>
      <Text style={{ fontFamily: TF.displaySemi, fontSize: 20, letterSpacing: -0.4, color: P.ink }}>{title}</Text>
      {!!action && <Tap onPress={onAction} label={action}><Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.coffee }}>{action}</Text></Tap>}
    </View>
  );
}

/** List row inside a white card group. */
export function Row({ title, value, onPress, icon, first, danger }: { title: string; value?: string; onPress?: () => void; icon?: IconName; first?: boolean; danger?: boolean }) {
  return (
    <Tap onPress={onPress} label={title} style={{ minHeight: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: first ? 0 : 1, borderTopColor: P.lineSoft }}>
      {icon && <Icon name={icon} size={19} color={danger ? P.danger : P.coffee} />}
      <Text style={{ flex: 1, fontFamily: TF.bodyMed, fontSize: 15, color: danger ? P.danger : P.ink }}>{title}</Text>
      {!!value && <Text numberOfLines={1} style={{ maxWidth: 150, fontFamily: TF.body, fontSize: 13, color: P.meta }}>{value}</Text>}
      {onPress && !danger && <Icon name="chevron-right" size={16} color={P.faint} />}
    </Tap>
  );
}

/** Thin progress bar of n segments with `done` filled. */
export function Steps({ n, done, style, dark }: { n: number; done: number; style?: StyleProp<ViewStyle>; dark?: boolean }) {
  return (
    <View style={[{ flexDirection: 'row', gap: 6 }, style]}>
      {Array.from({ length: n }, (_, i) => (
        <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < done ? (dark ? P.latte : P.ink) : (dark ? 'rgba(247,242,234,.25)' : P.line) }} />
      ))}
    </View>
  );
}

/** Pulsing placeholder block (loading). */
export function Skeleton({ w = '100%', h = 16, r = 10, style }: { w?: number | `${number}%`; h?: number; r?: number; style?: StyleProp<ViewStyle> }) {
  const o = useSharedValue(0.5);
  useEffect(() => {
    o.value = withRepeat(withSequence(withTiming(1, { duration: 700 }), withTiming(0.5, { duration: 700 })), -1);
  }, [o]);
  const a = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ width: w, height: h, borderRadius: r, backgroundColor: P.linen }, a, style]} />;
}

/** Empty state: the sun comes up over the horizon, then heading, hint, optional action. `low` = something went wrong, it stays down. */
export function Empty({ low, scene, title, text, action, onAction, style }: {
  low?: boolean; /** picture of this very emptiness; without one, a rising sun */ scene?: Scene; title: string; text?: string; action?: string; onAction?: () => void; style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ alignItems: 'center', paddingHorizontal: 32, paddingVertical: 36, gap: 12 }, style]}>
      <View style={{ marginBottom: 10 }}>{scene ? <Vignette scene={scene} /> : <SunScene low={low} />}</View>
      <Text style={{ fontFamily: TF.display, fontSize: 22, letterSpacing: -0.6, color: P.ink, textAlign: 'center' }}>{title}</Text>
      {!!text && <Text style={{ fontFamily: TF.body, fontSize: 14, lineHeight: 20, color: P.ink2, textAlign: 'center' }}>{text}</Text>}
      {!!action && <Btn label={action} onPress={onAction} kind="outline" height={46} style={{ marginTop: 6 }} />}
    </View>
  );
}

/** Loading / error block for queries (light theme). */
export function Status({ loading, error, onRetry, style }: { loading?: boolean; error?: unknown; onRetry?: () => void; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  if (loading) return <View style={[{ padding: 40, alignItems: 'center' }, style]}><ActivityIndicator color={P.coffee} /></View>;
  if (!error) return null;
  const offline = error instanceof Error && /Internet/.test(error.message);
  return (
    <Empty style={style} low title={t(offline ? 'Aloqa yoʻq' : 'Nimadir xato ketdi')}
      text={t(error instanceof Error ? error.message : 'Xatolik yuz berdi')} action={onRetry ? t('Qayta urinish') : undefined} onAction={onRetry} />
  );
}
