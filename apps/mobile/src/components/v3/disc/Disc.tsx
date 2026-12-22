/** The drawn object of a profession, and the cards built around it. */
import { useState, type ReactNode } from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { FitText, IconBtn, Tap } from '@/components/v3';
import { doorWords, fitSize } from '@/components/v3/auth/words';
import { useT } from '@/i18n';
import type { Door } from '@/lib/types';
import { TF } from '@/theme/v3';
import { tap } from '@/lib/haptics';
import { discOf, GROUND } from './art';
import { Disc } from './Drawing';
import { heroSpot, useOpenDoor } from './Flight';

export { Disc };

/** Small round picture of a door for list rows. */
export function Thumb({ door, size = 48, style }: { door: Pick<Door, 'icon'>; size?: number; style?: StyleProp<ViewStyle> }) {
  const kind = discOf(door.icon);
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: GROUND[kind].bg }, style]}>
      <Disc kind={kind} size={size} />
    </View>
  );
}

/** Tall card. `x` is the carousel position in cards: the disc rolls as the card slides past place `i`. `live` keeps the drawing moving (the front card only). */
export function Poster({ door, width, height, x, i = 0, live }: { door: Door; width: number; height: number; x?: SharedValue<number>; i?: number; live?: boolean }) {
  const t = useT();
  const kind = discOf(door.icon);
  const g = GROUND[kind];
  const w = doorWords(door, t);
  const D = Math.min(width * 1.02, height - 128);
  const roll = useAnimatedStyle(() => ({ transform: [{ rotate: `${x ? (i - x.get()) * 120 : 0}deg` }] }));
  const { ref, open } = useOpenDoor(door, { x: width - D * 0.83, y: -D * 0.12, size: D });
  return (
    <View ref={ref} collapsable={false}>
    <Tap onPress={open} label={`${w.big}, ${w.small}, ${w.when}, ${w.price}`} scale={0.985} style={{ width, height, borderRadius: 28, overflow: 'hidden', backgroundColor: g.bg }}>
      <Animated.View style={[{ position: 'absolute', right: -D * 0.17, top: -D * 0.12, width: D, height: D }, roll]}><Disc kind={kind} size={D} live={live ? 'loop' : undefined} /></Animated.View>
      <View style={{ position: 'absolute', left: 22, right: 22, bottom: 20 }}>
        <FitText style={{ fontFamily: TF.display, fontSize: 54, lineHeight: 58, letterSpacing: -2.2, color: g.ink }}>{w.big}</FitText>
        <Text numberOfLines={1} style={{ fontFamily: TF.bodyMed, fontSize: 17, lineHeight: 23, color: g.soft }}>{w.small}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, marginTop: 14 }}>
          <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: TF.bodyMed, fontSize: 14, color: g.ink }}>{w.when}</Text>
          <Text numberOfLines={1} style={{ fontFamily: TF.displaySemi, fontSize: 18, letterSpacing: -0.3, color: g.ink }}>{w.price}</Text>
        </View>
      </View>
    </Tap>
    </View>
  );
}

/** Small poster for side-scrolling rows. */
export function Mini({ door, note, width = 148, height = 196 }: { door: Door; note?: string; width?: number; height?: number }) {
  const t = useT();
  const kind = discOf(door.icon);
  const g = GROUND[kind];
  const w = doorWords(door, t);
  const D = width * 0.98;
  const { ref, open } = useOpenDoor(door, { x: width - D * 0.78, y: -D * 0.16, size: D });
  return (
    <View ref={ref} collapsable={false}>
      <Tap onPress={open} label={`${w.big}, ${w.small}, ${w.price}`} scale={0.97} style={{ width, height, borderRadius: 24, overflow: 'hidden', backgroundColor: g.bg, justifyContent: 'flex-end', padding: 14 }}>
        <View style={{ position: 'absolute', right: -D * 0.22, top: -D * 0.16 }}><Disc kind={kind} size={D} /></View>
        <Text numberOfLines={1} style={{ fontFamily: TF.display, fontSize: fitSize(w.big, width - 28, 23, -0.7), letterSpacing: -0.7, color: g.ink }}>{w.big}</Text>
        {!!note && <Text numberOfLines={1} style={{ fontFamily: TF.bodyMed, fontSize: 12, lineHeight: 17, color: g.soft }}>{note}</Text>}
        <Text numberOfLines={1} style={{ marginTop: 3, fontFamily: TF.bodySemi, fontSize: 13, color: g.ink }}>{w.price}</Text>
      </Tap>
    </View>
  );
}

