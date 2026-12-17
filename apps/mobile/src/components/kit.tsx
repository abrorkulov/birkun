/**
 * BirKun UI kit v2 — the shared building blocks every screen uses, so the whole app reads as one
 * product: same header, same card surface, same press feedback, same loading and empty states.
 * Theme stays the club's: warm black, amber for Premium, green for Job days, paper & wax for letters.
 */
import { useEffect, type ReactNode } from 'react';
import { Pressable, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, {
  Easing, FadeIn, FadeOut, SlideInDown, SlideOutDown, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from './Icon';
import { Linear } from './Gradients';
import { Door } from './Door';
import { tap } from './ui';
import { C, F, R } from '@/theme';
import { useT } from '@/i18n';
import { useUI } from '@/store/ui';

const APress = Animated.createAnimatedComponent(Pressable);

/** Pressable with a soft scale-down + haptic tick. Use for every tappable card/row. */
export function Press({ onPress, onLongPress, disabled, children, style, scale = 0.97, haptic = true, hitSlop, accessibilityLabel }: {
  onPress?: () => void; onLongPress?: () => void; disabled?: boolean; children: ReactNode;
  style?: StyleProp<ViewStyle>; scale?: number; haptic?: boolean; hitSlop?: number; accessibilityLabel?: string;
}) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <APress
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      hitSlop={hitSlop}
      onPressIn={() => { s.value = withTiming(scale, { duration: 90 }); }}
      onPressOut={() => { s.value = withTiming(1, { duration: 160 }); }}
      onPress={onPress && (() => { if (haptic) tap(); onPress(); })}
      onLongPress={onLongPress}
      style={[a, style]}
    >
      {children}
    </APress>
  );
}

/** Round glassy icon button (back, bookmark, share, settings…). */
export function IconBtn({ icon, onPress, color = C.ink, size = 40, active, badge, style, label }: {
  icon: IconName; onPress: () => void; color?: string; size?: number; active?: boolean; badge?: number | boolean;
  style?: StyleProp<ViewStyle>; label?: string;
}) {
  return (
    <Press onPress={onPress} hitSlop={6} scale={0.9} accessibilityLabel={label} style={[{
      width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
      backgroundColor: active ? 'rgba(228,182,115,.16)' : 'rgba(23,17,14,.72)',
      borderWidth: 1, borderColor: active ? C.amberRing45 : C.hair,
    }, style]}>
      <Icon name={icon} size={Math.round(size * 0.45)} color={active ? C.amber : color} />
      {!!badge && (
        <View style={{
          position: 'absolute', top: -2, right: -2, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 4,
          backgroundColor: C.wax, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.bg,
        }}>
          {typeof badge === 'number' && <Text style={{ fontFamily: F.sansBold, fontSize: 9, color: '#fff' }}>{badge > 9 ? '9+' : badge}</Text>}
        </View>
      )}
    </Press>
  );
}

/**
 * Screen header: back button, serif title (+ optional kicker above), right-side actions.
 * Pads for the status bar itself, so put it first inside a plain View/ScrollView.
 */
export function Header({ title, kicker, kickerColor = C.amber, right, onBack, back = true, sub, style, pad = true }: {
  title?: string; kicker?: string; kickerColor?: string; right?: ReactNode; onBack?: () => void; back?: boolean;
  sub?: string; style?: StyleProp<ViewStyle>; pad?: boolean;
}) {
  const ins = useSafeAreaInsets();
  const goBack = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/home')));
  return (
    <View style={[{ paddingTop: (pad ? ins.top : 0) + 8, paddingHorizontal: 20, gap: 14 }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40 }}>
        {back ? <IconBtn icon="arrow-left" onPress={goBack} label="Orqaga" /> : <View />}
        <View style={{ flexDirection: 'row', gap: 10 }}>{right}</View>
      </View>
      {(!!title || !!kicker) && (
        <View style={{ gap: 6, paddingHorizontal: 2 }}>
          {!!kicker && <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2.2, color: kickerColor }}>{kicker}</Text>}
          {!!title && <Text style={{ fontFamily: F.serif, fontSize: 32, lineHeight: 35, color: C.ink }}>{title}</Text>}
          {!!sub && <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 21, color: C.muted }}>{sub}</Text>}
        </View>
      )}
    </View>
  );
}

