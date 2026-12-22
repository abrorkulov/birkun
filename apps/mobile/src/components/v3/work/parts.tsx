import { type ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, G as SvgG, Line, RadialGradient, Rect, Stop } from 'react-native-svg';
import { hours, Tap } from '@/components/v3';
import { G, P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import type { Door, Ticket } from '@/lib/types';
import { bigWord, shiftWindow, smallWord, split, uzDay, uzParts, WD } from './helpers';

/** Absolute gradient fill (160°, the canvas' card angle). */
export const Fill = ({ colors }: { colors: readonly [string, string, ...string[]] }) => (
  <LinearGradient pointerEvents="none" colors={colors} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
);

/** Radial glow on a solid ground. */
export const Glow = ({ color = '#5A3E2C', ground = P.mocha3, cy = '38%' }: { color?: string; ground?: string; cy?: string }) => (
  <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: ground }]}>
    <Svg width="100%" height="100%">
      <Defs>
        <RadialGradient id="shiftGlow" cx="50%" cy={cy} rx="75%" ry="42%">
          <Stop offset="0" stopColor={color} stopOpacity={0.75} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#shiftGlow)" />
    </Svg>
  </View>
);

export function Dash({ color, vertical, style }: { color: string; vertical?: boolean; style?: StyleProp<ViewStyle> }) {
  // a clipped dashed border: a single-sided dashed border is unreliable on Android
  return (
    <View style={[vertical ? { width: 1.5, overflow: 'hidden' } : { height: 1.5, overflow: 'hidden' }, style]}>
      <View style={vertical
        ? { width: 4, height: '100%', borderWidth: 1.5, borderStyle: 'dashed', borderColor: color }
        : { height: 4, width: '100%', borderWidth: 1.5, borderStyle: 'dashed', borderColor: color }} />
    </View>
  );
}

/** Active ticket: caramel (job) or mocha (premium) pass with a tear-off countdown stub. */
export function PassCard({ tk, now, onPress }: { tk: Ticket; now: number; onPress: () => void }) {
  const t = useT();
  const d = tk.door;
  const dark = tk.kind === 'premium';
  const ink = dark ? P.onDark : P.ink;
  const acc = dark ? P.latte : P.walnut;
  const w = shiftWindow(d, { dateLabel: tk.dateLabel }, new Date(now));
  const left = w ? split(+w.start - now) : null;
  const live = !!w && now >= +w.start && now < +w.end;
  const over = !!w && now >= +w.end;
  const days = left ? left.d : 0;
  const when = [tk.dateLabel || d.dateLabel, tk.time || d.startTime, d.city].filter(Boolean).join(' · ');
  return (
    <Tap onPress={onPress} label={`${d.title}, ${when}`} scale={0.98} style={{ borderRadius: 26, boxShadow: '0 18px 30px -20px rgba(46,33,26,.6)' }}>
      <View style={{ height: 140, borderRadius: 26, overflow: 'hidden', flexDirection: 'row' }}>
        <Fill colors={G.card(dark)} />
        <View style={{ flex: 1, paddingLeft: 18, paddingRight: 10, paddingVertical: 16, justifyContent: 'space-between' }}>
          <Text numberOfLines={1} style={{ fontFamily: TF.bodyBold, fontSize: 11, letterSpacing: 0.9, color: acc }}>{dark ? 'PREMIUM' : t('ISH KUNI')} · {d.prof}</Text>
          <View>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: TF.display, fontSize: 34, lineHeight: 38, letterSpacing: -1.4, color: ink }}>{bigWord(d)}</Text>
            <Text numberOfLines={1} style={{ fontFamily: TF.accent, fontSize: 16, lineHeight: 20, color: acc }}>{smallWord(d)}</Text>
          </View>
          <Text numberOfLines={1} style={{ fontFamily: TF.mono, fontSize: 12, color: dark ? P.onDark2 : '#4E3D31' }}>{when}</Text>
        </View>
        <Dash vertical color={dark ? 'rgba(247,242,234,.28)' : 'rgba(46,33,26,.3)'} style={{ marginVertical: 16 }} />
        <View style={{ width: 100, alignItems: 'center', justifyContent: 'center' }}>
          {live || over || !left ? (
            <Text style={{ fontFamily: TF.display, fontSize: 17, lineHeight: 21, textAlign: 'center', color: ink, paddingHorizontal: 8 }}>
              {live ? t('Hozir') : over ? t('Tasdiq kutilmoqda') : tk.time}
            </Text>
          ) : (<>
            <Text style={{ fontFamily: TF.body, fontSize: 12, color: dark ? P.onDark2 : P.walnut }}>{t('qoldi')}</Text>
            <Text style={{ fontFamily: TF.display, fontSize: 30, lineHeight: 34, color: ink }}>{days || left.h || left.m}</Text>
            <Text style={{ fontFamily: TF.bodyBold, fontSize: 12, color: ink }}>{days ? t('kun') : left.h ? t('soat') : t('daqiqa')}</Text>
            {(days > 0 || left.h > 0) && (
              <View style={{ marginTop: 8, paddingHorizontal: 9, height: 26, justifyContent: 'center', borderRadius: 13, backgroundColor: dark ? 'rgba(247,242,234,.14)' : 'rgba(255,255,255,.4)' }}>
                <Text style={{ fontFamily: TF.monoMed, fontSize: 11, color: ink }}>{days ? t('+{n} soat', { n: left.h }) : t('+{n} daq', { n: left.m })}</Text>
              </View>
            )}
          </>)}
        </View>
        {/* punched notches on the tear line */}
        {[{ top: -12 }, { bottom: -12 }].map((s, i) => (
          <View key={i} style={{ position: 'absolute', right: 89, width: 24, height: 24, borderRadius: 12, backgroundColor: P.bone, ...s }} />
        ))}
      </View>
    </Tap>
  );
}

