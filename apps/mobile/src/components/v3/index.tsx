/**
 * BirKun UI kit v3 — the "Kun almashinuvi" design (see the design canvas and src/theme/v3.ts).
 * Every migrated screen builds from these pieces so spacing, radii and type stay identical everywhere.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, G as SvgG } from 'react-native-svg';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { tap } from '@/components/ui';
import { G, P, RR, TF } from '@/theme/v3';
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

/** Heading with one warm italic word: <Title a="Kashf" i="eting" /> or i first with iFirst. */
export function Title({ a, i, b, size = 36, style, color = P.ink, iFirst }: {
  a?: string; i?: string; b?: string; size?: number; style?: StyleProp<TextStyle>; color?: string; iFirst?: boolean;
}) {
  const it = i ? <Text style={{ fontFamily: TF.accent, color: P.coffee, letterSpacing: 0, fontSize: size * 1.02 }}>{i}</Text> : null;
  return (
    <Text accessibilityRole="header" style={[{ fontFamily: TF.display, fontSize: size, lineHeight: size * 1.02, letterSpacing: -size * 0.035, color }, style]}>
      {iFirst ? it : null}{iFirst && a ? ' ' : ''}{a}{!iFirst && it ? ' ' : ''}{!iFirst ? it : null}{b ? ' ' + b : ''}
    </Text>
  );
}

