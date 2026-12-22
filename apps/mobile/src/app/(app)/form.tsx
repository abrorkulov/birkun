import { useRef, useState, type ReactNode, type Ref } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View, type ScrollViewInstance, type TextInputInstance, type TextInputProps } from 'react-native';
import { router, useCanGoBack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { Icon } from '@/components/Icon';
import { Backdrop } from '@/components/v3/Backdrop';
import { IconBtn, Tap, Title } from '@/components/v3';
import { Cta, Mono, StepBar } from '@/components/v3/auth/kit';
import { MemberCard } from '@/components/v3/auth/MemberCard';
import { settleInterests, useInterests } from '@/components/v3/auth/interests';
import { marked } from '@/components/v3/auth/words';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { K, useMe } from '@/lib/queries';
import { usePrefs } from '@/store/session';
import { useUI } from '@/store/ui';

const CITIES = ['Toshkent', 'Samarqand', 'Buxoro', 'Fargʻona', 'Namangan', 'Xiva'];
const IDEAS = ['Kapitan', 'Shef', 'Maestro', 'Kulol'];
const squash = (s: string) => s.trim().replace(/\s+/g, ' ');

function Input({ label, side, error, inputRef, value, style, ...rest }: TextInputProps & {
  label: string; side?: ReactNode; error?: string; inputRef?: Ref<TextInputInstance>;
}) {
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Text style={{ flexShrink: 1, fontFamily: TF.bodySemi, fontSize: 12, color: P.ink2 }}>{label}</Text>
        {side}
      </View>
      <TextInput
        ref={inputRef}
        value={value}
        accessibilityLabel={label}
        placeholderTextColor={P.meta}
        selectionColor={P.coffee}
        {...rest}
        style={[{
          height: 48, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 0, backgroundColor: P.white, fontFamily: TF.bodyMed, fontSize: 16, color: P.ink, outlineStyle: 'none',
          boxShadow: error ? `inset 0 0 0 1.5px ${P.danger}` : value?.trim() ? `inset 0 0 0 1.5px ${P.coffee}` : `0 1px 0 ${P.hairline}`,
        } as object, style]}
      />
      {!!error && <Text accessibilityLiveRegion="polite" style={{ fontFamily: TF.body, fontSize: 12, color: P.danger }}>{error}</Text>}
    </View>
  );
}

