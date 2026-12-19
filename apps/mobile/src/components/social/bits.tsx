/**
 * Small pieces shared by the job-day journey and the new social pages (notifications, saved, master, how).
 * Kept here (not in the shared kit) so this area can evolve without touching other screens.
 */
import type { ReactNode } from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linear, Radial } from '@/components/Gradients';
import { parseUzDate } from '@/lib/actions';
import { initials } from '@/lib/format';
import { C, F } from '@/theme';

export type Tone = 'amber' | 'green';

/** Colours per door type: amber = Premium (you pay), green = Job day (you get paid). */
export const TONE = {
  amber: { main: C.amber, soft: C.amberSoft, ring: C.amberRing45, faint: 'rgba(228,182,115,.08)', glow: 'rgba(228,182,115,.22)', ink: C.onAmber, solid: C.amber },
  green: { main: C.greenSoft, soft: C.greenPale, ring: C.greenRing, faint: 'rgba(108,192,147,.08)', glow: 'rgba(108,192,147,.2)', ink: C.onGreen, solid: C.green },
} as const;
export const toneOf = (type: 'premium' | 'job'): Tone => (type === 'premium' ? 'amber' : 'green');

/** Initials disc for a master: lit amber (premium) or green (job) with a double ring. */
export function MasterDisc({ name, size = 44, tone = 'amber', style }: { name: string; size?: number; tone?: Tone; style?: StyleProp<ViewStyle> }) {
  // names come with a title in front ("Usta …", "Shef …", "Smena boshligʻi …"): use the last two words
  const clean = name.trim().split(/\s+/).slice(-2).join(' ');
  const stops: [string, number][] = tone === 'amber'
    ? [['#f6d9a8', 0], ['#e4b673', 0.45], ['#7a4c1c', 1]]
    : [['#cfeedd', 0], ['#6cc093', 0.45], ['#1b5a38', 1]];
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, padding: Math.max(2, size * 0.04), borderWidth: 1, borderColor: TONE[tone].ring }, style]}>
      <View style={{ flex: 1, borderRadius: size, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        <Linear angle={160} stops={stops} />
        <Text style={{ fontFamily: F.serifSemi, fontSize: size * 0.36, lineHeight: size * 0.42, color: tone === 'amber' ? C.onAmber : '#0d2618' }}>
          {initials(clean)}
        </Text>
      </View>
    </View>
  );
}

/**
 * Bottom action bar: a short fade into a solid background, so scrolled content never shows through the buttons.
 * Put it last inside the screen root (position absolute).
 */
export function BottomBar({ children, bg = C.bg, style }: { children: ReactNode; bg?: string; style?: StyleProp<ViewStyle> }) {
  const ins = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
      <View pointerEvents="none" style={{ height: 28 }}>
        <Linear stops={[[bg + '00', 0], [bg, 1]]} />
      </View>
      <View style={[{ backgroundColor: bg, paddingHorizontal: 22, paddingTop: 4, paddingBottom: Math.max(ins.bottom, 12) + 10 }, style]}>
        {children}
      </View>
    </View>
  );
}
/** Height the BottomBar takes (content + fade), to pad ScrollViews. */
export const BAR_SPACE = 120;

/** Soft round glow behind heroes. */
export function Glow({ tone, top = -80, size = 360 }: { tone: Tone; top?: number; size?: number }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top, left: 0, right: 0, height: size }}>
      <Radial cx={0.5} cy={0.4} rx={0.7} ry={0.55} stops={[[TONE[tone].glow, 0], ['rgba(15,11,9,0)', 1]]} />
    </View>
  );
}

/** Time until a door's shift/visit starts, from its Uzbek date label. null when unknown or already past. */
export function untilStart(dateLabel: string, time: string, now = new Date()) {
  const s = parseUzDate(dateLabel, time, now);
  if (!s) return null;
  const ms = s.getTime() - now.getTime();
  if (ms <= 0) return null;
  // calendar days in Tashkent (UTC+5), so "Ertaga" means tomorrow, not "within 48 hours"
  const day = (d: Date) => Math.floor((d.getTime() + 5 * 36e5) / 864e5);
  return { days: day(s) - day(now), hours: Math.floor(ms / 36e5), at: s };
}

/** "3 kun qoldi" / "Ertaga" / "5 soat qoldi" — pass the translator. */
export function untilLabel(t: (s: string, v?: Record<string, string | number>) => string, dateLabel: string, time: string) {
  const u = untilStart(dateLabel, time);
  if (!u) return null;
  if (u.days <= 0) return u.hours <= 0 ? t('Hozir boshlanadi') : t('Bugun · {n} soat qoldi', { n: u.hours });
  if (u.days === 1) return t('Ertaga');
  return t('{n} kun qoldi', { n: u.days });
}
