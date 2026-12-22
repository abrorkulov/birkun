/** Pieces shared by the v3 profile, account and support screens. */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, RefreshControl, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Line, Path, Text as SvgText, TextPath } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { disputeStatus } from '@/components/profile/shared';
import { IconBtn, Tap } from '@/components/v3';
import { G, P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { fmt, initials } from '@/lib/format';
import type { DisputeStatus, Ticket } from '@/lib/types';

export const PAD = 22;
/** Room to leave under scroll content when a BottomBar with one button is shown. */
export const BAR_SPACE = 130;

type T = (s: string, v?: Record<string, string | number>) => string;

/** Pull-to-refresh in coffee; refetches every given query. */
export function useRefresh(...refetchers: (() => Promise<unknown>)[]) {
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(refetchers);
  useEffect(() => { latest.current = refetchers; }, [refetchers]);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try { await Promise.all(latest.current.map((f) => f())); } finally { setRefreshing(false); }
  }, []);
  return <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={P.coffee} colors={[P.coffee]} progressBackgroundColor={P.white} />;
}

/** Diagonal gradient filling its parent. */
export function Fill({ colors, locations }: { colors: readonly [string, string, ...string[]]; locations?: readonly [number, number, ...number[]] }) {
  return <LinearGradient pointerEvents="none" colors={colors} locations={locations} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />;
}

/** Header text: "Pasport · Tarix" on one line, or a small line over a title. */
export function Crumb({ top, title }: { top: string; title?: string }) {
  if (!title) return <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 13, color: P.meta }}>{top}</Text>;
  return (
    <View>
      <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{top}</Text>
      <Text numberOfLines={1} accessibilityRole="header" style={{ fontFamily: TF.bodySemi, fontSize: 16, color: P.ink }}>{title}</Text>
    </View>
  );
}

/** Uppercase group label above a card. */
export function GroupLabel({ children, style, right }: { children: string; style?: StyleProp<ViewStyle>; right?: ReactNode }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginTop: 24, marginBottom: 10, marginHorizontal: PAD }, style]}>
      <Text accessibilityRole="header" style={{ flexShrink: 1, fontFamily: TF.bodySemi, fontSize: 12, letterSpacing: 1.1, color: P.meta, textTransform: 'uppercase' }}>{children}</Text>
      {right}
    </View>
  );
}

/** Quiet text button. */
export function Link({ label, onPress, color = P.coffee, style, textStyle }: { label: string; onPress: () => void; color?: string; style?: StyleProp<ViewStyle>; textStyle?: StyleProp<TextStyle> }) {
  return (
    <Tap onPress={onPress} label={label} style={[{ minHeight: 44, justifyContent: 'center' }, style]}>
      <Text style={[{ fontFamily: TF.bodySemi, fontSize: 13, color }, textStyle]}>{label}</Text>
    </Tap>
  );
}