/** "Keyingi 10 kun": the next ten days with the user's job (caramel) and premium (ink) days marked. */
export function WeekStrip({ tickets, now, onOpen }: { tickets: Ticket[]; now: number; onOpen: (tk: Ticket) => void }) {
  const t = useT();
  const first = uzDay(now);
  const byDay = new Map<number, Ticket>();
  for (const tk of tickets) {
    const w = shiftWindow(tk.door, tk, new Date(now));
    if (w && !byDay.has(uzDay(w.start))) byDay.set(uzDay(w.start), tk);
  }
  return (
    <View style={{ backgroundColor: P.white, borderRadius: 24, paddingTop: 14, paddingBottom: 12, paddingHorizontal: 10, gap: 10, boxShadow: `0 1px 0 ${P.hairline}` }}>
      <View style={{ paddingHorizontal: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
        <Text style={{ fontFamily: TF.displaySemi, fontSize: 15, color: P.ink }}>{t('Keyingi 10 kun')}</Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {([[P.caramelB, t('Ish kuni')], [P.ink, 'Premium']] as const).map(([c, l]) => (
            <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c }} />
              <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.ink2 }}>{l}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {Array.from({ length: 10 }, (_, i) => {
          const day = first + i;
          const p = uzParts(day * 864e5);
          const tk = byDay.get(day);
          const dark = tk?.kind === 'premium';
          const fg = dark ? P.onDark : P.ink;
          const cell = (
            <View style={{ height: 62, borderRadius: 16, overflow: 'hidden', alignItems: 'center', paddingTop: 9, gap: 3, borderWidth: i === 0 ? 1.5 : 0, borderColor: P.ink }}>
              {tk && <Fill colors={dark ? [P.ink, P.ink] : G.job} />}
              <Text style={{ fontFamily: TF.bodyMed, fontSize: 10, color: tk ? fg : P.meta }}>{t(WD[p.wd])}</Text>
              <Text style={{ fontFamily: TF.display, fontSize: 15, lineHeight: 19, color: fg }}>{p.d}</Text>
              {tk && <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 1, backgroundColor: dark ? P.latte : P.ink }} />}
            </View>
          );
          return tk
            ? <Tap key={day} onPress={() => onOpen(tk)} label={`${p.d} · ${tk.door.title}`} style={{ flex: 1 }}>{cell}</Tap>
            : <View key={day} style={{ flex: 1 }}>{cell}</View>;
        })}
      </View>
    </View>
  );
}

