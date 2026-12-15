import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Door } from '@/components/Door';
import { LightCone, Linear } from '@/components/Gradients';
import { Btn, tap } from '@/components/ui';
import { C, F, T } from '@/theme';
import { LANGS, useT } from '@/i18n';
import { usePrefs } from '@/store/session';
import { useFrame } from '@/lib/frame';

const SIDE = 32;
const GAP = 14;
const DOOR_H = 220;

/** Screen 02 · Language — design-ref/screens.html L25 */
export default function Lang() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { width: W } = useFrame();
  const lang = usePrefs((s) => s.lang);
  const setLang = usePrefs((s) => s.setLang);
  const doorW = (W - SIDE * 2 - GAP * 2) / 3;
  // floor line sits just below the doors (prototype: 60% of the 812px screen)
  const [floorY, setFloorY] = useState(0);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: floorY || '60%' }}>
        <Linear stops={[['#0c0a09', 0], ['#15100c', 1]]} />
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, top: floorY || '60%', bottom: 0 }}>
        <Linear stops={[['#090706', 0], ['#0f0b09', 1]]} />
      </View>

      <View style={{ paddingTop: ins.top + 40, paddingHorizontal: 28, gap: 10 }}>
        <Text style={[T.kicker, { letterSpacing: 2.2 }]}>{t('TIL · ЯЗЫК · LANGUAGE')}</Text>
        <Text style={{ fontFamily: F.serif, fontSize: 38, lineHeight: 40, color: C.ink }}>{t('Qaysi eshikdan\nkirasiz?')}</Text>
      </View>

      <View
        style={{ marginTop: 70, height: 330 }}
        onLayout={(e) => setFloorY(e.nativeEvent.layout.y + DOOR_H + 9)}
      >
        <LightCone
          width={doorW + 106}
          height={200}
          topL={SIDE}
          topR={SIDE + doorW}
          color="rgba(255,214,150,.45)"
          style={{ left: lang * (doorW + GAP), top: 250 }}
        />
        <View style={{ position: 'absolute', left: SIDE, right: SIDE, top: 0, flexDirection: 'row', gap: GAP }}>
          {LANGS.map((name, i) => {
            const on = i === lang;
            return (
              <Pressable key={name} onPress={() => { tap(); setLang(i); }} style={{ width: doorW, alignItems: 'center', gap: 14 }}>
                <View pointerEvents="none">
                  <Door open={on} width={doorW} height={DOOR_H} radius={46} knobTop={120} />
                </View>
                <Text style={{ fontFamily: F.serifMedium, fontSize: 16, color: on ? C.amberNum : C.muted }}>{name}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Btn
        label={t('DAVOM ETISH')}
        onPress={() => router.push('/onb')}
        style={{ position: 'absolute', left: 24, right: 24, bottom: Math.max(ins.bottom, 16) + 24 }}
      />
    </View>
  );
}
