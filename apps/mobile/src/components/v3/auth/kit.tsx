/**
 * Shared pieces of the start / auth / onboarding flow (R1): step bar, keypad, orb, brand mark.
 */
import { useId, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { Icon, type IconName } from '@/components/Icon';
import { tap } from '@/components/ui';
import { Tap } from '@/components/v3';
import { useFrame } from '@/lib/frame';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';

/** "birkun." wordmark (terracotta dot). */
export function Brand({ size = 20, dot = true, text = 'birkun' }: { size?: number; dot?: boolean; text?: string }) {
  return (
    <Text accessibilityRole="header" style={{ fontFamily: TF.display, fontSize: size, letterSpacing: -size * 0.03, color: P.ink }}>
      {text}{dot ? <Text style={{ color: P.terra }}>.</Text> : null}
    </Text>
  );
}

/**
 * Soft radial "orb" used in the corner of dark cards: CSS radial-gradient(circle at 35% 35%, from, to 70%).
 * `fade` makes the outer colour transparent (glow on any background).
 */
export function Orb({ size, from, to, style, fade }: { size: number; from: string; to: string; style?: StyleProp<ViewStyle>; fade?: boolean }) {
  const id = 'orb' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="35%" cy="35%" r="92%" fx="35%" fy="35%">
            <Stop offset="0" stopColor={from} />
            <Stop offset="0.7" stopColor={to} stopOpacity={fade ? 0 : 1} />
            <Stop offset="1" stopColor={to} stopOpacity={fade ? 0 : 1} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Progress bar of n segments; `part` (0..1) partially fills the segment after `done`. */
export function StepBar({ n = 3, done, part = 0, label, style }: { n?: number; done: number; part?: number; label?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: n, now: done }}
      style={[{ flex: 1, flexDirection: 'row', gap: 6 }, style]}>
      {Array.from({ length: n }, (_, i) => (
        <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, overflow: 'hidden', backgroundColor: i < done ? P.ink : P.line }}>
          {i === done && part > 0 && <View style={{ width: `${Math.round(Math.min(1, part) * 100)}%`, height: 4, backgroundColor: P.ink }} />}
        </View>
      ))}
    </View>
  );
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];

function Backspace() {
  return (
    <Svg width={27} height={27} viewBox="0 0 24 24" fill="none" stroke={P.ink} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M10 5a2 2 0 0 0-1.344.519l-6.328 5.74a1 1 0 0 0 0 1.481l6.328 5.741A2 2 0 0 0 10 19h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2z" />
      <Path d="m12 9 6 6M18 9l-6 6" />
    </Svg>
  );
}

/** 3×4 linen number pad (Kirish). */
export function Keypad({ onKey, disabled, style }: { onKey: (k: string) => void; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  // shorter keys on small phones so the number / code above stays visible
  const height = useFrame().height < 740 ? 50 : 60;
  return (
    <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, opacity: disabled ? 0.45 : 1 }, style]}>
      {KEYS.map((k, i) => (
        <View key={i} style={{ width: '31.5%', flexGrow: 1 }}>
          {k ? (
            <Pressable
              disabled={disabled}
              onPress={() => { tap(); onKey(k); }}
              accessibilityRole="button"
              accessibilityLabel={k === '⌫' ? t('Oʻchirish') : k}
              style={({ pressed }) => ({ height, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? P.line : P.linen })}
            >
              {k === '⌫' ? <Backspace /> : <Text style={{ fontFamily: TF.displayMed, fontSize: 26, color: P.ink }}>{k}</Text>}
            </Pressable>
          ) : <View style={{ height }} />}
        </View>
      ))}
    </View>
  );
}

/** Wide pill CTA that keeps working when "not ready" (so it can explain why) but looks muted. */
export function Cta({ label, onPress, ready = true, loading, arrow = true, icon, style }: {
  label: string; onPress: () => void; ready?: boolean; loading?: boolean; arrow?: boolean; icon?: IconName; style?: StyleProp<ViewStyle>;
}) {
  return (
    <Tap onPress={loading ? undefined : onPress} disabled={loading} label={label} style={[{
      height: 58, borderRadius: 29, backgroundColor: ready && !loading ? P.ink : P.faint,
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 22,
    }, style]}>
      {loading && <ActivityIndicator size="small" color={P.onDark} />}
      {icon && !loading && <Icon name={icon} size={18} color={P.onDark} />}
      <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 16, color: P.onDark }}>{label}</Text>
      {arrow && ready && !loading && <Icon name="arrow-right" size={18} color={P.onDark} />}
    </Tap>
  );
}

/** Light pill next to a Cta: an icon and a short action. `text` is the visible part when `label` is too long. */
export function Ghost({ icon, label, text = label, onPress, disabled, style }: { icon: IconName; label: string; text?: string; onPress: () => void; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Tap onPress={disabled ? undefined : onPress} disabled={disabled} label={label} style={[{
      height: 58, borderRadius: 29, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
      backgroundColor: P.white, boxShadow: `inset 0 0 0 1.5px ${P.line}`, opacity: disabled ? 0.45 : 1,
    }, style]}>
      <Icon name={icon} size={17} color={P.coffee} />
      <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{text}</Text>
    </Tap>
  );
}

/** Small mono label (step counter, "TOSHKENT · 2026"). */
export function Mono({ children, size = 12, color = P.meta, spacing = 0 }: { children: ReactNode; size?: number; color?: string; spacing?: number }) {
  return <Text style={{ fontFamily: TF.mono, fontSize: size, letterSpacing: spacing, color }}>{children}</Text>;
}
