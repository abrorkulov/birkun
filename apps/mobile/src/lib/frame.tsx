import type { ReactNode } from 'react';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { CITY, FAR, SNOW, TOWER } from '@/components/v3/disc/land';
import { Platform, View, useWindowDimensions } from 'react-native';
import { SafeAreaFrameContext, SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { P } from '@/theme/v3';

/**
 * The app is designed for a phone (375–430 pt wide). On the web a desktop window would stretch every
 * screen (doors, envelopes, tickets) across 1000+ px, so there the app renders inside a phone-sized
 * frame centred on the page. On native, and on narrow (mobile) browsers, the frame is the full window.
 */
const PHONE_W = 390;
const PHONE_H = 844;
const WIDE = 520; // wider than this → show the phone frame
const FRAME_INSETS = { top: 46, bottom: 18, left: 0, right: 0 };

export function frameSize(w: number, h: number) {
  if (Platform.OS !== 'web' || w <= WIDE) return { width: w, height: h, framed: false };
  return { width: PHONE_W, height: Math.max(560, Math.min(PHONE_H, h - 48)), framed: true };
}

/** Width/height of the area the app actually draws into. Use instead of useWindowDimensions(). */
export function useFrame() {
  const { width, height } = useWindowDimensions();
  return frameSize(width, height);
}

export function AppFrame({ children }: { children: ReactNode }) {
  const f = useFrame();
  if (!f.framed) return <View style={{ flex: 1, backgroundColor: P.bone }}>{children}</View>;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E4D8C7' }}>
      <Town />
      <View style={{
        width: f.width, height: f.height, borderRadius: 36, overflow: 'hidden', backgroundColor: P.bone,
        // the edge is a shadow, not a border: a border would make the inside 2px narrower than useFrame() says
        boxShadow: '0 0 0 1px rgba(46,33,26,.10), 0 40px 80px -30px rgba(46,33,26,.45)',
        // keeps position:fixed/absolute descendants (toast, modals) inside the frame on web
        transform: [{ translateX: 0 }],
      }}>
        {/* inside the frame, behave like a phone: status-bar and home-indicator insets */}
        <SafeAreaInsetsContext.Provider value={FRAME_INSETS}>
          <SafeAreaFrameContext.Provider value={{ x: 0, y: 0, width: f.width, height: f.height }}>
            {children}
          </SafeAreaFrameContext.Provider>
        </SafeAreaInsetsContext.Provider>
      </View>
    </View>
  );
}

/** Around the phone on a desktop: the sun over the same town the app is drawn with, as wide as the window. */
function Town() {
  const { width, height } = useWindowDimensions();
  const h = Math.min(420, height * 0.46);
  const w = (h / 168) * 390;
  const n = Math.ceil(width / w / 2) * 2 + 1; // an odd number of pieces, one behind the phone
  const left = (width - n * w) / 2;
  const r = Math.min(150, width * 0.09);
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 0, top: 0, width, height, overflow: 'hidden' }}>
      <Svg width={width} height={height}>
        <G transform={`translate(${width / 2 - PHONE_W / 2 - r * 1.35} ${height * 0.4})`}>
          <Circle r={r} fill="#EBC48C" />
          {Array.from({ length: 28 }, (_, i) => <Path key={i} transform={`rotate(${(i * 360) / 28})`} d={`M0 ${-r * 1.14}V${-r * (i % 2 ? 1.24 : 1.32)}`} stroke="#EBC48C" strokeWidth={r * 0.045} strokeLinecap="round" />)}
        </G>
        {Array.from({ length: n }, (_, i) => (
          // every second piece is mirrored, so the ridges meet without a seam
          <G key={i} transform={`translate(${left + (i + (i % 2 ? 1 : 0)) * w} ${height - h}) scale(${((i % 2 ? -1 : 1) * h) / 168} ${h / 168})`}>
            <Path d={FAR} fill="#D8C7AD" stroke="#D8C7AD" /><Path d={SNOW} fill="#EFE6D8" /><Path d={CITY} fill="#C9B395" stroke="#C9B395" /><Path d={TOWER} fill="#C9B395" />
          </G>
        ))}
      </Svg>
    </View>
  );
}