/** Membership form — artboard Anketa.dc.html: the card fills in while you type. */
export default function Form() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const regPhone = usePrefs((s) => s.regPhone);
  const me = useMe();
  const scroll = useRef<ScrollViewInstance>(null);
  const lastRef = useRef<TextInputInstance>(null);
  const canGoBack = useCanGoBack();

  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [profession, setProfession] = useState('');
  const [city, setCity] = useState('Toshkent');
  const [otherCity, setOtherCity] = useState(false);
  const [dream, setDream] = useState('');
  const [busy, setBusy] = useState(false);
  const [nameErr, setNameErr] = useState('');
  const [filled, setFilled] = useState(false);

  // Prefill once from the profile (the name may already be known); typed text wins.
  // Done while rendering (guarded by `filled`) rather than in an effect, as React recommends.
  const u = me.data;
  if (u && !filled) {
    setFilled(true);
    // older accounts may keep the full name in one field
    const [n, ...rest] = squash([u.name, u.surname].filter(Boolean).join(' ')).split(' ');
    setFirst((v) => v || n || '');
    setLast((v) => v || rest.join(' '));
    setProfession((v) => v || u.profession || '');
    setDream((v) => v || u.dream || '');
    if (u.city) { setCity(u.city); setOtherCity(!CITIES.includes(u.city)); }
  }

  const no = (me.data?.phone || regPhone || '').replace(/\D/g, '').slice(-4) || '0000';
  const reveal = (y: number) => { setTimeout(() => scroll.current?.scrollTo({ y, animated: true }), 250); };
  const ready = squash(first).length >= 2;
  const part = [first, last, profession, dream].filter((s) => s.trim()).length / 4;

  const save = async () => {
    if (!ready) { setNameErr(t('Ismingizni yozing')); scroll.current?.scrollTo({ y: 0, animated: true }); return; }
    setBusy(true);
    try {
      const { picks, pending } = useInterests.getState();
      const u = await api.me.update({
        name: squash(first), surname: squash(last), profession: profession.trim(), city: city.trim() || 'Toshkent', dream: dream.trim(), onboarded: true,
        ...(pending ? { interests: picks } : null),
      });
      if (pending) settleInterests(u);
      qc.setQueryData(K.me, u);
      await qc.invalidateQueries({ queryKey: K.me });
      router.replace('/welcome');
    } catch (e) {
      say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi'));
    } finally {
      setBusy(false);
    }
  };

  const cityChip = (label: string, on: boolean, onPress: () => void) => (
    <Tap key={label} role="radio" selected={on} label={label} onPress={onPress} style={{
      height: 40, paddingHorizontal: 15, borderRadius: 20, justifyContent: 'center', borderWidth: 1,
      backgroundColor: on ? P.ink : P.white, borderColor: on ? P.ink : P.line,
    }}>
      <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: on ? P.onDark : P.ink }}>{label}</Text>
    </Tap>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: P.bone }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Backdrop kind="tiles" />
      <StatusBar style="dark" />
      <View style={{ paddingTop: ins.top + 8, paddingHorizontal: 22, paddingBottom: 6, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        {canGoBack && <IconBtn icon="arrow-left" label={t('Orqaga')} onPress={() => router.back()} />}
        <View style={{ flex: 1, height: 44, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <StepBar n={3} done={1} part={part} label={t('Roʻyxatdan oʻtish, 2-qadam 3 tadan')} />
          <Mono>2 / 3</Mono>
        </View>
      </View>

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 12, paddingBottom: 20 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Title {...marked(t('Siz *haqingizda*'))} size={32} />
        <MemberCard no={no} name={squash(`${first} ${last}`)} dream={dream.trim()} city={otherCity ? city.trim() : t(city)} secret={profession.trim()} since={me.data?.createdAt} style={{ marginTop: 16 }} />

        <View style={{ marginTop: 22, gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Input label={t('Ism')} value={first} onChangeText={(v) => { setFirst(v); if (nameErr) setNameErr(''); }} placeholder={t('Bekzod')} error={nameErr}
                maxLength={40} autoCapitalize="words" autoComplete="given-name" textContentType="givenName" returnKeyType="next"
                onSubmitEditing={() => lastRef.current?.focus()} submitBehavior="submit" onFocus={() => reveal(60)} />
            </View>
            <View style={{ flex: 1 }}>
              <Input inputRef={lastRef} label={t('Familiya')} value={last} onChangeText={setLast} placeholder={t('Aliqulov')}
                maxLength={60} autoCapitalize="words" autoComplete="family-name" textContentType="familyName" onFocus={() => reveal(60)} />
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.ink2 }}>{t('Shahar')}</Text>
            <ScrollView horizontal accessibilityRole="radiogroup" keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -22 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 22 }}>
              {CITIES.map((c) => cityChip(t(c), !otherCity && city === c, () => { setOtherCity(false); setCity(c); }))}
              {cityChip(t('Boshqa shahar'), otherCity, () => { if (!otherCity) { setOtherCity(true); setCity(''); } })}
            </ScrollView>
            {otherCity && <Input label={t('Shahar nomi')} value={city} onChangeText={setCity} placeholder={t('Masalan, Nukus')} maxLength={40} autoFocus={!city} onFocus={() => reveal(150)} />}
          </View>

          {/* only the club office (admin API) gets the profession, masters never do */}
          <Input label={t('Hozirgi kasbingiz')} value={profession} onChangeText={setProfession} placeholder={t('Masalan, prokuror')} maxLength={120} onFocus={() => reveal(230)}
            side={(
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Icon name="lock" size={12} color={P.coffee} strokeWidth={2} />
                <Text style={{ fontFamily: TF.bodySemi, fontSize: 11, color: P.coffee }}>{t('faqat klub koʻradi')}</Text>
              </View>
            )} />

          <View style={{ gap: 8 }}>
            <Input label={t('Bir kun kim boʻlib koʻrmoqchisiz?')} value={dream} onChangeText={setDream} placeholder={t('Orzuingizdagi kasb')} maxLength={200} onFocus={() => reveal(310)}
              style={{ fontFamily: TF.displayMed, fontSize: 17 }} />
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              {IDEAS.map((k) => {
                const on = [k.toLowerCase(), t(k).toLowerCase()].includes(dream.trim().toLowerCase());
                return (
                  <Tap key={k} selected={on} label={t(k)} onPress={() => setDream(t(k))} style={{ height: 34, paddingHorizontal: 12, borderRadius: 17, justifyContent: 'center', backgroundColor: on ? P.coffee : P.linen }}>
                    <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: on ? P.onDark : P.walnut }}>{t(k)}</Text>
                  </Tap>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={{ paddingHorizontal: 22, paddingBottom: Math.max(ins.bottom, 12) + 22 }}>
        <LinearGradient pointerEvents="none" colors={['rgba(247,242,234,0)', P.bone]} style={{ position: 'absolute', left: 0, right: 0, top: -20, height: 20 }} />
        <Cta label={ready ? t('Davom etish') : t('Ismingizni yozing')} ready={ready} loading={busy} onPress={save} />
      </View>
    </KeyboardAvoidingView>
  );
}
