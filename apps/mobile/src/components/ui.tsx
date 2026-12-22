import type { ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View,
  type PressableProps, type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import Animated, { FadeInUp, FadeOut, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Icon, type IconName } from './Icon';
import { Linear } from './Gradients';
import { DoorArt } from './DoorArt';
import { C, F, R, T } from '@/theme';
import { P, TF } from '@/theme/v3';
import { useUI } from '@/store/ui';
import { useT } from '@/i18n';

export const tap = () => Haptics.selectionAsync().catch(() => {});

/**
 * Screen root. Paints `bg` (colour) and an optional background layer (gradients),
 * pads for the status bar like the prototype's `padding-top:46px`.
 * `scroll` wraps children in a ScrollView; `footer` is pinned to the bottom.
 */
export function Screen({ children, bg = C.bg, background, scroll, footer, pad = true, style, contentStyle }: {
  children: ReactNode; bg?: string; background?: ReactNode; scroll?: boolean; footer?: ReactNode; pad?: boolean;
  style?: StyleProp<ViewStyle>; contentStyle?: StyleProp<ViewStyle>;
}) {
  const ins = useSafeAreaInsets();
  return (
    <View style={[{ flex: 1, backgroundColor: bg }, style]}>
      {background}
      <View style={{ flex: 1, paddingTop: pad ? ins.top : 0 }}>
        {scroll ? (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={[{ paddingBottom: (footer ? 110 : 40) + ins.bottom }, contentStyle]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[{ flex: 1 }, contentStyle]}>{children}</View>
        )}
      </View>
      {footer && (
        <View style={{ position: 'absolute', left: 24, right: 24, bottom: Math.max(ins.bottom, 16) + 24 }}>{footer}</View>
      )}
    </View>
  );
}

type BtnKind = 'gold' | 'green' | 'cream' | 'outline' | 'ghost' | 'dark' | 'red';
const BTN: Record<BtnKind, { bg: string; ink: string; ring?: string }> = {
  gold: { bg: C.amber, ink: C.onAmber },
  green: { bg: C.green, ink: C.onGreen },
  cream: { bg: C.cream, ink: '#3d171a' },
  outline: { bg: 'transparent', ink: C.amberSoft, ring: C.amber },
  ghost: { bg: 'transparent', ink: C.amber, ring: C.amberRing },
  dark: { bg: C.ticketInk, ink: C.paper },
  red: { bg: C.red, ink: C.paper },
};

/** Lit gradient per kind (top → bottom), so solid buttons read as pressable objects, not flat bars. */
const SHEEN: Partial<Record<BtnKind, [string, string]>> = {
  gold: ['#ecc68a', '#d9a75f'],
  green: ['#258a55', '#1a6a40'],
  red: ['#a3231e', '#7d1713'],
  cream: ['#f5ead6', '#e6d7ba'],
};

/** Full-width CTA: 54px tall, letter-spaced caps (DM Sans 700 12px .22em). */
export function Btn({ label, onPress, kind = 'gold', icon, iconRight, loading, disabled, height = 54, style, textStyle }: {
  label: string; onPress?: () => void; kind?: BtnKind; icon?: IconName; iconRight?: IconName; loading?: boolean;
  disabled?: boolean; height?: number; style?: StyleProp<ViewStyle>; textStyle?: StyleProp<TextStyle>;
}) {
  const k = BTN[kind];
  const off = disabled || loading;
  const sheen = !off ? SHEEN[kind] : undefined;
  const sc = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: sc.value }] }));
  return (
    <Animated.View style={[anim, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !!off, busy: !!loading }}
        onPressIn={() => { if (!off) sc.value = withTiming(0.975, { duration: 90 }); }}
        onPressOut={() => { sc.value = withTiming(1, { duration: 160 }); }}
        onPress={() => { if (off) return; tap(); onPress?.(); }}
        style={[{
          height, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 20,
          borderRadius: R.xs, overflow: 'hidden',
          backgroundColor: off && kind !== 'outline' && kind !== 'ghost' ? C.card : k.bg,
          borderWidth: k.ring ? 1 : 0, borderColor: k.ring,
        }]}
      >
        {sheen && <Linear stops={[[sheen[0], 0], [sheen[1], 1]]} />}
        {sheen && <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1, backgroundColor: 'rgba(255,255,255,.28)' }} />}
        {loading ? <ActivityIndicator color={k.ink} /> : (<>
          {icon && <Icon name={icon} size={16} color={off ? C.dim : k.ink} />}
          <Text style={[T.btn, { color: off ? C.dim : k.ink }, textStyle]}>{label}</Text>
          {iconRight && <Icon name={iconRight} size={16} color={off ? C.dim : k.ink} />}
        </>)}
      </Pressable>
    </Animated.View>
  );
}

