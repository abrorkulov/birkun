import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Radial } from './Gradients';
import { AMBER, F, type DoorTheme } from '@/theme';

/**
 * The signature BirKun door: warm light behind, a wooden leaf that swings
 * open in 3D (perspective + rotateY around the left hinge) when `open`.
 * Arched top = Premium, square = Job day (pass `radius={0}`).
 */
export function Door({
  open, theme = AMBER, width, height, radius, roman, romanSize = 13, knobTop, angle = 60, perspective = 300,
  onPress, style, showKnob = true, inset = 4,
}: {
  open: boolean;
  theme?: DoorTheme;
  width: number | `${number}%`;
  height: number;
  /** top corner radius; 0 for square job doors */
  radius: number;
  roman?: string;
  romanSize?: number;
  knobTop?: number;
  angle?: number;
  perspective?: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  showKnob?: boolean;
  inset?: number;
}) {
  const p = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    p.value = withTiming(open ? 1 : 0, { duration: 500, easing: Easing.out(Easing.cubic) });
  }, [open, p]);

  const leaf = useAnimatedStyle(() => ({
    transform: [{ perspective }, { rotateY: `${-angle * p.value}deg` }],
  }));
  const glow = useAnimatedStyle(() => ({ opacity: p.value }));

  const r = { borderTopLeftRadius: radius, borderTopRightRadius: radius };
  const ri = { borderTopLeftRadius: Math.max(0, radius - inset), borderTopRightRadius: Math.max(0, radius - inset) };

  const body = (
    <View style={[{ width, height }, r, style]}>
      {/* glow halo */}
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, r, { boxShadow: `0 0 40px ${theme.glow}` }, glow]}
      />
      {/* light behind the leaf */}
      <View style={[StyleSheet.absoluteFill, r, { overflow: 'hidden', boxShadow: `0 0 0 1px ${theme.ring}` }]}>
        <Radial cx={0.5} cy={0.7} rx={0.7} ry={0.6} stops={[[theme.light[0], 0], [theme.light[1], 0.6], [theme.light[2], 1]]} />
      </View>
      {/* wooden leaf */}
      <Animated.View style={[StyleSheet.absoluteFill, r, { transformOrigin: 'left center', overflow: 'hidden' }, leaf]}>
        <LinearGradient
          colors={theme.leaf}
          locations={[0, 0.5, 1]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[StyleSheet.absoluteFill, r, { borderWidth: inset, borderColor: '#1e150e', borderBottomWidth: 0 }]}
        />
        <View style={[{ position: 'absolute', left: inset, right: inset, top: inset, bottom: 0, borderWidth: 1, borderBottomWidth: 0, borderColor: theme.ring }, ri]} />
        {showKnob && (
          <View style={{ position: 'absolute', right: 9, top: knobTop ?? height * 0.56, width: 5, height: 5, borderRadius: 3, backgroundColor: theme.knob }} />
        )}
      </Animated.View>
    </View>
  );

  return (
    <Pressable onPress={onPress} disabled={!onPress} style={{ alignItems: 'center', gap: 10, flex: typeof width === 'string' ? 1 : undefined }}>
      {roman !== undefined && (
        <Text style={{ fontFamily: F.roman, fontSize: romanSize, color: open ? theme.numOn : '#7d6c58' }}>{roman}</Text>
      )}
      {body}
    </Pressable>
  );
}
