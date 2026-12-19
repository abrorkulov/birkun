import { useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { router, usePreventRemove } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Icon } from '@/components/Icon';
import { Avatar, Header, Press, Skeleton } from '@/components/kit';
import { Btn, Status, tap } from '@/components/ui';
import {
  FADEBAR_SPACE, FadeBar, ImageViewer, KB_BEHAVIOR, PaperChip, PaperSheet, PLABEL, Ruled, phoneFmt,
} from '@/components/profile/shared';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { pickPhoto } from '@/lib/photo';
import { K, useAct, useMe } from '@/lib/queries';
import type { User } from '@/lib/types';
import { useUI } from '@/store/ui';

const CITIES = ['Toshkent', 'Samarqand', 'Buxoro', 'Fargʻona', 'Namangan', 'Andijon', 'Xiva'];
const ABOUT_MAX = 300;
const WEB_INPUT = Platform.OS === 'web' ? { outlineStyle: 'none' as never } : null;
const INPUT = {
  height: 38, padding: 0, fontFamily: F.fell, fontSize: 19, color: C.paperInk,
  borderBottomWidth: 1.5, borderBottomColor: C.paperLine, ...WEB_INPUT,
} as const;

/** Screen 41 · Shaxsiy maʼlumotlar — design-ref/screens.html L294 */
export default function PEdit() {
  const t = useT();
  const me = useMe();
  if (me.data) return <Form u={me.data} />;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title={t('Shaxsiy maʼlumotlar')} />
      {me.error ? <Status error={me.error} onRetry={() => me.refetch()} /> : (
        <View style={{ padding: 22, gap: 22, alignItems: 'center' }}>
          <Skeleton w={112} h={112} r={56} />
          <Skeleton h={360} r={2} />
        </View>
      )}
    </View>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={PLABEL}>{label}</Text>
      {children}
      {!!error && (
        <Animated.Text entering={FadeIn.duration(160)} style={{ fontFamily: F.sansMedium, fontSize: 12, color: C.red }}>{error}</Animated.Text>
      )}
    </View>
  );
}

