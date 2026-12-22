/** Shared pieces of the discovery screens: day ring, heart, highlighted text, snackbar. */
import { type ReactNode } from 'react';
import { Pressable, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { Heart as HeartIcon } from 'lucide-react-native';
import { DayRing } from '@/components/v3';
import { doorWords, fitSize as baseFit } from '@/components/v3/auth/words';
import { tap } from '@/lib/haptics';
import { useT, type Vars } from '@/i18n';
import { fmt } from '@/lib/format';
import { useSaveToggle } from '@/lib/queries';
import type { Door } from '@/lib/types';
import { G, P, TF } from '@/theme/v3';
import { span } from './dates';

export const PAD = 22;
export type T = (s: string, v?: Vars) => string;
export { doorWords };
/** One word on one line inside `width`; a margin over the shared estimate, which runs wide on long words. */
export const fitSize = (word: string, width: number, max: number) => baseFit(word, width * 0.88, max);

/** Heading text split so that its last word can be set in italic. */
export const split = (s: string): [string, string] => {
  const i = s.lastIndexOf(' ');
  return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1)];
};

const dec = (n: number) => (n / 1e6).toFixed(1).replace('.', ',').replace(',0', '');
/** "9,8 mln" / "+280 000" */
export const priceShort = (d: Pick<Door, 'type' | 'amount'>, t: T) => (d.type === 'premium' ? t('{n} mln', { n: dec(d.amount) }) : `+${fmt(d.amount)}`);
/** "9,8 mln" / "+280 ming" */
export const pricePin = (d: Pick<Door, 'type' | 'amount'>, t: T) =>
  d.type === 'premium' ? t('{n} mln', { n: dec(d.amount) }) : d.amount < 1e6 ? t('+{n} ming', { n: fmt(d.amount / 1000) }) : t('+{n} mln', { n: dec(d.amount) });


/** Mocha (premium) / caramel (job) flat block. */
export function Grad({ dark, color, style, children }: { dark: boolean; color?: string; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return <View style={[{ overflow: 'hidden', backgroundColor: color ?? G.card(dark) }, style]}>{children}</View>;
}

/** Day ring of a door in the right colours for its card. */
export function Ring({ d, size = 34, stroke = 4, children }: { d: Door; size?: number; stroke?: number; children?: ReactNode }) {
  const dark = d.type === 'premium';
  const s = span(d);
  return (
    <DayRing from={s.from} to={s.to} size={size} stroke={stroke} color={dark ? P.latte : P.coffee} track={dark ? 'rgba(247,242,234,.16)' : 'rgba(46,33,26,.14)'}>
      {children}
    </DayRing>
  );
}

/** Save heart; pops when it fills. */
export function Heart({ doorId, size = 36, dark, style }: { doorId: string; size?: number; dark?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  const [on, toggle] = useSaveToggle(doorId);
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.get() }] }));
  return (
    <Pressable
      accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={t(on ? 'Saqlanganlardan olib tashlash' : 'Saqlash')}
      hitSlop={6}
      onPress={() => { tap(); if (!on) s.set(withSequence(withTiming(1.25, { duration: 120 }), withTiming(1, { duration: 160 }))); toggle(); }}
      style={[{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: dark ? 'rgba(247,242,234,.12)' : 'rgba(255,255,255,.6)' }, style]}
    >
      <Animated.View style={a}>
        <HeartIcon size={Math.round(size * 0.45)} color={on ? P.terra : dark ? P.onDark : P.ink} fill={on ? P.terra : 'transparent'} strokeWidth={1.9} />
      </Animated.View>
    </Pressable>
  );
}

/** Text with the part that matches `q` on a latte ground. */
export function Hit({ text, q, style }: { text: string; q: string; style?: StyleProp<TextStyle> }) {
  const i = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (i < 0) return <Text style={style}>{text}</Text>;
  return (
    <Text style={style}>
      {text.slice(0, i)}
      <Text style={{ backgroundColor: P.latte, color: P.ink }}>{text.slice(i, i + q.length)}</Text>
      {text.slice(i + q.length)}
    </Text>
  );
}
export const has = (text: string, q: string) => !!q && text.toLowerCase().includes(q.toLowerCase());

export function Kicker({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text numberOfLines={1} style={[{ fontFamily: TF.bodyBold, fontSize: 12, letterSpacing: 0.2, color: P.meta }, style]}>{children}</Text>;
}

/** Filter count bubble on a round button. */
export function Count({ n }: { n: number }) {
  if (!n) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: -3, right: -3, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: P.terra, borderWidth: 2, borderColor: P.bone }}>
      <Text style={{ fontFamily: TF.bodyBold, fontSize: 9, color: P.white }}>{n}</Text>
    </View>
  );
}
