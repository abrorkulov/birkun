import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Door } from '@/components/Door';
import { LightCone, Linear } from '@/components/Gradients';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { usePrefs, useSession } from '@/store/session';
import { useFrame } from '@/lib/frame';

/** design is a fixed 812px-tall composition; vertical offsets scale with the screen */
const DH = 812;

/** Screen 01 · Splash — design-ref/screens.html L18 */
export default function Splash() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { height: H } = useFrame();
  const k = H / DH;
  const [opened, setOpened] = useState(false);
  const gone = useRef(false);

  const go = useCallback(() => {
    if (gone.current) return;
    gone.current = true;
    if (useSession.getState().token) router.replace('/home');
    else if (usePrefs.getState().seenIntro) router.replace('/reg');
    else router.replace('/lang');
  }, []);

  useEffect(() => {
    const a = setTimeout(() => setOpened(true), 150);
    const b = setTimeout(go, 2200);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [go]);

  const floor = H * 0.62;

  return (
    <Pressable onPress={go} style={{ flex: 1, alignItems: 'center', backgroundColor: C.bg }}>
      {/* wall / floor: 0% #0c0a09 → 62% #15100c | 62.2% #090706 → #0f0b09 */}
      <Linear stops={[['#0c0a09', 0], ['#15100c', 0.62], ['#090706', 0.622], ['#0f0b09', 1]]} />

      {/* light falling on the floor */}
      <LightCone
        width={260}
        height={H - floor}
        topL={85}
        topR={175}
        color="rgba(255,214,150,.5)"
        style={{ left: '50%', marginLeft: -130, top: floor }}
      />

      {/* half-open door */}
      <View pointerEvents="none" style={{ marginTop: 196 * k }}>
        <Door
          open={opened}
          width={110}
          height={200}
          radius={55}
          inset={5}
          angle={48}
          perspective={380}
          showKnob={false}
          style={{ boxShadow: '0 0 80px rgba(255,200,120,.35)' }}
        />
      </View>

      <View style={{ marginTop: 150 * k, alignItems: 'center', gap: 12 }}>
        <Text style={{ fontFamily: F.serifMedium, fontSize: 38, lineHeight: 38, letterSpacing: 16, marginRight: -16, color: C.ink }}>
          BIRKUN
        </Text>
        <Text style={{ fontFamily: F.serifItalic, fontSize: 19, color: C.amber }}>{t('Bir kun — boshqa hayot.')}</Text>
      </View>

      <Text style={{ position: 'absolute', bottom: Math.max(40, ins.bottom + 16), fontFamily: F.mono, fontSize: 10, letterSpacing: 2.4, color: C.dim }}>
        {t('YOPIQ KLUB · TOSHKENT · MMXXVI')}
      </Text>
    </Pressable>
  );
}
