/** Two saved doors side by side. Tapping a picture puts the next saved door in its place. */
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown, ZoomIn } from 'react-native-reanimated';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FitText, IconBtn, Tap } from '@/components/v3';
import { dayText } from '@/components/v3/auth/words';
import { discOf, GROUND } from '@/components/v3/disc/art';
import { Disc } from '@/components/v3/disc/Drawing';
import { dayHours, hoursText } from '@/components/v3/work/helpers';
import { useT } from '@/i18n';
import type { Door } from '@/lib/types';
import { P, TF } from '@/theme/v3';
import { doorWords, PAD } from './parts';

export function Compare({ doors, onClose }: { doors: Door[]; onClose: () => void }) {
  const t = useT();
  const ins = useSafeAreaInsets();
  const [pair, setPair] = useState<[number, number]>([0, 1]);
  const turn = (side: 0 | 1) => setPair((p) => {
    const other = p[side ? 0 : 1];
    let i = (p[side] + 1) % doors.length;
    if (i === other) i = (i + 1) % doors.length;
    return side ? [p[0], i] : [i, p[1]];
  });
  const two = [doors[pair[0]], doors[pair[1]]].filter(Boolean);
  if (two.length < 2) return null;
  const rows: [string, (d: Door) => string][] = [
    [t('Sana'), (d) => dayText(d.dateLabel, t)],
    [t('Vaqt'), (d) => `${d.startTime}–${d.endTime}`],
    [t('Davomiyligi'), (d) => t('{n} soat', { n: hoursText(dayHours(d)) })],
    [t('Pul'), (d) => (d.type === 'premium' ? t('Siz: {p}', { p: doorWords(d, t).price }) : t('Sizga: {p}', { p: doorWords(d, t).price }))],
    [t('Oʻrinlar'), (d) => (d.type === 'premium' ? t('{n} xatdan bittasi', { n: d.letters }) : `${d.free} / ${d.total}`)],
    [t('Joy'), (d) => d.place],
    [t('Kiyim'), (d) => d.dress || '—'],
  ];
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 20, justifyContent: 'flex-end' }}>
      <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(150)} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(43,26,18,.5)' }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel={t('Yopish')} />
      </Animated.View>
      <Animated.View entering={SlideInDown.duration(280)} exiting={SlideOutDown.duration(180)} style={{ maxHeight: '90%', borderTopLeftRadius: 30, borderTopRightRadius: 30, overflow: 'hidden', backgroundColor: P.bone }}>
        <View style={{ flexDirection: 'row' }}>
          {two.map((d, i) => {
            const g = GROUND[discOf(d.icon)];
            return (
              <Tap key={i} onPress={() => (doors.length > 2 ? turn(i as 0 | 1) : router.push(doorWords(d, t).href))} label={doorWords(d, t).big} scale={0.98}
                style={{ flex: 1, height: 196, backgroundColor: g.bg, padding: 16, justifyContent: 'flex-end', overflow: 'hidden' }}>
                <Animated.View key={d.id} entering={ZoomIn.duration(260)} style={{ position: 'absolute', top: -26, [i ? 'right' : 'left']: -26 }}><Disc kind={discOf(d.icon)} size={158} live="loop" /></Animated.View>
                <FitText style={{ fontFamily: TF.display, fontSize: 25, lineHeight: 30, letterSpacing: -0.8, color: g.ink }}>{doorWords(d, t).big}</FitText>
                <Text numberOfLines={1} style={{ fontFamily: TF.bodyMed, fontSize: 13, color: g.soft }}>{doorWords(d, t).small}</Text>
              </Tap>
            );
          })}
          <View style={{ position: 'absolute', right: 12, top: 12 }}><IconBtn icon="x" onPress={onClose} label={t('Yopish')} /></View>
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: PAD, paddingTop: 6, paddingBottom: Math.max(ins.bottom, 14) + 12 }}>
          {rows.map(([k, f], i) => (
            <View key={k} style={{ paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: P.line, gap: 4 }}>
              <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{k}</Text>
              <View style={{ flexDirection: 'row', gap: 16 }}>
                {two.map((d, j) => <Text key={j} style={{ flex: 1, fontFamily: TF.bodySemi, fontSize: 15, lineHeight: 20, color: P.ink }}>{f(d)}</Text>)}
              </View>
            </View>
          ))}
          {doors.length > 2 && <Text style={{ marginTop: 8, textAlign: 'center', fontFamily: TF.body, fontSize: 13, color: P.meta }}>{t('Boshqa eshik uchun rasmni bosing')}</Text>}
        </ScrollView>
      </Animated.View>
    </View>
  );
}
