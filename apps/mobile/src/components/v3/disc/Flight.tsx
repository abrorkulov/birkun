/** Opening a door: its ground grows out of the tapped card and the disc rolls to its place on the door page. */
import { useEffect, useRef } from 'react';
import { View, type ViewInstance } from 'react-native';
import { router } from 'expo-router';
import { create } from 'zustand';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useStill } from '@/lib/motion';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFrame } from '@/lib/frame';
import type { Door } from '@/lib/types';
import { P } from '@/theme/v3';
import { discOf, GROUND, type DiscKind } from './art';
import { Disc } from './Drawing';

type Box = { x: number; y: number; w: number; h: number };
type Flight = { id: number; kind: DiscKind; job: boolean; card: Box; disc: { x: number; y: number; size: number } };
const useFlight = create<{ now: Flight | null }>(() => ({ now: null }));

const MS = 480;
const FADE = 200;

/** Where the disc stands on a door page. DoorHero draws it with these numbers and the flight lands on them. */
export function heroSpot(width: number, top: number, bars: boolean) {
  const size = Math.min(width * 0.86, 370);
  return { size, x: width - size * 0.84, y: top + (bars ? 22 : -14) }; // below the story bars when there are some
}
/** Top of the hero's button row, the same on both kinds of door pages. */
export const heroTop = (job: boolean, inset: number) => (job ? inset + 8 : Math.max(inset, 14) - 7);

/** Put `ref` on a plain View around the card; `disc` is the drawing's place inside it. */
export function useOpenDoor(door: Pick<Door, 'id' | 'icon' | 'type'>, disc: { x: number; y: number; size: number }) {
  const ref = useRef<ViewInstance>(null);
  const still = useStill();
  const open = () => {
    const job = door.type === 'job';
    const go = () => router.push(job ? `/job/${door.id}` : `/exp/${door.id}`);
    if (still || !ref.current) { go(); return; }
    ref.current.measureInWindow((x, y, w, h) => {
      if (w) useFlight.setState({ now: { id: Date.now(), kind: discOf(door.icon), job, card: { x, y, w, h }, disc: { x: x + disc.x, y: y + disc.y, size: disc.size } } });
      go();
    });
  };
  return { ref, open };
}

/** Mounted once above the navigator. */
export function FlightLayer() {
  const now = useFlight((s) => s.now);
  return now ? <Flying key={now.id} f={now} /> : null;
}

function Flying({ f }: { f: Flight }) {
  const { width: W } = useFrame();
  const ins = useSafeAreaInsets();
  const box = useRef<ViewInstance>(null);
  const base = useSharedValue<{ x: number; y: number } | null>(null); // the app's own corner in the window (not 0,0 in the web frame)
  const p = useSharedValue(0);
  const out = useSharedValue(1);
  const to = heroSpot(W, heroTop(f.job, ins.top), !f.job);
  const landH = to.y + to.size + 150;

  useEffect(() => {
    const done = () => { if (useFlight.getState().now?.id === f.id) useFlight.setState({ now: null }); };
    box.current?.measureInWindow((x, y) => {
      base.set({ x, y });
      p.set(withTiming(1, { duration: MS, easing: Easing.bezier(0.3, 0, 0.1, 1) }));
      out.set(withDelay(MS + 40, withTiming(0, { duration: FADE }, () => { scheduleOnRN(done); })));
    });
    const safety = setTimeout(done, 1500); // never leave a cover on the screen
    return () => clearTimeout(safety);
  }, [f.id, base, p, out]);

  const ground = useAnimatedStyle(() => {
    const b = base.get();
    const k = p.get();
    const mix = (a: number, z: number) => a + (z - a) * k;
    return {
      opacity: b ? out.get() : 0,
      left: mix(f.card.x - (b?.x ?? 0), 0), top: mix(f.card.y - (b?.y ?? 0), 0), width: mix(f.card.w, W), height: mix(f.card.h, landH),
      borderRadius: mix(28, 0),
    };
  });
  const disc = useAnimatedStyle(() => {
    const b = base.get();
    const k = p.get();
    const x0 = f.disc.x - (b?.x ?? 0) + (f.disc.size - to.size) / 2;
    const y0 = f.disc.y - (b?.y ?? 0) + (f.disc.size - to.size) / 2;
    const s0 = f.disc.size / to.size;
    return {
      opacity: b ? out.get() : 0,
      transform: [
        { translateX: x0 + (to.x - x0) * k }, { translateY: y0 + (to.y - y0) * k },
        { rotate: `${(k - 1) * 360}deg` }, { scale: s0 + (1 - s0) * k },
      ],
    };
  });
  // plain paper behind the flying card, so the new page is not seen half-built under it
  const paper = useAnimatedStyle(() => ({ opacity: base.get() ? Math.min(1, p.get() * 5) * out.get() : 0 }));
  return (
    <View ref={box} collapsable={false} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden' }}>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: P.bone }, paper]} />
      <Animated.View style={[{ position: 'absolute', backgroundColor: GROUND[f.kind].bg }, ground]} />
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: to.size, height: to.size }, disc]}><Disc kind={f.kind} size={to.size} /></Animated.View>
    </View>
  );
}