/** Dark card surface: soft top-lit gradient, hairline border, optional accent glow. */
export function Card({ children, style, accent, onPress, pad = 16, radius = R.md }: {
  children: ReactNode; style?: StyleProp<ViewStyle>; accent?: 'amber' | 'green' | 'red'; onPress?: () => void; pad?: number; radius?: number;
}) {
  const ring = accent === 'amber' ? C.amberRing45 : accent === 'green' ? C.greenRing : accent === 'red' ? 'rgba(224,122,110,.45)' : C.hair;
  const body = (
    <View style={[{ borderRadius: radius, borderWidth: 1, borderColor: ring, padding: pad, overflow: 'hidden' }, style]}>
      <Linear stops={[['#1d1612', 0], ['#140f0c', 1]]} />
      {accent && (
        <View pointerEvents="none" style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: 1,
          backgroundColor: accent === 'amber' ? 'rgba(246,217,168,.5)' : accent === 'green' ? 'rgba(168,235,196,.45)' : 'rgba(224,122,110,.5)',
        }} />
      )}
      {children}
    </View>
  );
  return onPress ? <Press onPress={onPress}>{body}</Press> : body;
}

/** Section title: small caps kicker with a hairline, optional "see all" action. */
export function Section({ title, action, onAction, color = C.dim, style }: {
  title: string; action?: string; onAction?: () => void; color?: string; style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 22 }, style]}>
      <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color }}>{title}</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
      {!!action && (
        <Press onPress={onAction} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text style={{ fontFamily: F.sansMedium, fontSize: 12, color: C.amber }}>{action}</Text>
          <Icon name="chevron-right" size={14} color={C.amber} />
        </Press>
      )}
    </View>
  );
}

/** Pulsing placeholder block used while data loads (instead of a lone spinner). */
export function Skeleton({ w = '100%', h = 16, r = 6, style }: {
  w?: number | `${number}%`; h?: number; r?: number; style?: StyleProp<ViewStyle>;
}) {
  const o = useSharedValue(0.35);
  useEffect(() => {
    o.value = withRepeat(withSequence(withTiming(0.75, { duration: 700, easing: Easing.inOut(Easing.quad) }), withTiming(0.35, { duration: 700 })), -1);
  }, [o]);
  const a = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ width: w, height: h, borderRadius: r, backgroundColor: '#2a211b' }, a, style]} />;
}

/** A few skeleton rows shaped like list items. */
export function SkeletonList({ rows = 3, style }: { rows?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ paddingHorizontal: 22, gap: 18 }, style]}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Skeleton w={52} h={52} r={12} />
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton w="40%" h={9} />
            <Skeleton w="80%" h={16} />
            <Skeleton w="55%" h={10} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Empty state: a closed door, a line of serif, a hint and an optional action. */
export function Empty({ title, text, action, onAction, icon, tone = 'amber', style }: {
  title: string; text?: string; action?: string; onAction?: () => void; icon?: IconName; tone?: 'amber' | 'green'; style?: StyleProp<ViewStyle>;
}) {
  return (
    <Animated.View entering={FadeIn.duration(300)} style={[{ alignItems: 'center', paddingHorizontal: 36, paddingVertical: 30, gap: 14 }, style]}>
      {icon ? (
        <View style={{
          width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center',
          backgroundColor: tone === 'green' ? 'rgba(108,192,147,.08)' : 'rgba(228,182,115,.08)',
          borderWidth: 1, borderColor: tone === 'green' ? C.greenRing : C.amberRing,
        }}>
          <Icon name={icon} size={28} color={tone === 'green' ? C.greenSoft : C.amber} />
        </View>
      ) : (
        <Door open={false} width={58} height={92} radius={29} showKnob />
      )}
      <Text style={{ fontFamily: F.serif, fontSize: 24, lineHeight: 28, color: C.ink, textAlign: 'center' }}>{title}</Text>
      {!!text && <Text style={{ fontFamily: F.sans, fontSize: 13, lineHeight: 20, color: C.muted, textAlign: 'center' }}>{text}</Text>}
      {!!action && (
        <Press onPress={onAction} style={{
          marginTop: 4, height: 42, paddingHorizontal: 20, borderRadius: 21, flexDirection: 'row', alignItems: 'center', gap: 8,
          borderWidth: 1, borderColor: tone === 'green' ? C.greenRing : C.amberRing45,
        }}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.6, color: tone === 'green' ? C.greenSoft : C.amber }}>{action}</Text>
          <Icon name="arrow-right" size={14} color={tone === 'green' ? C.greenSoft : C.amber} />
        </Press>
      )}
    </Animated.View>
  );
}

