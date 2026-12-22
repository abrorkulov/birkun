import { useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { router, usePreventRemove } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Icon } from '@/components/Icon';
import { KB_BEHAVIOR, phoneFmt } from '@/lib/account';
import { BottomBar, Btn, Header, Skeleton, Status, Tap } from '@/components/v3';
import { Avatar, BAR_SPACE, Crumb, Fill, ImageViewer, PAD, Ring } from '@/components/v3/profile/kit';
import { G, P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { pickPhoto } from '@/lib/photo';
import { K, useAct, useMe } from '@/lib/queries';
import type { User } from '@/lib/types';
import { useUI } from '@/store/ui';

const CITIES = ['Toshkent', 'Samarqand', 'Buxoro', 'Fargʻona', 'Namangan', 'Andijon', 'Xiva'];
const ABOUT_MAX = 300;
const WEB_INPUT = Platform.OS === 'web' ? { outlineStyle: 'none' as never } : null;
const LABEL = { fontFamily: TF.body, fontSize: 12, color: P.meta } as const;
const INPUT = { padding: 0, fontFamily: TF.bodyMed, fontSize: 16, color: P.ink, ...WEB_INPUT } as const;
const CARD = { marginHorizontal: PAD, borderRadius: 24, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}` } as const;

/** Personal data: PATCH /me, live "how the master sees you" preview, count of changed fields. */
export default function PEdit() {
  const t = useT();
  const me = useMe();
  if (me.data) return <Form u={me.data} />;
  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <StatusBar style="dark" />
      <Header><Crumb top={t('Pasport')} title={t('Profilni tahrirlash')} /></Header>
      {me.error ? <Status error={me.error} onRetry={() => me.refetch()} /> : (
        <View style={{ padding: PAD, gap: 18 }}>
          <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}><Skeleton w={92} h={92} r={46} /><Skeleton w={150} h={40} r={12} /></View>
          <Skeleton h={96} r={24} />
          <Skeleton h={300} r={24} />
        </View>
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
  const [showProf, setShowProf] = useState(false);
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
  const changed = [name !== u.name, surname !== u.surname, city !== (u.city || 'Toshkent'), about !== u.about, profession !== u.profession].filter(Boolean).length;
  const dirty = changed > 0;
  // how full the profile is: photo, name, surname, city, about
  const filled = [!!avatar, !!name.trim(), !!surname.trim(), !!city, !!about.trim()].filter(Boolean).length / 5;
  // the master sees the first name, the initial of the surname and the city only
  const publicName = `${name.trim() || u.name}${surname.trim() ? ` ${surname.trim()[0]}.` : ''} · ${t(city)}`;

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
      scroll.current?.scrollTo({ y: 200, animated: true });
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

  const bad = tried && (!!nameErr || !!surErr);
  const btnLabel = bad ? t('Ism va familiya kerak') : dirty ? t('Saqlash · {n} ta oʻzgarish', { n: changed }) : t('Oʻzgarish yoʻq');

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={KB_BEHAVIOR}>
        <Header right={
          <View style={{ height: 30, borderRadius: 15, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: dirty ? '#F3E3D3' : P.linen }}>
            {dirty && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: P.terra }} />}
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: dirty ? '#7A4A2A' : P.ink2 }}>{dirty ? t('{n} ta oʻzgarish', { n: changed }) : t('Saqlangan')}</Text>
          </View>
        }>
          <Crumb top={t('Pasport')} title={t('Profilni tahrirlash')} />
        </Header>
        <ScrollView
          ref={scroll}
          contentContainerStyle={{ paddingTop: 18, paddingBottom: BAR_SPACE + 10 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* photo */}
          <Animated.View entering={FadeInDown.duration(240)} style={{ paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', gap: 18 }}>
            <View style={{ width: 92, height: 92 }}>
              <Ring size={92} stroke={4} value={filled} color={P.coffee} track={P.linen}>
                <Tap onPress={avatar ? () => setView(avatar) : pick} label={avatar ? t('Rasmni koʻrish') : t('Rasm qoʻyish')} style={{ width: 76, height: 76, borderRadius: 38 }}>
                  <Avatar uri={avatar} name={fullName} size={76} />
                  {uploading && (
                    <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 38, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(46,33,26,.45)' }}>
                      <ActivityIndicator color={P.onDark} />
                    </View>
                  )}
                </Tap>
              </Ring>
              <Tap onPress={pick} label={t('Rasmni oʻzgartirish')} disabled={uploading} style={{
                position: 'absolute', right: -6, bottom: -6, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
                backgroundColor: P.ink, borderWidth: 3, borderColor: P.bone,
              }}>
                <Icon name="camera" size={18} color={P.onDark} />
              </Tap>
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 15, color: P.ink }}>{t('Profil rasmi')}</Text>
              <Text style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 17, color: P.meta }}>{t('Profil {p}% toʻldirilgan. Rasm ustaga xatingiz bilan birga boradi.', { p: Math.round(filled * 100) })}</Text>
              {!!avatar && (
                <Pressable hitSlop={8} disabled={uploading} onPress={removePhoto} accessibilityRole="button" style={{ alignSelf: 'flex-start', paddingVertical: 4 }}>
                  <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.danger }}>{t('Rasmni olib tashlash')}</Text>
                </Pressable>
              )}
            </View>
          </Animated.View>

          {/* what the master sees */}
          <Animated.View entering={FadeInDown.delay(40).duration(240)} style={{ marginTop: 20, marginHorizontal: PAD, borderRadius: 24, overflow: 'hidden', paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Fill color={G.premium} />
            <View pointerEvents="none" style={{ position: 'absolute', right: -40, top: -50, width: 150, height: 150, borderRadius: 75, borderWidth: 22, borderColor: 'rgba(231,203,169,.07)' }} />
            <Avatar uri={avatar} name={fullName} size={40} />
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <Text style={{ fontFamily: TF.bodyBold, fontSize: 10, letterSpacing: 0.2, color: P.latte }}>{t('USTA SIZNI SHUNDAY KOʻRADI')}</Text>
              <Text numberOfLines={1} style={{ fontFamily: TF.displaySemi, fontSize: 19, color: P.onDark }}>{publicName}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name="eye-off" size={13} color={P.onDark2} />
                <Text numberOfLines={1} style={{ flex: 1, fontFamily: TF.body, fontSize: 12, color: P.onDark2 }}>{t('Kasb va familiya yashirin')}</Text>
              </View>
            </View>
          </Animated.View>

          {/* form */}
          <Animated.View entering={FadeInDown.delay(80).duration(240)} style={[CARD, { marginTop: 14 }]}>
            <View style={{ flexDirection: 'row' }}>
              <View style={{ flex: 1, minHeight: 64, paddingHorizontal: 16, paddingVertical: 10, gap: 4, justifyContent: 'center' }}>
                <Text style={[LABEL, tried && nameErr ? { color: P.danger } : null]}>{t('Ism')}</Text>
                <TextInput value={name} onChangeText={setName} maxLength={60} autoCapitalize="words" textContentType="givenName" accessibilityLabel={t('Ism')} style={INPUT} />
              </View>
              <View style={{ width: 1, backgroundColor: P.lineSoft }} />
              <View style={{ flex: 1, minHeight: 64, paddingHorizontal: 16, paddingVertical: 10, gap: 4, justifyContent: 'center' }}>
                <Text style={[LABEL, tried && surErr ? { color: P.danger } : null]}>{t('Familiya')}</Text>
                <TextInput value={surname} onChangeText={setSurname} maxLength={60} autoCapitalize="words" textContentType="familyName" accessibilityLabel={t('Familiya')}
                  placeholder={t('Ixtiyoriy')} placeholderTextColor={P.faint} style={INPUT} />
              </View>
            </View>
            {tried && (!!nameErr || !!surErr) && (
              <Animated.Text entering={FadeIn.duration(160)} style={{ paddingHorizontal: 16, paddingBottom: 8, fontFamily: TF.bodyMed, fontSize: 12, color: P.danger }}>{nameErr || surErr}</Animated.Text>
            )}

            <View style={{ borderTopWidth: 1, borderTopColor: P.lineSoft, paddingVertical: 12, gap: 8 }}>
              <Text style={[LABEL, { paddingHorizontal: 16 }]}>{t('Shahar')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 16, gap: 6 }}>
                {cities.map((c) => {
                  const on = c === city;
                  return (
                    <Tap key={c} onPress={() => setCity(c)} label={t(c)} selected={on} scale={0.95}
                      style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, justifyContent: 'center', backgroundColor: on ? P.ink : P.bone, borderWidth: on ? 0 : 1, borderColor: P.line }}>
                      <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: on ? P.onDark : P.ink }}>{t(c)}</Text>
                    </Tap>
                  );
                })}
              </ScrollView>
            </View>

            <View style={{ borderTopWidth: 1, borderTopColor: P.lineSoft, minHeight: 64, paddingLeft: 16, paddingRight: 10, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1, gap: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={LABEL}>{t('Hozirgi kasbingiz')}</Text>
                  <View style={{ height: 18, borderRadius: 9, paddingHorizontal: 7, justifyContent: 'center', backgroundColor: P.linen }}>
                    <Text style={{ fontFamily: TF.bodyBold, fontSize: 10, letterSpacing: 0.2, color: P.coffee }}>{t('SIR')}</Text>
                  </View>
                </View>
                <TextInput value={profession} onChangeText={setProfession} maxLength={120} secureTextEntry={!showProf && !!profession}
                  accessibilityLabel={t('Hozirgi kasbingiz')} placeholder={t('Masalan: muhandis, talaba')} placeholderTextColor={P.faint} style={INPUT} />
              </View>
              <Tap onPress={() => setShowProf((v) => !v)} label={showProf ? t('Yashirish') : t('Koʻrsatish')}
                style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: P.bone }}>
                <Icon name={showProf ? 'eye-off' : 'eye'} size={18} color={P.ink2} />
              </Tap>
            </View>
            <Text style={{ paddingHorizontal: 16, paddingBottom: 14, fontFamily: TF.body, fontSize: 12, lineHeight: 17, color: P.meta }}>
              {t('Kasbingizni faqat kotibiyat koʻradi — usta xatingizni kasbsiz, adolatli oʻqiydi.')}
            </Text>
          </Animated.View>

          {/* phone */}
          <View style={[CARD, { marginTop: 14, minHeight: 64, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={LABEL}>{t('Telefon raqami')}</Text>
              <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: 14, color: P.ink }}>{phoneFmt(u.phone)}</Text>
            </View>
            <Tap onPress={() => router.push('/chat')} label={t('Kotibiyat orqali')} style={{ height: 32, borderRadius: 16, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: P.linen }}>
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.ink }}>{t('Kotibiyat orqali')}</Text>
            </Tap>
          </View>

          {/* about */}
          <View style={[CARD, { marginTop: 14, padding: 16, gap: 8 }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={LABEL}>{t('Oʻzim haqimda')}</Text>
              <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: about.length > ABOUT_MAX - 30 ? P.terra : P.meta }}>{about.length}/{ABOUT_MAX}</Text>
            </View>
            <TextInput value={about} onChangeText={setAbout} maxLength={ABOUT_MAX} multiline accessibilityLabel={t('Oʻzim haqimda')}
              onFocus={() => setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 250)}
              placeholder={t('Kasbingiz, qiziqishlaringiz — ustaga yordam beradi')} placeholderTextColor={P.faint}
              style={{ minHeight: 92, padding: 0, fontFamily: TF.body, fontSize: 15, lineHeight: 22, color: P.ink, textAlignVertical: 'top', ...WEB_INPUT }} />
            <View style={{ height: 3, borderRadius: 2, backgroundColor: P.linen, overflow: 'hidden' }}>
              <View style={{ height: 3, width: `${Math.min(100, (about.length / ABOUT_MAX) * 100)}%`, backgroundColor: about.length > ABOUT_MAX - 30 ? P.terra : P.coffee }} />
            </View>
          </View>

          <View style={{ marginTop: 16, marginHorizontal: PAD + 4, flexDirection: 'row', gap: 8 }}>
            <View style={{ paddingTop: 2 }}><Icon name="eye-off" size={14} color={P.meta} /></View>
            <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 12, lineHeight: 18, color: P.meta }}>
              {t('Telefon va lavozim faqat kotibiyatga koʻrinadi. Ustaga faqat ismingiz va xatingiz boradi.')}
            </Text>
          </View>
        </ScrollView>

        <BottomBar>
          <Btn label={btnLabel} onPress={onSave} loading={save.isPending} disabled={!dirty} kind="ink" iconRight="check" />
        </BottomBar>
      </KeyboardAvoidingView>
      <ImageViewer uri={view} onClose={() => setView(null)} />
    </View>
  );
}