/** Wide card: words on the left, the disc running off the right edge. `on` draws a selection ring. */
export function Strip({ door, height = 112, note, on, role, onPress, width }: {
  door: Door; height?: number; note?: string; on?: boolean; role?: 'radio' | 'button'; /** opens the door when left out */ onPress?: () => void; width: number;
}) {
  const t = useT();
  const kind = discOf(door.icon);
  const g = GROUND[kind];
  const w = doorWords(door, t);
  const D = Math.min(height * 1.4, width * 0.56);
  const text = width - D * 0.8 - 30;
  const { ref, open } = useOpenDoor(door, { x: width - D * 0.8, y: (height - D) / 2, size: D });
  return (
    <View ref={ref} collapsable={false}>
    <Tap onPress={onPress ?? open} role={role} selected={on} label={`${w.big}, ${w.small}, ${w.when}, ${w.price}`} scale={0.985}
      style={{ borderRadius: 26, borderWidth: on === undefined ? 0 : 3, borderColor: on ? '#2B1A12' : 'transparent', padding: on === undefined ? 0 : 3 }}>
      <View style={{ height, borderRadius: on === undefined ? 24 : 20, overflow: 'hidden', backgroundColor: g.bg, justifyContent: 'center', paddingLeft: 20 }}>
        <View style={{ position: 'absolute', right: -D * 0.2, top: (height - D) / 2 }}><Disc kind={kind} size={D} /></View>
        <View style={{ width: text, gap: 2 }}>
          {!!note && <Text numberOfLines={2} style={{ fontFamily: TF.bodyMed, fontSize: 13, lineHeight: 18, color: g.soft, marginBottom: 4 }}>{note}</Text>}
          <Text numberOfLines={1} style={{ fontFamily: TF.display, fontSize: fitSize(w.big, text, height > 140 ? 38 : 28, -1), letterSpacing: -1, color: g.ink }}>{w.big}</Text>
          <Text numberOfLines={height > 140 ? 2 : 1} style={{ fontFamily: TF.bodyMed, fontSize: 14, lineHeight: 19, color: g.soft }}>{w.small}</Text>
          <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 14, color: g.ink, marginTop: 6 }}>{w.price}</Text>
        </View>
      </View>
    </Tap>
    </View>
  );
}

/** Top of a door page: the disc behind the buttons, then the words. The page's sheet overlaps the last 24px. Tapping the disc plays its scene again. */
export function DoorHero({ door, big, small, line, top, width, onBack, actions, children }: {
  door: Pick<Door, 'icon'>; big: string; small?: string; line: string; top: number; width: number; onBack: () => void; actions: ReactNode; children?: ReactNode;
}) {
  const t = useT();
  const kind = discOf(door.icon);
  const g = GROUND[kind];
  const { size: D, x, y } = heroSpot(width, top, !!children);
  const [take, setTake] = useState(0);
  return (
    <View style={{ backgroundColor: g.bg, overflow: 'hidden', paddingTop: y + D * 0.96, paddingBottom: 46, paddingHorizontal: 22 }}>
      <Pressable accessible={false} onPress={() => { tap(); setTake(take + 1); }} style={{ position: 'absolute', left: x, top: y, width: D, height: D }}>
        <Disc key={take} kind={kind} size={D} live={take ? 'full' : 'loop'} />
      </Pressable>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, top, gap: 6 }}>
        {children}
        <View pointerEvents="box-none" style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <IconBtn icon="arrow-left" label={t('Orqaga')} onPress={onBack} />
          <View style={{ flexDirection: 'row', gap: 8 }}>{actions}</View>
        </View>
      </View>
      <FitText accessibilityRole="header" style={{ fontFamily: TF.display, fontSize: 62, lineHeight: 66, letterSpacing: -2.8, color: g.ink }}>{big}</FitText>
      {!!small && <Text numberOfLines={2} style={{ fontFamily: TF.bodyMed, fontSize: 19, lineHeight: 25, color: g.soft }}>{small}</Text>}
      <Text numberOfLines={2} style={{ marginTop: 12, fontFamily: TF.bodySemi, fontSize: 14, lineHeight: 20, color: g.ink }}>{line}</Text>
    </View>
  );
}
