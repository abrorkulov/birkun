import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linear } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Btn, Status, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { initials } from '@/lib/format';
import { K, useAct, useMe } from '@/lib/queries';
import type { User } from '@/lib/types';
import { useUI } from '@/store/ui';

const CITIES = ['Toshkent', 'Samarqand', 'Buxoro', 'Fargʻona', 'Namangan'];
const LABEL = { fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.62, color: C.paperMuted } as const;
const INPUT = {
  height: 34, padding: 0, fontFamily: F.fell, fontSize: 19, color: C.paperInk,
  borderBottomWidth: 1.5, borderBottomColor: C.paperLine,
} as const;

const phoneFmt = (p: string) => {
  const d = p.replace(/\D/g, '');
  if (d.length !== 12) return p;
  return `+${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}`;
};

function Head({ title }: { title: string }) {
  return (
    <View style={{ paddingTop: 10, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <Pressable hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}>
        <Icon name="arrow-left" size={22} />
      </Pressable>
      <Text style={{ fontFamily: F.serif, fontSize: 24, color: C.ink }}>{title}</Text>
    </View>
  );
}

/** Paper textarea ruled every 26px (CSS repeating-linear-gradient … #cbb994 25px 26px). */
function Ruled({ value, onChange, rows, placeholder, maxLength }: {
  value: string; onChange: (s: string) => void; rows: number; placeholder?: string; maxLength?: number;
}) {
  const h = rows * 26 + 12;
  return (
    <View style={{ height: h }}>
      {Array.from({ length: Math.floor(h / 26) }, (_, i) => (
        <View key={i} style={{ position: 'absolute', left: 0, right: 0, top: 25 + i * 26, height: 1, backgroundColor: '#cbb994' }} />
      ))}
      <TextInput
        value={value}
        onChangeText={onChange}
        multiline
        maxLength={maxLength}
        placeholder={placeholder}
        placeholderTextColor="rgba(43,32,22,.4)"
        textAlignVertical="top"
        style={{ flex: 1, paddingTop: 6, paddingBottom: 6, paddingHorizontal: 0, fontFamily: F.fell, fontSize: 16, lineHeight: 26, color: C.paperInk }}
      />
    </View>
  );
}

/** Screen 41 · Shaxsiy maʼlumotlar — design-ref/screens.html L294 */
export default function PEdit() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const me = useMe();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <Head title={t('Shaxsiy maʼlumotlar')} />
      {me.data
        ? <Form u={me.data} />
        : <Status loading={me.isLoading} error={me.error} onRetry={() => me.refetch()} />}
    </View>
  );
}

function Form({ u }: { u: User }) {
  const t = useT();
  const ins = useSafeAreaInsets();
  const say = useUI((s) => s.say);
  const [name, setName] = useState(u.name);
  const [surname, setSurname] = useState(u.surname);
  const [city, setCity] = useState(u.city || 'Toshkent');
  const [about, setAbout] = useState(u.about);
  const [profession, setProfession] = useState(u.profession);
  const save = useAct(api.me.update, [K.me]);

  const onSave = () => {
    if (!name.trim()) return say(t('Ismingizni yozing'));
    save.mutate(
      { name: name.trim(), surname: surname.trim(), city, about: about.trim(), profession: profession.trim() },
      { onSuccess: () => { router.back(); say(t('Maʼlumotlar saqlandi')); } },
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={{ paddingTop: 20, paddingHorizontal: 18, paddingBottom: 120 + ins.bottom, gap: 18 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* avatar */}
        <View style={{ alignSelf: 'center', width: 104, height: 104, borderRadius: 52, backgroundColor: C.wood, alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 1px rgba(228,182,115,.5)' }}>
          <Text style={{ fontFamily: F.romanSemi, fontSize: 32, color: C.amber }}>{initials(`${name} ${surname}`)}</Text>
        </View>

        {/* paper form */}
        <View style={{ paddingVertical: 22, paddingHorizontal: 20, gap: 18, boxShadow: '0 20px 30px -14px rgba(0,0,0,.8)' }}>
          <Linear stops={[[C.paper, 0], ['#eadbc0', 1]]} />

          <View style={{ gap: 6 }}>
            <Text style={LABEL}>{t('ISMINGIZ')}</Text>
            <TextInput value={name} onChangeText={setName} maxLength={60} style={INPUT} />
          </View>

          <View style={{ gap: 6 }}>
            <Text style={LABEL}>{t('FAMILIYANGIZ')}</Text>
            <TextInput value={surname} onChangeText={setSurname} maxLength={60} style={INPUT} />
          </View>

          <View style={{ gap: 6 }}>
            <Text style={LABEL}>{t('TELEFON RAQAM')}</Text>
            <View style={{ height: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1.5, borderBottomColor: C.paperLine }}>
              <Text style={{ fontFamily: F.monoBold, fontSize: 16, color: C.paperInk }}>{phoneFmt(u.phone)}</Text>
              <Pressable hitSlop={10} onPress={() => { tap(); say(t('Yangi raqamga 4 raqamli kod yuboriladi')); }}>
                <Text style={{ fontFamily: F.fellItalic, fontSize: 14, color: C.red, textDecorationLine: 'underline' }}>{t('Oʻzgartirish')}</Text>
              </Pressable>
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Text style={LABEL}>{t('SHAHAR')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {CITIES.map((c) => {
                const on = c === city;
                return (
                  <Pressable key={c} onPress={() => { tap(); setCity(c); }}
                    style={{ height: 32, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: on ? C.paperInk : 'transparent', borderWidth: 1, borderColor: C.paperLine }}>
                    <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: on ? C.paper : C.paperInk }}>{t(c)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{ gap: 6 }}>
            <Text style={LABEL}>{t('KASBINGIZ (MAXFIY)')}</Text>
            <TextInput value={profession} onChangeText={setProfession} maxLength={120} style={INPUT} />
          </View>

          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={LABEL}>{t('OʻZIM HAQIMDA')}</Text>
              <Text style={{ fontFamily: F.mono, fontSize: 10, color: C.paperMuted }}>{about.length}/300</Text>
            </View>
            <Ruled value={about} onChange={setAbout} rows={3} maxLength={300}
              placeholder={t('Kasbingiz, qiziqishlaringiz — ustaga yordam beradi')} />
          </View>

          <Text style={{ fontFamily: F.fellItalic, fontSize: 13, lineHeight: 19.5, color: C.paperMuted }}>
            {t('Telefon va lavozim faqat kotibiyatga koʻrinadi. Ustaga faqat ismingiz va xatingiz boradi.')}
          </Text>
        </View>
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 22, paddingTop: 28, paddingBottom: 36 + ins.bottom / 2 }}>
        <Linear stops={[['rgba(15,11,9,0)', 0], [C.bg, 0.35], [C.bg, 1]]} />
        <Btn label={t('SAQLASH')} onPress={onSave} loading={save.isPending} textStyle={{ letterSpacing: 2.4 }} />
      </View>
    </KeyboardAvoidingView>
  );
}