const SEG = ['#C8A27C', P.coffee, '#B98A62', P.ink];

/** The day plan drawn on a 24-hour track, with a legend. */
export function PlanTrack({ d }: { d: Door }) {
  const t = useT();
  const end = hours(d.endTime) <= hours(d.startTime) ? 24 : hours(d.endTime);
  const seg = d.plan.map((p, i) => {
    const from = hours(p.t);
    const to = i + 1 < d.plan.length ? hours(d.plan[i + 1].t) : end;
    return { from, to: Math.max(from + 0.5, to), color: SEG[i % SEG.length] };
  });
  return (
    <View style={{ backgroundColor: P.white, borderRadius: 24, padding: 16, gap: 12, boxShadow: `0 1px 0 ${P.hairline}` }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontFamily: TF.displaySemi, fontSize: 15, color: P.ink }}>{t('Smena chizigʻi')}</Text>
        <Text style={{ fontFamily: TF.mono, fontSize: 11, color: P.meta }}>00 · 06 · 12 · 18 · 24</Text>
      </View>
      <View style={{ height: 34, borderRadius: 10, backgroundColor: P.linen, overflow: 'hidden' }}>
        {[25, 50, 75].map((x) => <View key={x} style={{ position: 'absolute', left: `${x}%`, top: 0, bottom: 0, width: 1, backgroundColor: P.line }} />)}
        {seg.map((s, i) => (
          <View key={i} style={{ position: 'absolute', top: 4, bottom: 4, left: `${(s.from / 24) * 100}%`, width: `${((s.to - s.from) / 24) * 100}%`, paddingRight: 2 }}>
            <View style={{ flex: 1, borderRadius: 6, backgroundColor: s.color }} />
          </View>
        ))}
      </View>
      <View style={{ gap: 9 }}>
        {d.plan.map((p, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: SEG[i % SEG.length] }} />
            <Text style={{ width: 42, fontFamily: TF.mono, fontSize: 12, color: P.meta }}>{p.t}</Text>
            <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 13, lineHeight: 17, color: P.ink }}>{p.n}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Progress ring for the live shift: arc from 12 o'clock, eight hour ticks and a dot at the head. */
export function ShiftRing({ k, size = 200, stroke = 12, children }: { k: number; size?: number; stroke?: number; children: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = size / 2;
  const len = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, k));
  const a = v * 2 * Math.PI - Math.PI / 2;
  const pad = 6; // room for the head dot
  return (
    <View style={{ width: size + pad * 2, height: size + pad * 2, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size + pad * 2} height={size + pad * 2} viewBox={`${-pad} ${-pad} ${size + pad * 2} ${size + pad * 2}`} style={{ position: 'absolute' }}>
        <Circle cx={c} cy={c} r={r} stroke="rgba(247,242,234,.09)" strokeWidth={stroke} fill="none" />
        <SvgG transform={`rotate(-90 ${c} ${c})`}>
          <Circle cx={c} cy={c} r={r} stroke={P.latte} strokeWidth={stroke} fill="none" strokeDasharray={`${v * len} ${len}`} />
        </SvgG>
        {Array.from({ length: 8 }, (_, i) => {
          const b = (i / 8) * 2 * Math.PI;
          return <Line key={i} x1={c + Math.cos(b) * (r - 5)} y1={c + Math.sin(b) * (r - 5)} x2={c + Math.cos(b) * (r + 5)} y2={c + Math.sin(b) * (r + 5)} stroke={P.mocha3} strokeWidth={1.5} />;
        })}
        <Circle cx={c + Math.cos(a) * r} cy={c + Math.sin(a) * r} r={9} fill={P.latte} />
        <Circle cx={c + Math.cos(a) * r} cy={c + Math.sin(a) * r} r={5} fill={P.onDark} />
      </Svg>
      {children}
    </View>
  );
}

/** Two-line header text: small caption over a strong line. */
export function Caption({ top, main }: { top: string; main: string }) {
  return (
    <View style={{ gap: 1 }}>
      <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{top}</Text>
      <Text numberOfLines={1} style={{ fontFamily: TF.displaySemi, fontSize: 16, color: P.ink }}>{main}</Text>
    </View>
  );
}
