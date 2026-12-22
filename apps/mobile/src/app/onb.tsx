import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/v3/Backdrop';
import { Tap, Title } from '@/components/v3';
import { Cta, StepBar } from '@/components/v3/auth/kit';
import { INTERESTS, interestsOf, saveInterests, useInterests } from '@/components/v3/auth/interests';
import { marked } from '@/components/v3/auth/words';
import { GROUND, type DiscKind } from '@/components/v3/disc/art';
import { Disc } from '@/components/v3/disc/Disc';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { K, queryClient } from '@/lib/queries';
import type { User } from '@/lib/types';
import { usePrefs, useSession } from '@/store/session';

/** One of the two kinds of day. */
function Way({ kind, title, text }: { kind: DiscKind; title: string; text: string }) {
  const g = GROUND[kind];
  return (
    <View style={{ minHeight: 124, borderRadius: 24, overflow: 'hidden', backgroundColor: g.bg, justifyContent: 'center', paddingVertical: 16, paddingLeft: 20, paddingRight: 148 }}>
      <View style={{ position: 'absolute', right: -34, top: -22 }}><Disc kind={kind} size={168} /></View>
      <Text style={{ fontFamily: TF.display, fontSize: 23, lineHeight: 26, letterSpacing: -0.7, color: g.ink }}>{title}</Text>
      <Text style={{ fontFamily: TF.bodyMed, fontSize: 14, lineHeight: 19, color: g.soft, marginTop: 6 }}>{text}</Text>
    </View>
  );
}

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
      <Backdrop kind="suzani" />
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingTop: ins.top + 14, paddingHorizontal: 22, paddingBottom: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 44 }}>
          <StepBar n={2} done={1} label={t('Tanishuv')} />
          <Tap role="link" onPress={next} label={t('Keyinroq')} style={{ paddingVertical: 8, paddingLeft: 4 }}>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink2 }}>{t('Keyinroq')}</Text>
          </Tap>
        </View>

        <Title {...marked(t('Ikki yoʻl, *bitta* kun'))} size={34} style={{ marginTop: 22 }} />

        <View style={{ gap: 10, marginTop: 18 }}>
          <Way kind="horizon" title={t('Ustaga xat yozing')} text={t('Tanlasa — bir kun yonida. Siz toʻlaysiz.')} />
          <Way kind="bread" title={t('Bir smena ishlang')} text={t('Kechqurun pul kartada. Sizga toʻlanadi.')} />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 26 }}>
          <Text style={{ fontFamily: TF.displaySemi, fontSize: 19, letterSpacing: -0.4, color: P.ink }}>{t('Sizni nima qiziqtiradi?')}</Text>
          <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: P.meta }}>{t('{n} tanlandi', { n: picks.length })}</Text>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
          {INTERESTS.map((k) => {
            const on = picks.includes(k);
            return (
              <Tap key={k} role="checkbox" selected={on} label={t(k)} onPress={() => toggle(k)} style={{
                height: 44, paddingHorizontal: 16, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: 9,
                backgroundColor: on ? P.ink : P.linen,
              }}>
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