/** Profile photo (data URL) or initials on a warm gold disc. */
export function Avatar({ uri, name, size = 56, ring = true, style }: {
  uri?: string | null; name: string; size?: number; ring?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || 'B';
  return (
    <View style={[{
      width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
      borderWidth: ring ? 1.5 : 0, borderColor: 'rgba(246,217,168,.55)',
    }, style]}>
      {uri ? <Image source={{ uri }} style={{ width: size, height: size }} contentFit="cover" /> : (
        <>
          <Linear angle={160} stops={[['#f6d9a8', 0], ['#e4b673', 0.45], ['#8a5a24', 1]]} />
          <Text style={{ fontFamily: F.serifSemi, fontSize: size * 0.4, color: C.onAmber }}>{ini}</Text>
        </>
      )}
    </View>
  );
}

/** Small rounded label (status, count, tag). */
export function Pill({ label, color = C.amber, bg, style, textStyle }: {
  label: string; color?: string; bg?: string; style?: StyleProp<ViewStyle>; textStyle?: StyleProp<TextStyle>;
}) {
  return (
    <View style={[{ alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, borderWidth: bg ? 0 : 1, borderColor: color, backgroundColor: bg }, style]}>
      <Text style={[{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1, color }, textStyle]}>{label}</Text>
    </View>
  );
}

/** Segmented control (tabs inside a screen). */
export function Segmented({ items, value, onChange, tone = 'amber', style }: {
  items: string[]; value: number; onChange: (i: number) => void; tone?: 'amber' | 'green'; style?: StyleProp<ViewStyle>;
}) {
  const bg = tone === 'green' ? C.green : C.amber;
  const ink = tone === 'green' ? C.onGreen : C.onAmber;
  return (
    <View style={[{ flexDirection: 'row', padding: 3, borderRadius: R.md, borderWidth: 1, borderColor: tone === 'green' ? C.greenRing : C.amberRing, backgroundColor: 'rgba(23,17,14,.6)' }, style]}>
      {items.map((it, i) => (
        <Pressable key={it} onPress={() => { if (i !== value) { tap(); onChange(i); } }}
          style={{ flex: 1, height: 38, borderRadius: R.md - 3, alignItems: 'center', justifyContent: 'center', backgroundColor: i === value ? bg : 'transparent' }}>
          <Text numberOfLines={1} style={{ fontFamily: F.sansBold, fontSize: 12, letterSpacing: 0.4, color: i === value ? ink : C.muted }}>{it}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Global confirmation sheet; mount once in the root layout. Open with useUI().confirm({...}). */
export function ConfirmSheet() {
  const ask = useUI((s) => s.ask);
  const close = useUI((s) => s.closeAsk);
  const ins = useSafeAreaInsets();
  const t = useT();
  if (!ask) return null;
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 20, justifyContent: 'flex-end' }}>
      <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(150)} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,.6)' }}>
        <Pressable style={{ flex: 1 }} onPress={close} accessibilityLabel={t('Bekor qilish')} />
      </Animated.View>
      <Animated.View entering={SlideInDown.duration(240)} exiting={SlideOutDown.duration(180)} style={{
        marginHorizontal: 10, marginBottom: Math.max(ins.bottom, 10) + 6, borderRadius: R.lg, padding: 22, gap: 10,
        backgroundColor: '#1a1410', borderWidth: 1, borderColor: C.amberRing,
      }}>
        <Text style={{ fontFamily: F.serif, fontSize: 26, lineHeight: 30, color: C.ink }}>{ask.title}</Text>
        {!!ask.body && <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 21, color: C.muted }}>{ask.body}</Text>}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
          <Press onPress={close} style={{ flex: 1, height: 50, borderRadius: R.sm, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line16 }}>
            <Text style={{ fontFamily: F.sansBold, fontSize: 12, letterSpacing: 1.6, color: C.ink }}>{ask.cancel ?? t('BEKOR QILISH')}</Text>
          </Press>
          <Press onPress={() => { close(); ask.onOk(); }} style={{
            flex: 1, height: 50, borderRadius: R.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: ask.danger ? C.redSoft : C.amber,
          }}>
            <Text style={{ fontFamily: F.sansBold, fontSize: 12, letterSpacing: 1.6, color: ask.danger ? '#fff' : C.onAmber }}>{ask.ok}</Text>
          </Press>
        </View>
      </Animated.View>
    </View>
  );
}