/** Round icon button (44): white with hairline, or dark/glass on dark heroes. */
export function IconBtn({ icon, onPress, label, tone = 'light', badge, size = 44, color }: {
  icon: IconName; onPress: () => void; label: string; tone?: 'light' | 'dark' | 'glass' | 'cream'; badge?: number | boolean; size?: number; color?: string;
}) {
  const bg = tone === 'dark' ? P.ink : tone === 'glass' ? 'rgba(247,242,234,.12)' : tone === 'cream' ? P.onDark : P.white;
  const fg = color ?? (tone === 'dark' || tone === 'glass' ? P.onDark : P.ink);
  return (
    <Tap onPress={onPress} label={label} scale={0.9} style={{
      width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center',
      boxShadow: tone === 'light' ? `0 1px 0 ${P.hairline}` : undefined,
    }}>
      <Icon name={icon} size={Math.round(size * 0.43)} color={fg} />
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
    : kind === 'ink' ? P.ink : kind === 'latte' ? P.latte : kind === 'danger' ? P.danger : 'transparent';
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

/** Linen tile (stats, notes). */
export function Tile({ children, style, dark }: { children: ReactNode; style?: StyleProp<ViewStyle>; dark?: boolean }) {
  return <View style={[{ backgroundColor: dark ? P.ink : P.linen, borderRadius: 20, padding: 14 }, style]}>{children}</View>;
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

/** Pill segmented control on a linen track. */
export function Segmented({ items, value, onChange, style, compact }: {
  items: string[]; value: number; onChange: (i: number) => void; style?: StyleProp<ViewStyle>; compact?: boolean;
}) {
  return (
    <View accessibilityRole="tablist" style={[{ flexDirection: 'row', padding: 4, gap: 4, borderRadius: 999, backgroundColor: P.linen }, style]}>
      {items.map((it, i) => (
        <Pressable key={it} accessibilityRole="tab" accessibilityState={{ selected: i === value }} onPress={() => { if (i !== value) { tap(); onChange(i); } }}
          style={{ ...(compact ? null : { flexGrow: 1, flexShrink: 1, flexBasis: items.length > 2 ? 'auto' : 0 }), height: 38, paddingHorizontal: items.length > 2 ? 12 : 16, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: i === value ? P.ink : 'transparent' }}>
          <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 13, color: i === value ? P.onDark : P.ink }}>{it}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** iOS-like switch in the palette. */
export function Toggle({ on, onPress, label }: { on: boolean; onPress: () => void; label?: string }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={label} hitSlop={8}
      onPress={() => { tap(); onPress(); }}
      style={{ width: 50, height: 30, borderRadius: 15, backgroundColor: on ? P.ink : P.line, justifyContent: 'center' }}>
      <View style={{ position: 'absolute', left: on ? 23 : 3, width: 24, height: 24, borderRadius: 12, backgroundColor: on ? P.latte : P.white }} />
    </Pressable>
  );
}

/** Labeled text field on a white surface. */
export function Field({ label, hint, error, style, inputStyle, ...rest }: TextInputProps & {
  label: string; hint?: string; error?: string; style?: StyleProp<ViewStyle>; inputStyle?: StyleProp<TextStyle>;
}) {
  return (
    <View style={[{ gap: 6 }, style]}>
      <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.ink2 }}>{label}</Text>
      <TextInput
        placeholderTextColor={P.faint}
        selectionColor={P.coffee}
        {...rest}
        style={[{
          minHeight: 52, borderRadius: RR.field, backgroundColor: P.white, paddingHorizontal: 16, paddingVertical: 14,
          fontFamily: TF.body, fontSize: 16, color: P.ink, borderWidth: 1, borderColor: error ? P.danger : P.line,
        }, inputStyle]}
      />
      {!!(error || hint) && <Text style={{ fontFamily: TF.body, fontSize: 12, color: error ? P.danger : P.meta }}>{error || hint}</Text>}
    </View>
  );
}

/** Small pill label. */
export function Pill({ label, tone = 'linen', style }: { label: string; tone?: 'linen' | 'ink' | 'terra' | 'latte' | 'glass'; style?: StyleProp<ViewStyle> }) {
  const bg = { linen: P.linen, ink: P.ink, terra: P.terra, latte: P.latte, glass: 'rgba(247,242,234,.12)' }[tone];
  const fg = tone === 'ink' || tone === 'terra' || tone === 'glass' ? P.onDark : P.ink;
  return (
    <View style={[{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: bg }, style]}>
      <Text style={{ fontFamily: TF.bodyBold, fontSize: 11, letterSpacing: 0.8, color: fg }}>{label}</Text>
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
 * Life card: the collectible card each door becomes — big profession word, italic subtitle,
 * prof chip, day ring and price. Premium = mocha, job = caramel.
 */
export function LifeCard({ dark, prof, big, small, foot, price, from, to, onPress, width = 304, height = 340, label, right }: {
  dark: boolean; prof: string; big: string; small?: string; foot?: string; price?: string; from?: string; to?: string;
  onPress?: () => void; width?: number | `${number}%`; height?: number; label?: string; right?: ReactNode;
}) {
  const ink = dark ? P.onDark : P.ink;
  const body = (
    <View style={{ width, height, borderRadius: RR.hero, overflow: 'hidden', boxShadow: '0 30px 50px -24px rgba(46,33,26,.55)' }}>
      <LinearGradient colors={G.card(dark)} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <View style={{ position: 'absolute', right: -60, bottom: -70, width: 260, height: 260, borderRadius: 130, overflow: 'hidden' }}>
        <LinearGradient colors={dark ? [P.bronze, P.mocha2] : ['#F7E7D2', P.caramelB]} start={{ x: 0.3, y: 0.3 }} end={{ x: 0.9, y: 0.9 }} style={{ flex: 1 }} />
      </View>
      <View style={{ position: 'absolute', left: 24, top: 24 }}><Pill label={prof} tone={dark ? 'glass' : 'linen'} /></View>
      {from && to && (
        <View style={{ position: 'absolute', right: 20, top: 20 }}>
          <DayRing from={hours(from)} to={hours(to)} color={dark ? P.latte : P.coffee} track={dark ? 'rgba(247,242,234,.14)' : 'rgba(46,33,26,.12)'}>
            <Text style={{ fontFamily: TF.monoMed, fontSize: 12, color: ink }}>{from}</Text>
            <Text style={{ fontFamily: TF.body, fontSize: 10, color: ink, opacity: 0.7 }}>{to}</Text>
          </DayRing>
        </View>
      )}
      <View style={{ position: 'absolute', left: 24, right: 24, top: height * 0.39 }}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: TF.display, fontSize: 58, lineHeight: 56, letterSpacing: -2.6, color: ink }}>{big}</Text>
        {!!small && <Text numberOfLines={1} style={{ fontFamily: TF.accent, fontSize: 28, lineHeight: 30, color: ink, opacity: 0.85 }}>{small}</Text>}
      </View>
      <View style={{ position: 'absolute', left: 24, right: 24, bottom: 22, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <View style={{ flex: 1, gap: 2 }}>
          {!!foot && <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: ink, opacity: 0.72 }}>{foot}</Text>}
          {!!price && <Text numberOfLines={1} style={{ fontFamily: TF.displaySemi, fontSize: 22, color: ink }}>{price}</Text>}
        </View>
        {right ?? (onPress && (
          <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: dark ? P.latte : P.ink, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="arrow-up-right" size={20} color={dark ? P.ink : P.onDark} />
          </View>
        ))}
      </View>
    </View>
  );
  return onPress ? <Tap onPress={onPress} label={label ?? big} scale={0.98}>{body}</Tap> : body;
}

/**
 * One line that shrinks to its box. adjustsFontSizeToFit does nothing on web, so the size comes from the measured width
 * (Bricolage bold is about .56em per letter).
 */
export function FitText({ children, style, ...rest }: Omit<TextProps, 'children' | 'style'> & { children: string; style: TextStyle & { fontSize: number } }) {
  const [w, setW] = useState(0);
  const size = w ? Math.min(style.fontSize, Math.floor(w / Math.max(1, children.length * 0.56))) : style.fontSize;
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

/** Empty state: round linen icon, heading, hint, optional action. */
export function Empty({ icon = 'sparkles', title, text, action, onAction, style }: {
  icon?: IconName; title: string; text?: string; action?: string; onAction?: () => void; style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ alignItems: 'center', paddingHorizontal: 32, paddingVertical: 36, gap: 12 }, style]}>
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: P.linen, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={28} color={P.coffee} />
      </View>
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
    <Empty style={style} icon={offline ? 'wifi-off' : 'info'} title={t(offline ? 'Aloqa yoʻq' : 'Nimadir xato ketdi')}
      text={t(error instanceof Error ? error.message : 'Xatolik yuz berdi')} action={onRetry ? t('Qayta urinish') : undefined} onAction={onRetry} />
  );
}