function Form({ u }: { u: User }) {
  const t = useT();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const confirm = useUI((s) => s.confirm);
  const scroll = useRef<ScrollViewInstance>(null);

  const [name, setName] = useState(u.name);
  const [surname, setSurname] = useState(u.surname);
  const [city, setCity] = useState(u.city || 'Toshkent');
  const [about, setAbout] = useState(u.about);
  const [profession, setProfession] = useState(u.profession);
  const [tried, setTried] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const [avatar, setAvatar] = useState<string | null>(u.avatar);
  const [uploading, setUploading] = useState(false);
  const [view, setView] = useState<string | null>(null);

  const save = useAct(api.me.update, [K.me]);
  const fullName = `${name} ${surname}`.trim() || u.name;
  const cities = CITIES.includes(city) ? CITIES : [...CITIES, city];

  const nameErr = !name.trim() ? t('Ismingizni yozing') : /\d/.test(name) ? t('Ismda raqam boʻlmasin') : '';
  const surErr = /\d/.test(surname) ? t('Familiyada raqam boʻlmasin') : '';
  const dirty = name !== u.name || surname !== u.surname || city !== (u.city || 'Toshkent') || about !== u.about || profession !== u.profession;

  const release = usePreventRemove(dirty && !leaving, ({ repeat }) => {
    confirm({
      title: t('Oʻzgarishlar saqlanmadi'),
      body: t('Chiqsangiz, kiritgan maʼlumotlaringiz yoʻqoladi.'),
      ok: t('CHIQISH'),
      cancel: t('QOLISH'),
      danger: true,
      onOk: () => { setLeaving(true); repeat(); },
    });
  });

  /** Photo is saved at once (separate from the form) so the preview is what the server has. */
  const setPhoto = async (next: string | null) => {
    const prev = avatar;
    setAvatar(next);
    setUploading(true);
    try {
      const nu = await api.me.update({ avatar: next });
      qc.setQueryData<User>(K.me, (old) => (old ? { ...old, avatar: nu.avatar } : nu));
      say(next ? t('Rasm yangilandi') : t('Rasm olib tashlandi'));
    } catch (e) {
      setAvatar(prev);
      say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi'));
    } finally {
      setUploading(false);
    }
  };

  const pick = async () => {
    if (uploading) return;
    const uri = await pickPhoto({ square: true, max: 512 }).catch(() => null);
    if (uri) setPhoto(uri);
  };

  const removePhoto = () => confirm({
    title: t('Rasmni olib tashlaysizmi?'),
    body: t('Profilda ismingiz bosh harflari koʻrinadi.'),
    ok: t('OLIB TASHLASH'),
    danger: true,
    onOk: () => setPhoto(null),
  });

  const onSave = () => {
    setTried(true);
    if (nameErr || surErr) {
      scroll.current?.scrollTo({ y: 120, animated: true });
      return say(nameErr || surErr);
    }
    save.mutate(
      { name: name.trim(), surname: surname.trim(), city, about: about.trim(), profession: profession.trim() },
      {
        onSuccess: (nu) => {
          qc.setQueryData<User>(K.me, nu);
          setLeaving(true);
          release();
          say(t('Maʼlumotlar saqlandi'));
          router.back();
        },
      },
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={KB_BEHAVIOR}>
        <Header title={t('Shaxsiy maʼlumotlar')} sub={t('Ustaga faqat ismingiz va xatingiz boradi.')} />
        <ScrollView
          ref={scroll}
          contentContainerStyle={{ paddingTop: 22, paddingHorizontal: 18, paddingBottom: FADEBAR_SPACE + 20, gap: 22 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* photo */}
          <Animated.View entering={FadeInDown.duration(260)} style={{ alignItems: 'center', gap: 12 }}>
            <View style={{ width: 112, height: 112 }}>
              <Press onPress={avatar ? () => setView(avatar) : pick} scale={0.95}
                accessibilityLabel={avatar ? t('Rasmni koʻrish') : t('Rasm qoʻyish')}
                style={{ width: 112, height: 112, borderRadius: 56, boxShadow: '0 0 40px rgba(255,200,120,.2)' }}>
                <Avatar uri={avatar} name={fullName} size={112} />
                {uploading && (
                  <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 56, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(15,11,9,.55)' }}>
                    <ActivityIndicator color={C.amber} />
                  </View>
                )}
              </Press>
              <Press onPress={pick} hitSlop={6} scale={0.9} accessibilityLabel={t('Rasmni oʻzgartirish')} style={{
                position: 'absolute', right: 0, bottom: 2, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center',
                backgroundColor: C.amber, borderWidth: 3, borderColor: C.bg,
              }}>
                <Icon name={avatar ? 'pencil' : 'plus'} size={15} color={C.onAmber} />
              </Press>
            </View>
            <View style={{ flexDirection: 'row', gap: 18 }}>
              <Pressable hitSlop={8} disabled={uploading} onPress={() => { tap(); pick(); }}>
                <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.5, color: C.amber }}>
                  {avatar ? t('RASMNI ALMASHTIRISH') : t('RASM QOʻYISH')}
                </Text>
              </Pressable>
              {!!avatar && (
                <Pressable hitSlop={8} disabled={uploading} onPress={() => { tap(); removePhoto(); }}>
                  <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.5, color: C.redPale }}>{t('OLIB TASHLASH')}</Text>
                </Pressable>
              )}
            </View>
          </Animated.View>

          {/* paper form */}
          <Animated.View entering={FadeInDown.delay(60).duration(260)}>
            <PaperSheet>
              <Field label={t('ISMINGIZ')} error={tried ? nameErr : ''}>
                <TextInput value={name} onChangeText={setName} maxLength={60} autoCapitalize="words" textContentType="givenName"
                  style={[INPUT, tried && nameErr ? { borderBottomColor: C.red } : null]} />
              </Field>

              <Field label={t('FAMILIYANGIZ')} error={tried ? surErr : ''}>
                <TextInput value={surname} onChangeText={setSurname} maxLength={60} autoCapitalize="words" textContentType="familyName"
                  placeholder={t('Ixtiyoriy')} placeholderTextColor="rgba(43,32,22,.35)"
                  style={[INPUT, tried && surErr ? { borderBottomColor: C.red } : null]} />
              </Field>

              <Field label={t('TELEFON RAQAM')}>
                <View style={{ height: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1.5, borderBottomColor: C.paperLine }}>
                  <Text style={{ fontFamily: F.monoBold, fontSize: 16, color: C.paperInk }}>{phoneFmt(u.phone)}</Text>
                  <Pressable hitSlop={10} onPress={() => { tap(); router.push('/chat'); }}>
                    <Text style={{ fontFamily: F.fellItalic, fontSize: 14, color: C.red, textDecorationLine: 'underline' }}>{t('Kotibiyat orqali')}</Text>
                  </Pressable>
                </View>
              </Field>

              <Field label={t('SHAHAR')}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingTop: 2 }}>
                  {cities.map((c) => <PaperChip key={c} label={t(c)} on={c === city} onPress={() => setCity(c)} />)}
                </View>
              </Field>

              <Field label={t('KASBINGIZ (MAXFIY)')}>
                <TextInput value={profession} onChangeText={setProfession} maxLength={120} style={INPUT}
                  placeholder={t('Masalan: muhandis, talaba')} placeholderTextColor="rgba(43,32,22,.35)" />
              </Field>

              <View style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={PLABEL}>{t('OʻZIM HAQIMDA')}</Text>
                  <Text style={{ fontFamily: F.mono, fontSize: 10, color: about.length > ABOUT_MAX - 30 ? C.red : C.paperMuted }}>{about.length}/{ABOUT_MAX}</Text>
                </View>
                <Ruled value={about} onChange={setAbout} rows={4} maxLength={ABOUT_MAX}
                  onFocus={() => setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 250)}
                  placeholder={t('Kasbingiz, qiziqishlaringiz — ustaga yordam beradi')} />
              </View>

              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ paddingTop: 2 }}><Icon name="eye-off" size={14} color={C.paperMuted} /></View>
                <Text style={{ flex: 1, fontFamily: F.fellItalic, fontSize: 13, lineHeight: 19.5, color: C.paperMuted }}>
                  {t('Telefon va lavozim faqat kotibiyatga koʻrinadi. Ustaga faqat ismingiz va xatingiz boradi.')}
                </Text>
              </View>
            </PaperSheet>
          </Animated.View>
        </ScrollView>

        <FadeBar>
          <Btn label={dirty ? t('SAQLASH') : t('OʻZGARISH YOʻQ')} onPress={onSave} loading={save.isPending} disabled={!dirty} icon={dirty ? 'check' : undefined} />
        </FadeBar>
      </KeyboardAvoidingView>
      <ImageViewer uri={view} onClose={() => setView(null)} />
    </View>
  );
}
