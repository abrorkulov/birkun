import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tap, Title } from '@/components/v3';
import { Cta, Orb, StepBar } from '@/components/v3/auth/kit';
import { INTERESTS, interestsOf, saveInterests, useInterests } from '@/components/v3/auth/interests';
import { marked } from '@/components/v3/auth/words';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { K, queryClient } from '@/lib/queries';
import type { User } from '@/lib/types';
import { usePrefs, useSession } from '@/store/session';

const S = { x: 0.2, y: 0 };
const E = { x: 0.8, y: 1 };

/** Onboarding — artboard Onboarding.dc.html: two kinds of doors + interests picker. */
export default function Onb() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const [picks, setPicks] = useState<string[]>(() => interestsOf(queryClient.getQueryData<User>(K.me), useInterests.getState().picks));
  const [busy, setBusy] = useState(false);

  const toggle = (k: string) => setPicks((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));

  const next = () => {
    usePrefs.getState().setSeenIntro(true);
    router.replace(useSession.getState().token ? '/home' : '/reg');
  };
  const finish = async () => {
    setBusy(true);
    await saveInterests(picks);
    setBusy(false);
    next();
  };

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingTop: ins.top + 14, paddingHorizontal: 22, paddingBottom: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 44 }}>
          <StepBar n={3} done={2} label={t('Tanishuv')} />
          <Tap role="link" onPress={next} label={t('Keyinroq')} style={{ paddingVertical: 8, paddingLeft: 4 }}>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink2 }}>{t('Keyinroq')}</Text>
          </Tap>
        </View>

        <Title {...marked(t('Ikki yoʻl, *bitta* kun'))} size={34} style={{ marginTop: 22 }} />

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
          <LinearGradient colors={[P.mocha2, P.mocha3]} start={S} end={E} style={{ flex: 1, height: 170, borderRadius: 26, padding: 16, overflow: 'hidden' }}>
            <Orb size={120} from="#8A6143" to="#3A2A20" fade style={{ right: -26, top: -34 }} />
            <Text style={{ fontFamily: TF.bodyBold, fontSize: 10.5, letterSpacing: 1.2, color: P.latte }}>{t('PREMIUM')}</Text>
            <View style={{ flex: 1 }} />
            <Text style={{ fontFamily: TF.display, fontSize: 21, lineHeight: 22, letterSpacing: -0.6, color: P.onDark }}>{t('Ustaga xat yozing')}</Text>
            <Text style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 16, color: P.onDark2, marginTop: 6 }}>{t('Tanlasa — bir kun yonida. Siz toʻlaysiz.')}</Text>
          </LinearGradient>
          <LinearGradient colors={[P.caramelA, P.caramelB]} start={S} end={E} style={{ flex: 1, height: 170, borderRadius: 26, padding: 16, overflow: 'hidden' }}>
            <View pointerEvents="none" style={{ position: 'absolute', right: -30, top: -30, width: 120, height: 120, borderRadius: 32, borderWidth: 14, borderColor: 'rgba(255,255,255,.16)' }} />
            <Text style={{ fontFamily: TF.bodyBold, fontSize: 10.5, letterSpacing: 1.2, color: P.walnut }}>{t('ISH KUNI')}</Text>
            <View style={{ flex: 1 }} />
            <Text style={{ fontFamily: TF.display, fontSize: 21, lineHeight: 22, letterSpacing: -0.6, color: P.ink }}>{t('Bir smena ishlang')}</Text>
            <Text style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 16, color: P.walnut, marginTop: 6 }}>{t('Kechqurun pul kartada. Sizga toʻlanadi.')}</Text>
          </LinearGradient>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 26 }}>
          <Text style={{ fontFamily: TF.displaySemi, fontSize: 19, letterSpacing: -0.4, color: P.ink }}>{t('Sizni nima qiziqtiradi?')}</Text>
          <Text style={{ fontFamily: TF.mono, fontSize: 12, color: P.meta }}>{t('{n} tanlandi', { n: picks.length })}</Text>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
          {INTERESTS.map((k) => {
            const on = picks.includes(k);
            return (
              <Tap key={k} role="checkbox" selected={on} label={t(k)} onPress={() => toggle(k)} style={{
                height: 44, paddingHorizontal: 16, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: 9,
                backgroundColor: on ? P.ink : P.white, borderWidth: 1, borderColor: on ? P.ink : P.line,
              }}>
                <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: on ? P.latte : '#D8CBB9' }} />
                <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: on ? P.onDark : P.ink }}>{t(k)}</Text>
              </Tap>
            );
          })}
        </View>

        <Text style={{ fontFamily: TF.body, fontSize: 13, lineHeight: 19, color: P.ink2, marginTop: 16 }}>
          {t('Tanlovingiz boʻyicha yangi eshiklar birinchi sizga koʻrsatiladi.')}
        </Text>
      </ScrollView>
      <View style={{ paddingHorizontal: 22, paddingTop: 8, paddingBottom: Math.max(ins.bottom, 12) + 28 }}>
        <Cta label={t('Davom etish')} onPress={finish} loading={busy} />
      </View>
    </View>
  );
}
