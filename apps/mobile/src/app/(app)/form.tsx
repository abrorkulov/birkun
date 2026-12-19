import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { Linear } from '@/components/Gradients';
import { Stamp } from '@/components/Paper';
import { Btn } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { K, useMe } from '@/lib/queries';
import { usePrefs } from '@/store/session';
import { useUI } from '@/store/ui';

/** Typewriter line on the parchment form: label + underlined Courier input. */
function Field({ label, value, onChange, placeholder, multiline, onFocus, error, max = 120 }: {
  label: string; value: string; onChange: (s: string) => void; placeholder?: string; multiline?: boolean; onFocus?: () => void;
  error?: string; max?: number;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontFamily: F.monoBold, fontSize: 10, letterSpacing: 1, color: C.paperMuted }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        onFocus={onFocus}
        placeholder={placeholder}
        placeholderTextColor="rgba(43,32,22,.3)"
        multiline={multiline}
        scrollEnabled={false}
        selectionColor={C.red}
        textAlignVertical="top"
        maxLength={max}
        style={{
          padding: 0, paddingBottom: 6, fontFamily: F.mono, fontSize: 17, lineHeight: 22, color: C.paperInk,
          borderBottomWidth: error ? 1.5 : 1, borderBottomColor: error ? C.red : C.paperLine, outlineStyle: 'none',
        } as object}
      />
      {!!error && <Text style={{ fontFamily: F.sansMedium, fontSize: 11, color: C.red }}>{error}</Text>}
    </View>
  );
}

/** Screen 08 · Anketa — design-ref/screens.html L65 */
export default function Form() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const regPhone = usePrefs((s) => s.regPhone);
  const me = useMe();
  const scroll = useRef<ScrollViewInstance>(null);

  const [full, setFull] = useState('');
  const [profession, setProfession] = useState('');
  const [city, setCity] = useState('Toshkent');
  const [dream, setDream] = useState('');
  const [busy, setBusy] = useState(false);
  const [nameErr, setNameErr] = useState('');
  const filled = useRef(false);

  // prefill once from the profile (name may already come from registration)
  useEffect(() => {
    const u = me.data;
    if (!u || filled.current) return;
    filled.current = true;
    setFull([u.name, u.surname].filter(Boolean).join(' '));
    // These field updates hydrate from the async profile once per visit.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (u.profession) setProfession(u.profession);
    if (u.city) setCity(u.city);
    if (u.dream) setDream(u.dream);
  }, [me.data]);

  const no = (me.data?.phone || regPhone || '').replace(/\D/g, '').slice(-4) || '0000';
  const reveal = (y: number) => setTimeout(() => scroll.current?.scrollTo({ y, animated: true }), 250);

  const save = async () => {
    const s = full.trim().replace(/\s+/g, ' ');
    const sp = s.indexOf(' ');
    const name = sp < 0 ? s : s.slice(0, sp);
    const surname = sp < 0 ? '' : s.slice(sp + 1);
    if (name.length < 2) { setNameErr(t('Ismingizni yozing')); scroll.current?.scrollTo({ y: 0, animated: true }); return; }
    setBusy(true);
    try {
      const u = await api.me.update({
        name, surname, profession: profession.trim(), city: city.trim() || 'Toshkent', dream: dream.trim(), onboarded: true,
      });
      qc.setQueryData(K.me, u);
      await qc.invalidateQueries({ queryKey: K.me });
      router.replace('/home');
    } catch (e) {
      say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          ref={scroll}
          contentContainerStyle={{ flexGrow: 1, paddingTop: ins.top, paddingBottom: Math.max(ins.bottom, 16) + 24 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ paddingTop: 12, paddingHorizontal: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2.2, color: C.amber }}>{t('OXIRGI QADAM')}</Text>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {[0, 1, 2].map((i) => <View key={i} style={{ width: 18, height: 3, borderRadius: 2, backgroundColor: C.amber, opacity: i < 2 ? 0.45 : 1 }} />)}
            </View>
          </View>

          <View style={{ paddingTop: 18, paddingHorizontal: 24 }}>
            <Text style={{ fontFamily: F.serif, fontSize: 32, lineHeight: 34, color: C.ink }}>{t('Oʻzingiz haqingizda')}</Text>
            <Text style={{ marginTop: 6, fontFamily: F.sans, fontSize: 13.5, lineHeight: 20, color: C.muted }}>{t('Ustalar xatingizni oʻqiganda sizni shu anketa orqali taniydi.')}</Text>
          </View>

          {/* parchment form */}
          <View style={{ marginTop: 20, marginHorizontal: 16, paddingTop: 22, paddingHorizontal: 20, paddingBottom: 24, gap: 16, boxShadow: '0 20px 30px -14px rgba(0,0,0,.8)' }}>
            <Linear stops={[[C.paper, 0], ['#eadbc0', 1]]} />
            <Stamp text={t('MAXFIY')} color={C.red} style={{ position: 'absolute', top: 16, right: 16 }} />
            <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.62, color: C.paperMuted }}>
              {t('AʼZOLIK ANKETASI № {n}', { n: no })}
            </Text>
            <Field label={t('ISM, FAMILIYA')} value={full} onChange={(v) => { setFull(v); if (nameErr) setNameErr(''); }} placeholder={t('Bekzod Aliqulov')} error={nameErr} max={60} />
            <Field label={t('KASBINGIZ (MAXFIY)')} value={profession} onChange={setProfession} multiline
              placeholder={t('Prokuratura, katta maslahatchi')} onFocus={() => reveal(120)} />
            <Field label={t('SHAHAR')} value={city} onChange={setCity} placeholder={t('Toshkent')} onFocus={() => reveal(200)} />
            <Field label={t('QAYSI HAYOTNI ORZU QILASIZ?')} value={dream} onChange={setDream} multiline
              placeholder={t('Osmon. Bolaligimdan beri.')} onFocus={() => reveal(280)} max={300} />
            <Text style={{ fontFamily: F.fellItalic, fontSize: 13, lineHeight: 19.5, color: C.paperMuted }}>
              {t('Lavozimingiz faqat klub kotibiyatiga koʻrinadi. Ustalar uni koʻrmaydi.')}
            </Text>
          </View>

          <View style={{ flex: 1, minHeight: 24 }} />

          <Btn label={t('DAVOM ETISH')} loading={busy} onPress={save} style={{ marginHorizontal: 24 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