/** Top bar: back arrow, optional centre/right content. */
export function TopBar({ onBack, right, title, color = C.ink, style }: {
  onBack?: (() => void) | false; right?: ReactNode; title?: string; color?: string; style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ paddingHorizontal: 24, paddingTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40 }, style]}>
      {onBack !== false ? (
        <Pressable hitSlop={12} onPress={() => (onBack ? onBack() : router.canGoBack() ? router.back() : router.replace('/'))}>
          <Icon name="arrow-left" size={22} color={color} />
        </Pressable>
      ) : <View />}
      {title ? <Text style={{ fontFamily: F.mono, fontSize: 12, color: C.dim }}>{title}</Text> : null}
      {right ?? <View style={{ width: 22 }} />}
    </View>
  );
}

export const Kicker = ({ children, color = C.amber, style }: { children: ReactNode; color?: string; style?: StyleProp<TextStyle> }) => (
  <Text style={[T.kicker, { color }, style]}>{children}</Text>
);

/** Segment / chip button. */
export function Chip({ label, on, onPress, onBg = C.amber, onInk = C.onAmber, offInk = C.ink, ring = C.amberRing, style }: {
  label: string; on: boolean; onPress: () => void; onBg?: string; onInk?: string; offInk?: string; ring?: string; style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={() => { tap(); onPress(); }}
      style={[{ height: 34, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: on ? onBg : 'transparent', borderWidth: 1, borderColor: ring }, style]}
    >
      <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: on ? onInk : offInk }}>{label}</Text>
    </Pressable>
  );
}

/** iOS-like switch styled as in Settings (amber on / dark off). */
export function Toggle({ on, onPress }: { on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} hitSlop={8}
      style={{ width: 44, height: 26, borderRadius: 13, backgroundColor: on ? C.amber : C.card, justifyContent: 'center' }}>
      <View style={{ position: 'absolute', left: on ? 20 : 2, width: 22, height: 22, borderRadius: 11, backgroundColor: on ? C.onAmber : C.dim }} />
    </Pressable>
  );
}

/** Radio dot used in lists (pay methods, sort, payout). */
export function Radio({ on, color = C.amber }: { on: boolean; color?: string }) {
  return (
    <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: color, alignItems: 'center', justifyContent: 'center' }}>
      {on && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />}
    </View>
  );
}

/** Photo frame with placeholder caption; shows `uri` when the door has an image. */
export function PhotoSlot({ uri, label, radius = 0, inset = 5, small, door, showLabel, style }: {
  uri?: string | null; label: string; radius?: number; inset?: number;
  /** thumbnails (≤ 80px wide): smaller art */
  small?: boolean;
  /** door the slot belongs to: drives the illustrated poster when there is no photo */
  door?: { id: string; icon: string; type: 'premium' | 'job' };
  /** print the photo caption on the poster (large heroes) */
  showLabel?: boolean;
  /** @deprecated kept for older call sites; the poster picks its own colours */
  bg?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[StyleSheet.absoluteFill, { margin: inset, borderTopLeftRadius: radius, borderTopRightRadius: radius, overflow: 'hidden', backgroundColor: '#1d1611' }, style]}>
      {uri ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : door ? (
        <DoorArt icon={door.icon} type={door.type} seed={door.id} label={label} showLabel={showLabel} iconScale={small ? 0.3 : 0.34} />
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 8, gap: 6 }}>
          <Icon name="image" size={small ? 16 : 22} color="rgba(241,231,216,.45)" />
          <Text numberOfLines={2} style={{ fontFamily: F.sansMedium, fontSize: small ? 10 : 12, color: 'rgba(241,231,216,.55)', textAlign: 'center' }}>{label}</Text>
        </View>
      )}
    </View>
  );
}