/** Ring of progress with anything inside. value 0..1. */
export function Ring({ size, stroke, value, color, track, children, dash }: {
  size: number; stroke: number; value: number; color: string; track: string; children?: ReactNode; dash?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" strokeDasharray={dash} />
        {v > 0 && (
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
            strokeDasharray={`${c * v} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
        )}
      </Svg>
      {children}
    </View>
  );
}

/** Round avatar: photo or caramel monogram, optionally inside a progress ring. */
export function Avatar({ name, uri, size, ring }: { name: string; uri?: string | null; size: number; ring?: number }) {
  const inner = ring === undefined ? size : size - 12;
  const disc = (
    <View style={{ width: inner, height: inner, borderRadius: inner / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      <Fill colors={['#E7CBA9', '#B98A62']} />
      {uri ? <Image source={{ uri }} style={{ width: inner, height: inner }} contentFit="cover" />
        : <Text style={{ fontFamily: TF.display, fontSize: inner * 0.36, letterSpacing: -0.5, color: P.ink }}>{initials(name) || 'B'}</Text>}
    </View>
  );
  return ring === undefined ? disc : <Ring size={size} stroke={4} value={ring} color={P.coffee} track={P.line}>{disc}</Ring>;
}

/** Dashed rule; Android ignores borderStyle on a single side, so it is drawn. */
export function DashLine({ color = P.line, vertical, style }: { color?: string; vertical?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[vertical ? { width: 2 } : { height: 2, alignSelf: 'stretch' }, style]}>
      <Svg width="100%" height="100%">
        <Line x1={vertical ? 1 : 0} y1={vertical ? 0 : 1} x2={vertical ? 1 : '100%'} y2={vertical ? '100%' : 1} stroke={color} strokeWidth={1.5} strokeDasharray="5 5" />
      </Svg>
    </View>
  );
}

/** Tiny life card standing for a day: gradient + first letter. */
export function MiniDay({ dark, letter, w = 42, h = 54 }: { dark: boolean; letter: string; w?: number; h?: number }) {
  return (
    <View style={{ width: w, height: h, borderRadius: 10, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-4deg' }] }}>
      <Fill colors={G.card(dark)} />
      <Text style={{ fontFamily: TF.display, fontSize: h * 0.4, color: dark ? P.latte : P.ink }}>{letter.charAt(0).toUpperCase()}</Text>
    </View>
  );
}

let ringSeq = 0;
/** Round club stamp: text running around the edge, two lines in the middle. */
export function RoundStamp({ size = 96, ring, big, small, rotate = -8, color = P.coffee }: {
  size?: number; ring: string; big: string; small?: string; rotate?: number; color?: string;
}) {
  const [id] = useState(() => `stamp${++ringSeq}`);
  const r = size / 2 - 11;
  const c = size / 2;
  const len = 2 * Math.PI * r;
  const core = size * 0.54;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: `${rotate}deg` }] }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Defs><Path id={id} d={`M ${c} ${c - r} A ${r} ${r} 0 1 1 ${c - 0.01} ${c - r}`} /></Defs>
        <Circle cx={c} cy={c} r={c - 1} stroke={color} strokeWidth={1.5} fill="none" />
        <SvgText fill={color} fontFamily={TF.bodyBold} fontSize={size * 0.085} letterSpacing={Math.max(0, (len - ring.length * size * 0.063) / ring.length)}>
          <TextPath href={`#${id}`}>{ring}</TextPath>
        </SvgText>
      </Svg>
      <View style={{ width: core, height: core, borderRadius: core / 2, backgroundColor: P.ink, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: TF.display, fontSize: core * 0.31, letterSpacing: -0.6, color: P.latte }}>{big}</Text>
        {!!small && <Text style={{ fontFamily: TF.accent, fontSize: core * 0.22, color: P.latte }}>{small}</Text>}
      </View>
    </View>
  );
}

/** Rectangular rubber stamp with a double border. */
export function BoxStamp({ title, sub, color = P.coffee, rotate = -5, size = 15 }: { title: string; sub?: string; color?: string; rotate?: number; size?: number }) {
  return (
    <View style={{ alignSelf: 'flex-start', padding: 3, borderWidth: 1.5, borderColor: color, borderRadius: 12, transform: [{ rotate: `${rotate}deg` }] }}>
      <View style={{ paddingVertical: 8, paddingHorizontal: 14, borderWidth: 1, borderColor: color, borderRadius: 9, alignItems: 'center' }}>
        <Text style={{ fontFamily: TF.monoMed, fontSize: size, letterSpacing: size * 0.14, color, textTransform: 'uppercase' }}>{title}</Text>
        {!!sub && <Text style={{ marginTop: 2, fontFamily: TF.mono, fontSize: 10, color }}>{sub}</Text>}
      </View>
    </View>
  );
}

/** Full-screen photo viewer (mount at the screen root). */
export function ImageViewer({ uri, onClose }: { uri: string | null; onClose: () => void }) {
  const ins = useSafeAreaInsets();
  const t = useT();
  if (!uri) return null;
  return (
    <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(150)}
      style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 30, backgroundColor: 'rgba(24,16,11,.96)' }}>
      <Pressable style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 12 }} onPress={onClose} accessibilityLabel={t('Yopish')}>
        <Animated.View entering={ZoomIn.duration(220)} style={{ width: '100%', height: '80%' }}>
          <Image source={{ uri }} style={{ width: '100%', height: '100%' }} contentFit="contain" />
        </Animated.View>
      </Pressable>
      <View style={{ position: 'absolute', top: ins.top + 8, right: PAD }}><IconBtn icon="x" tone="glass" label={t('Yopish')} onPress={onClose} /></View>
    </Animated.View>
  );
}

