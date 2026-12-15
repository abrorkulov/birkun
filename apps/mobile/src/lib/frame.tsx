import type { ReactNode } from 'react';
import { Platform, View, useWindowDimensions } from 'react-native';
import { SafeAreaFrameContext, SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { C } from '@/theme';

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
  if (!f.framed) return <View style={{ flex: 1, backgroundColor: C.bg }}>{children}</View>;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#050403' }}>
      <View style={{
        width: f.width, height: f.height, borderRadius: 36, overflow: 'hidden', backgroundColor: C.bg,
        borderWidth: 1, borderColor: 'rgba(241,231,216,.08)', boxShadow: '0 40px 90px -20px rgba(0,0,0,.9)',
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
