import { Text, View } from 'react-native';
import { router, useCanGoBack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { IconBtn, Tap, Title } from '@/components/v3';
import { Cta, StepBar } from '@/components/v3/auth/kit';
import { P, TF } from '@/theme/v3';
import { LANGS, useT } from '@/i18n';
import { usePrefs } from '@/store/session';

/** Each option speaks its own language (not translated on purpose). */
const SAMPLE = ['Bir kun — boshqa hayot.', 'Один день — другая жизнь.', 'One day — another life.'];

/** Language — first onboarding step (v3 restyle, no own artboard: Onboarding + Uslub language). */
export default function Lang() {
  const t = useT();
  const canGoBack = useCanGoBack();
  const ins = useSafeAreaInsets();
  const lang = usePrefs((s) => s.lang);
  const setLang = usePrefs((s) => s.setLang);

  return (
    <View style={{ flex: 1, backgroundColor: P.bone, paddingTop: ins.top + 14, paddingBottom: Math.max(ins.bottom, 12) + 28, paddingHorizontal: 22 }}>
      <StatusBar style="dark" />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 44 }}>
        {canGoBack && <IconBtn icon="arrow-left" label={t('Orqaga')} onPress={() => router.back()} />}
        <StepBar n={3} done={1} label={t('Til')} />
      </View>
      <Title a={t('Qaysi tilda')} i={t('gaplashamiz?')} size={34} style={{ marginTop: 28 }} />
      <Text style={{ fontFamily: TF.body, fontSize: 15, lineHeight: 22, color: P.ink2, marginTop: 10 }}>
        {t('Keyin “Siz” → Til boʻlimida oʻzgartirsa boʻladi.')}
      </Text>

      <View style={{ gap: 10, marginTop: 24 }}>
        {LANGS.map((name, i) => {
          const on = lang === i;
          return (
            <Tap key={name} role="radio" selected={on} label={name} onPress={() => setLang(i)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 18, paddingHorizontal: 20, borderRadius: 20, backgroundColor: on ? P.ink : P.linen }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: TF.display, fontSize: 24, letterSpacing: -0.7, color: on ? P.onDark : P.ink }}>{name}</Text>
                <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 15, color: on ? P.onDark2 : P.ink2, marginTop: 2 }}>{SAMPLE[i]}</Text>
              </View>
              {on && <Icon name="check" size={24} color={P.onDark} strokeWidth={2.4} />}
            </Tap>
          );
        })}
      </View>

      <View style={{ flex: 1 }} />
      <Cta label={t('Davom etish')} onPress={() => router.push('/onb')} />
    </View>
  );
}
