import { Text, View } from 'react-native';
import { router, useCanGoBack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { IconBtn, Tap, Title } from '@/components/v3';
import { Cta, Orb, StepBar } from '@/components/v3/auth/kit';
import { P, TF } from '@/theme/v3';
import { LANGS, useT } from '@/i18n';
import { usePrefs } from '@/store/session';

/** Each option speaks its own language (not translated on purpose). */
const SAMPLE = ['Bir kun — boshqa hayot.', 'Один день — другая жизнь.', 'One day — another life.'];
const CODE = ['UZ', 'RU', 'EN'];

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

      <Text style={{ fontFamily: TF.mono, fontSize: 11, letterSpacing: 1.6, color: P.meta, marginTop: 28 }}>TIL · ЯЗЫК · LANGUAGE</Text>
      <Title a={t('Qaysi tilda')} i={t('gaplashamiz?')} size={34} style={{ marginTop: 10 }} />
      <Text style={{ fontFamily: TF.body, fontSize: 15, lineHeight: 22, color: P.ink2, marginTop: 10 }}>
        {t('Keyin “Siz” → Til boʻlimida oʻzgartirsa boʻladi.')}
      </Text>

      <View style={{ gap: 10, marginTop: 24 }}>
        {LANGS.map((name, i) => {
          const on = lang === i;
          const body = (
            <>
              {on && <Orb size={130} from="#6F4E37" to="#3A2A20" fade style={{ right: -30, top: -40 }} />}
              <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? 'rgba(247,242,234,.12)' : P.linen }}>
                <Text style={{ fontFamily: TF.monoMed, fontSize: 13, color: on ? P.latte : P.ink }}>{CODE[i]}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: TF.displaySemi, fontSize: 20, letterSpacing: -0.4, color: on ? P.onDark : P.ink }}>{name}</Text>
                <Text numberOfLines={1} style={{ fontFamily: TF.accent, fontSize: 15, color: on ? P.latte : P.meta, marginTop: 2 }}>{SAMPLE[i]}</Text>
              </View>
              <View style={{
                width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center',
                backgroundColor: on ? P.latte : 'transparent', borderWidth: on ? 0 : 1.5, borderColor: '#D8CBB9',
              }}>
                {on && <Icon name="check" size={15} color={P.ink} strokeWidth={2.6} />}
              </View>
            </>
          );
          const row = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 14, padding: 16, borderRadius: 24, overflow: 'hidden' as const };
          return (
            <Tap key={name} role="radio" selected={on} label={name} onPress={() => setLang(i)}
              style={{ borderRadius: 24, boxShadow: on ? '0 18px 30px -18px rgba(46,33,26,.55)' : `0 1px 0 ${P.hairline}` }}>
              {on
                ? <LinearGradient colors={[P.mocha2, P.mocha3]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={row}>{body}</LinearGradient>
                : <View style={[row, { backgroundColor: P.white }]}>{body}</View>}
            </Tap>
          );
        })}
      </View>

      <View style={{ flex: 1 }} />
      <Cta label={t('Davom etish')} onPress={() => router.push('/onb')} />
    </View>
  );
}