/** Photo attachment: dashed caramel slot when empty, thumbnail row when set. */
export function AttachSlot({ uri, label, hint, busy, onPick, onRemove, onView }: {
  uri: string | null; label: string; hint?: string; busy?: boolean; onPick: () => void; onRemove: () => void; onView: () => void;
}) {
  const t = useT();
  if (uri) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: 22, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}` }}>
        <Tap onPress={onView} label={t('Rasmni koʻrish')} style={{ width: 64, height: 76, borderRadius: 14, overflow: 'hidden', backgroundColor: P.linen }}>
          <Image source={{ uri }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
        </Tap>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{t('Rasm biriktirildi')}</Text>
          <Link label={t('Almashtirish')} onPress={onPick} />
        </View>
        <IconBtn icon="x" label={t('Olib tashlash')} onPress={onRemove} tone="cream" />
      </View>
    );
  }
  return (
    <Tap onPress={onPick} disabled={busy} scale={0.98} label={label} style={{
      height: 110, borderRadius: 22, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#C9A882', backgroundColor: 'rgba(231,203,169,.18)',
      alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 20, opacity: busy ? 0.6 : 1,
    }}>
      <Icon name="camera" size={22} color={P.coffee} />
      <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{busy ? t('Yuklanmoqda…') : label}</Text>
      {!!hint && <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.meta, textAlign: 'center' }}>{hint}</Text>}
    </Tap>
  );
}

/** Dispute status pill colours + sentence-case label. */
export function statusLook(s: DisputeStatus, t: T) {
  const d = disputeStatus(s, t);
  const label = d.label.charAt(0) + d.label.slice(1).toLowerCase();
  if (d.open) return { ...d, label, bg: '#F3E3D3', fg: '#7A4A2A', dot: P.terra };
  if (d.tone === 'green') return { ...d, label, bg: P.ink, fg: P.onDark, dot: P.latte };
  return { ...d, label, bg: P.linen, fg: P.ink2, dot: '#9C8775' };
}

export function StatusPill({ s }: { s: DisputeStatus }) {
  const t = useT();
  const k = statusLook(s, t);
  return (
    <View style={{ height: 26, borderRadius: 13, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: k.bg }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: k.dot }} />
      <Text style={{ fontFamily: TF.bodySemi, fontSize: 11, color: k.fg }}>{k.label}</Text>
    </View>
  );
}

/** Club level from the days actually lived (used tickets). */
const LEVELS = [
  { from: 0, next: 1, name: 'Yangi aʼzo' },
  { from: 1, next: 5, name: 'Kashfiyotchi' },
  { from: 5, next: 12, name: 'Koʻp hayotli' },
] as const;
export function levelOf(tickets: Ticket[], t: T) {
  const lived = tickets.filter((x) => x.status === 'used').length;
  const i = LEVELS.reduce((k, l, j) => (lived >= l.from ? j : k), 0);
  const names = [t('Yangi aʼzo'), t('Kashfiyotchi'), t('Koʻp hayotli')];
  return { lived, n: i + 1, name: names[i], value: Math.min(1, lived / LEVELS[i].next) };
}

/** 9 310 000 → "9,31 mln", 320 000 → "320 ming". */
export const short = (n: number, t: T) =>
  n >= 1e6 ? t('{n} mln', { n: (n / 1e6).toFixed(2).replace(/0$/, '').replace(/[.,]0?$/, '').replace('.', ',') })
    : n >= 1000 ? t('{n} ming', { n: fmt(Math.round(n / 1000)) }) : String(n);

/** Month names through t() so the dictionary test sees each key. */
export const monthName = (m: number, t: T) => [
  t('yanvar'), t('fevral'), t('mart'), t('aprel'), t('may'), t('iyun'), t('iyul'), t('avgust'), t('sentabr'), t('oktabr'), t('noyabr'), t('dekabr'),
][m];

/** Month names for headings ("Dekabr 2026"); ru needs the nominative, so these are separate keys. */
export const monthTitle = (m: number, t: T) => [
  t('Yanvar'), t('Fevral'), t('Mart'), t('Aprel'), t('May'), t('Iyun'), t('Iyul'), t('Avgust'), t('Sentabr'), t('Oktabr'), t('Noyabr'), t('Dekabr'),
][m];
