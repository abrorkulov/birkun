/** "Let the day choose": the drawn wheels roll past and one of them stops. */
import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from '@/components/Icon';
import { FitText, Tap } from '@/components/v3';
import { dayText } from '@/components/v3/auth/words';
import { discOf } from '@/components/v3/disc/art';
import { Disc } from '@/components/v3/disc/Drawing';
import { useOpenDoor } from '@/components/v3/disc/Flight';
import { doorWords, PAD } from '@/components/v3/discover/parts';
import { useT } from '@/i18n';
import { knock, tap } from '@/lib/haptics';
import { useStill } from '@/lib/motion';
import type { Door } from '@/lib/types';
import { P, TF } from '@/theme/v3';

const D = 124;
const STEP = 144;
const ROLLS = 11; // wheels that pass before the last one
const BG = '#D9A066';
const INK = '#2B1A12';

/** A row that starts on `now` and ends on `win`. */
function rowOf(doors: Door[], now: Door, win: Door) {
  const any = () => doors[Math.floor(Math.random() * doors.length)];
  return [any(), now, ...Array.from({ length: ROLLS - 1 }, any), win, any()];
}

export function Spin({ doors, width: W }: { doors: Door[]; width: number }) {
  const t = useT();
  const still = useStill();
  const w = W - PAD * 2;
  const open = useMemo(() => doors.filter((d) => d.active !== false && (d.type === 'premium' || d.free > 0)), [doors]);
  const [round, setRound] = useState(0);
  const [row, setRow] = useState<Door[] | null>(null);
  const [won, setWon] = useState<Door | null>(null);
  const [busy, setBusy] = useState(false);
  if (open.length < 3) return null;

  const rest = row ?? [open[open.length - 1], open[0], open[1]];
  const spin = () => {
    if (busy) return;
    const now = won ?? rest[1];
    const pool = open.filter((d) => d.id !== now.id);
    const win = pool[Math.floor(Math.random() * pool.length)];
    if (still) { setRow([now, win, open[0]]); setWon(win); return; }
    setWon(null);
    setBusy(true);
    setRow(rowOf(open, now, win));
    setRound(round + 1);
  };
  const stop = () => { knock(); setBusy(false); setWon(rest[ROLLS + 1] ?? null); };

  return (
    <View style={{ marginHorizontal: PAD, borderRadius: 28, overflow: 'hidden', backgroundColor: BG }}>
      <View style={{ paddingTop: 20, paddingHorizontal: 20 }}>
        <Text accessibilityRole="header" style={{ fontFamily: TF.display, fontSize: 26, lineHeight: 30, letterSpacing: -0.8, color: INK }}>{t('Tanlay olmayapsizmi?')}</Text>
        <Text style={{ marginTop: 4, fontFamily: TF.bodyMed, fontSize: 14, lineHeight: 20, color: '#5E3A1C' }}>{t('Aylantiring — kun oʻzi tanlasin')}</Text>
      </View>
      <View style={{ height: D + 34, marginTop: 8 }}>
        <Reel key={round} row={rest} run={round > 0 && busy} width={w} onStop={stop} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 12, height: 3, backgroundColor: INK }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: w / 2 - 7, bottom: 2, width: 0, height: 0, borderLeftWidth: 7, borderRightWidth: 7, borderBottomWidth: 9, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: INK }} />
      </View>
      <View style={{ minHeight: 84, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 18, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          {won ? <Result key={won.id} door={won} /> : <Text style={{ fontFamily: TF.bodyMed, fontSize: 14, lineHeight: 19, color: '#5E3A1C' }}>{busy ? t('Aylanyapti…') : t('{n} ta ochiq eshik ichidan', { n: open.length })}</Text>}
        </View>
        <Tap onPress={spin} disabled={busy} label={won ? t('Yana aylantirish') : t('Aylantirish')} style={{ height: 52, borderRadius: 26, paddingHorizontal: won ? 0 : 22, width: won ? 52 : undefined, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: won ? '#EBC28F' : INK, opacity: busy ? 0.45 : 1 }}>
          <Icon name="rotate-ccw" size={18} color={won ? INK : '#FBF3E6'} />
          {!won && <Text style={{ fontFamily: TF.bodySemi, fontSize: 15, color: '#FBF3E6' }}>{t('Aylantirish')}</Text>}
        </Tap>
        {won && <Open door={won} />}
      </View>
    </View>
  );
}

function Result({ door }: { door: Door }) {
  const t = useT();
  const x = doorWords(door, t);
  return (
    <Animated.View entering={FadeIn.duration(260)}>
      <FitText style={{ fontFamily: TF.display, fontSize: 28, lineHeight: 32, letterSpacing: -1, color: INK }}>{x.big}</FitText>
      <Text numberOfLines={1} style={{ fontFamily: TF.bodyMed, fontSize: 13, color: '#5E3A1C' }}>{dayText(door.dateLabel, t)}</Text>
    </Animated.View>
  );
}

function Open({ door }: { door: Door }) {
  const t = useT();
  const { ref, open } = useOpenDoor(door, { x: 0, y: -D, size: D });
  return (
    <View ref={ref} collapsable={false}>
      <Tap onPress={open} label={t('Ochish')} style={{ height: 52, borderRadius: 26, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: INK }}>
        <Text style={{ fontFamily: TF.bodySemi, fontSize: 15, color: P.onDark }}>{t('Ochish')}</Text>
      </Tap>
    </View>
  );
}

function Reel({ row, run, width, onStop }: { row: Door[]; run: boolean; width: number; onStop: () => void }) {
  const pos = useSharedValue(1);
  const [stop] = useState(() => onStop); // the callback of this round
  useEffect(() => {
    if (run) pos.set(withTiming(ROLLS + 1, { duration: 3200, easing: Easing.bezier(0.2, 0.7, 0.12, 1) }, (ok) => { if (ok) scheduleOnRN(stop); }));
  }, [run, pos, stop]);
  useAnimatedReaction(() => Math.round(pos.get()), (a, b) => { if (b !== null && a !== b) scheduleOnRN(tap); });
  return <>{row.map((d, i) => <Wheel key={i} door={d} i={i} pos={pos} width={width} />)}</>;
}

function Wheel({ door, i, pos, width }: { door: Door; i: number; pos: SharedValue<number>; width: number }) {
  const st = useAnimatedStyle(() => {
    const x = (i - pos.get()) * STEP;
    return { transform: [{ translateX: width / 2 - D / 2 + x }, { rotate: `${(x * 360) / (Math.PI * D)}deg` }] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, bottom: 15, width: D, height: D }, st]}><Disc kind={discOf(door.icon)} size={D} /></Animated.View>;
}