/** Loading / error placeholder for queries. */
export function Status({ loading, error, onRetry, style }: {
  loading?: boolean; error?: unknown; onRetry?: () => void; style?: StyleProp<ViewStyle>;
}) {
  const t = useT();
  if (loading) return <View style={[{ padding: 40, alignItems: 'center' }, style]}><ActivityIndicator color={C.amber} /></View>;
  if (!error) return null;
  const offline = error instanceof Error && /Internet/.test(error.message);
  return (
    <View style={[{ padding: 32, alignItems: 'center', gap: 12 }, style]}>
      <View style={{ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(224,122,110,.08)', borderWidth: 1, borderColor: 'rgba(224,122,110,.35)' }}>
        <Icon name={offline ? 'wifi-off' : 'info'} size={22} color={C.redPale} />
      </View>
      <Text style={{ fontFamily: F.serif, fontSize: 22, color: C.ink, textAlign: 'center' }}>
        {t(offline ? 'Aloqa yoʻq' : 'Nimadir xato ketdi')}
      </Text>
      <Text style={{ fontFamily: F.sans, fontSize: 13, lineHeight: 19, color: C.muted, textAlign: 'center' }}>
        {t(error instanceof Error ? error.message : 'Xatolik yuz berdi')}
      </Text>
      {onRetry && <Btn kind="ghost" label={t('Qayta urinish')} onPress={onRetry} height={44} style={{ marginTop: 6, alignSelf: 'stretch' }} />}
    </View>
  );
}

/** Global toast pinned under the status bar; slides in, fades out. */
export function Toast() {
  const toast = useUI((s) => s.toast);
  const ins = useSafeAreaInsets();
  if (!toast) return null;
  return (
    <Animated.View key={toast} entering={FadeInUp.duration(220)} exiting={FadeOut.duration(180)} pointerEvents="none" style={{
      position: 'absolute', left: 16, right: 16, top: ins.top + 10, zIndex: 30, minHeight: 50, paddingVertical: 14, paddingHorizontal: 18,
      flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: P.ink, borderRadius: 25,
      boxShadow: '0 18px 34px -14px rgba(46,33,26,.6)',
    }}>
      {/* neutral mark: the same toast carries errors, so no check mark */}
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: P.latte }} />
      <Text accessibilityLiveRegion="polite" style={{ flex: 1, fontFamily: TF.bodyMed, fontSize: 14, lineHeight: 19, color: P.onDark }}>{toast}</Text>
    </Animated.View>
  );
}

/** Row in grouped lists (Profile, Settings). */
export function Row({ icon, title, sub, onPress, right, badge, style }: {
  icon?: IconName; title: string; sub?: string; onPress?: () => void; right?: ReactNode; badge?: number; style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable onPress={onPress && (() => { tap(); onPress(); })}
      style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, opacity: pressed ? 0.7 : 1 }, style]}>
      {icon && (
        <View style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(228,182,115,.08)' }}>
          <Icon name={icon} size={17} color={C.amber} />
        </View>
      )}
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ fontFamily: F.sansMedium, fontSize: 15, color: C.ink }}>{title}</Text>
        {!!sub && <Text numberOfLines={1} style={{ fontFamily: F.sans, fontSize: 12, color: C.muted }}>{sub}</Text>}
      </View>
      {!!badge && (
        <View style={{ minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: C.wax, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 11, color: '#fff' }}>{badge}</Text>
        </View>
      )}
      {right ?? (onPress ? <Icon name="chevron-right" size={18} color={C.dim} /> : null)}
    </Pressable>
  );
}

export type { PressableProps };
