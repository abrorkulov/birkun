/** What to take on the day: the bag fills up as things are ticked. Kept on this phone per ticket. */
import { useEffect } from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { Tap } from '@/components/v3';
import { usePremium } from '@/components/v3/premium/helpers';
import { useT } from '@/i18n';
import { useStill } from '@/lib/motion';
import type { Ticket } from '@/lib/types';
import { P, TF } from '@/theme/v3';

const NONE: number[] = [];

/** Things for this day. A dress code the door provides ("… beriladi") is nothing to pack. */
export function packList(tk: Ticket, t: (s: string) => string) {
  const dress = tk.door.dress && !/beriladi$/i.test(tk.door.dress) ? t(tk.door.dress) : t('Qulay, yopiq poyabzal');
  return [t('Pasport'), dress, t('Suv va yengil tamaddi')];
}

export function Packing({ tk, title, style }: { tk: Ticket; /** small line above, when the day is not clear from the screen */ title?: string; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  const still = useStill();
  const done = usePremium((s) => s.packed[tk.id]) ?? NONE;
  const toggle = usePremium((s) => s.togglePacked);
  const items = packList(tk, t);
  const n = items.filter((_, i) => done.includes(i)).length;
  const full = n === items.length;
  const level = useSharedValue(n / items.length);
  const hop = useSharedValue(0);
  useEffect(() => {
    level.set(still ? n / items.length : withSpring(n / items.length, { damping: 12, stiffness: 120 }));
    if (full && !still) hop.set(withSequence(withTiming(-9, { duration: 140 }), withSpring(0, { damping: 6, stiffness: 240 })));
  }, [n, full, items.length, still, level, hop]);
  const fill = useAnimatedStyle(() => ({ height: Math.max(0, level.get()) * 52 }));
  const bag = useAnimatedStyle(() => ({ transform: [{ translateY: hop.get() }] }));
  return (
    <View style={[{ borderRadius: 26, padding: 18, backgroundColor: '#DDBE96' }, style]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ flex: 1 }}>
          {!!title && <Text numberOfLines={1} style={{ fontFamily: TF.bodyMed, fontSize: 13, color: '#5B3B22' }}>{title}</Text>}
          <Text style={{ fontFamily: TF.display, fontSize: 22, lineHeight: 27, letterSpacing: -0.6, color: P.ink }}>{full ? t('Hammasi joyida') : t('Nimani olish kerak')}</Text>
        </View>
        <Animated.View style={[{ width: 62, height: 74 }, bag]}>
          <View style={{ position: 'absolute', left: 5, bottom: 4, width: 52, height: 52, borderRadius: 8, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: '#EBD5B3' }}>
            <Animated.View style={[{ backgroundColor: '#B5643C' }, fill]} />
          </View>
          <Svg width={62} height={74} viewBox="0 0 62 74" style={{ position: 'absolute' }}>
            <Path d="M4 20H58L55 66A6 6 0 0 1 49 71H13A6 6 0 0 1 7 66Z" stroke={P.ink} strokeWidth={3} fill="none" strokeLinejoin="round" />
            <Path d="M19 30V15A12 12 0 0 1 43 15V30" stroke={P.ink} strokeWidth={3} fill="none" strokeLinecap="round" />
          </Svg>
        </Animated.View>
      </View>
      <View style={{ marginTop: 8 }}>
        {items.map((it, i) => {
          const on = done.includes(i);
          return (
            <Tap key={it} onPress={() => toggle(tk.id, i)} label={it} role="checkbox" selected={on} scale={0.99} style={{ minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? P.ink : 'transparent', borderWidth: on ? 0 : 2, borderColor: '#8C6A45' }}>
                {on && <Icon name="check" size={15} color="#EFA94A" />}
              </View>
              <Text style={{ flex: 1, fontFamily: TF.bodyMed, fontSize: 15, lineHeight: 20, color: P.ink, opacity: on ? 0.6 : 1 }}>{it}</Text>
            </Tap>
          );
        })}
      </View>
    </View>
  );
}
