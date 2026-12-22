/** App-wide overlays, mounted once in the root layout: the toast and the confirmation sheet. */
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInUp, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { Tap } from '@/components/v3';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { useUI } from '@/store/ui';

/** Global toast pinned under the status bar; slides in, fades out. */
export function Toast() {
  const toast = useUI((s) => s.toast);
  const ins = useSafeAreaInsets();
  if (!toast) return null;
  return (
    <Animated.View key={toast} entering={FadeInUp.duration(220)} exiting={FadeOut.duration(180)} pointerEvents="none" style={{
      position: 'absolute', left: 16, right: 16, top: ins.top + 10, zIndex: 30, minHeight: 50, paddingVertical: 14, paddingHorizontal: 18,
      flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: P.ink, borderRadius: 25,
      boxShadow: '0 18px 34px -14px rgba(46,33,26,.6)',
    }}>
      {/* neutral mark: the same toast carries errors, so no check mark */}
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: P.latte }} />
      <Text accessibilityLiveRegion="polite" style={{ flex: 1, fontFamily: TF.bodyMed, fontSize: 14, lineHeight: 19, color: P.onDark }}>{toast}</Text>
    </Animated.View>
  );
}

/** Global confirmation sheet; mount once in the root layout. Open with useUI().confirm({...}). */
export function ConfirmSheet() {
  const ask = useUI((s) => s.ask);
  const close = useUI((s) => s.closeAsk);
  const ins = useSafeAreaInsets();
  const t = useT();
  if (!ask) return null;
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 20, justifyContent: 'flex-end' }}>
      <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(150)} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(46,33,26,.45)' }}>
        <Pressable style={{ flex: 1 }} onPress={close} accessibilityLabel={t('Bekor qilish')} />
      </Animated.View>
      <Animated.View entering={SlideInDown.duration(240)} exiting={SlideOutDown.duration(180)} style={{
        marginHorizontal: 10, marginBottom: Math.max(ins.bottom, 10) + 6, borderRadius: 30, padding: 24, gap: 10,
        backgroundColor: P.white, boxShadow: '0 30px 60px -20px rgba(46,33,26,.45)',
      }}>
        <Text style={{ fontFamily: TF.display, fontSize: 24, lineHeight: 28, letterSpacing: -0.6, color: P.ink }}>{ask.title}</Text>
        {!!ask.body && <Text style={{ fontFamily: TF.body, fontSize: 15, lineHeight: 22, color: P.ink2 }}>{ask.body}</Text>}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
          <Tap label={ask.cancel ?? t('Bekor qilish')} onPress={close} style={{ flex: 1, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: P.line }}>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 15, color: P.ink }}>{ask.cancel ?? t('Bekor qilish')}</Text>
          </Tap>
          <Tap label={ask.ok} onPress={() => { close(); ask.onOk(); }} style={{
            flex: 1, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: ask.danger ? P.danger : P.ink,
          }}>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 15, color: P.onDark }}>{ask.ok}</Text>
          </Tap>
        </View>
      </Animated.View>
    </View>
  );
}
