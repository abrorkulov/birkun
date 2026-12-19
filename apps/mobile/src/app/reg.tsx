import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance, type TextInputInstance } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Radial } from '@/components/Gradients';
import { Flap, PaperBg, WaxSeal } from '@/components/Paper';
import { Btn, tap } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { usePrefs } from '@/store/session';
import { useUI } from '@/store/ui';
import * as Haptics from 'expo-haptics';
import { useFrame } from '@/lib/frame';

/** "904120412" → "90 412 04 12" */
const fmtPhone = (d: string) => [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' ');

/** Keep the 9 local digits; tolerate a pasted +998 prefix. */
const digitsOf = (s: string) => {
  let d = s.replace(/\D/g, '');
  if (d.length > 9 && d.startsWith('998')) d = d.slice(3);
  return d.slice(0, 9);
};

const ENV_H = 436;
const INVITE_H = 64;

const label = { fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.62, color: C.paperMuted } as const;
const errSt = { fontFamily: F.sansMedium, fontSize: 11, color: C.red, marginTop: 2 } as const;

/** Screen 06 · Registration — design-ref/screens.html L46 */
export default function Reg() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { width: W } = useFrame();
  const say = useUI((s) => s.say);
  const draft = usePrefs();
  const [name, setName] = useState(draft.regName);
  const [phone, setPhone] = useState(() => digitsOf(draft.regPhone));
  const [invite, setInvite] = useState(draft.regInvite);
  const [showInvite, setShowInvite] = useState(!!draft.regInvite);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ name?: string; phone?: string }>({});
  const scroll = useRef<ScrollViewInstance>(null);
  const phoneRef = useRef<TextInputInstance>(null);

  const envW = Math.min(310, W - 40);
  const envH = ENV_H + (showInvite ? INVITE_H : 0) + (err.name ? 16 : 0) + (err.phone ? 16 : 0);
  const reveal = () => setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 250);

  const submit = async () => {
    const n = name.trim();
    const e: { name?: string; phone?: string } = {};
    if (n.length < 2) e.name = t('Ismingizni yozing');
    if (phone.length !== 9) e.phone = t('Telefon raqam 9 ta raqamdan iborat boʻlsin');
    else if (!/^(33|50|55|77|88|90|91|93|94|95|97|98|99|20|71)/.test(phone)) e.phone = t('Operator kodi notoʻgʻri');
    setErr(e);
    if (e.name || e.phone) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      return;
    }
    setBusy(true);
    try {
      const r = await api.auth.otp('+998' + phone);
      draft.setReg({ regName: n, regPhone: phone, regInvite: showInvite ? invite.trim().toUpperCase() : '' });
      router.push(r.devCode ? `/sms?dev=${r.devCode}` : '/sms');
    } catch (e) {
      say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#170809' }}>
      <Radial cx={0.5} cy={0.3} rx={1.2} ry={0.7} stops={[['#3d171a', 0], ['#170809', 0.75], ['#170809', 1]]} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          ref={scroll}
          contentContainerStyle={{ flexGrow: 1, paddingTop: ins.top, paddingBottom: Math.max(12, ins.bottom - 8) }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ paddingTop: 24, paddingHorizontal: 28, gap: 8 }}>
            <Text style={{ fontFamily: F.fellItalic, fontSize: 16, color: '#c9a17a' }}>{t('Eshik hamma uchun ochiq')}</Text>
            <Text style={{ fontFamily: F.fell, fontSize: 36, lineHeight: 38, color: C.ink }}>{t('Xatingizni oling')}</Text>
          </View>

          {/* envelope */}
          <View style={{
            alignSelf: 'center', marginTop: 40, width: envW, height: envH,
            boxShadow: '0 30px 40px -18px rgba(0,0,0,.85), inset 0 0 50px rgba(120,80,40,.12)',
          }}>
            <PaperBg angle={175} />
            <Flap width={envW} height={190} />
            <WaxSeal size={80} style={{ position: 'absolute', top: 150, left: envW / 2 - 40, boxShadow: '0 5px 10px rgba(0,0,0,.45), inset 0 0 0 6px rgba(0,0,0,.15)' }} />

            <View style={{ position: 'absolute', left: 26, right: 26, top: 250, gap: 12 }}>
              <View style={{ gap: 6 }}>
                <Text style={label}>{t('ISMINGIZ')}</Text>
                <TextInput
                  value={name}
                  onChangeText={(v) => { setName(v); if (err.name) setErr((x) => ({ ...x, name: undefined })); }}
                  maxLength={40}
                  onFocus={reveal}
                  autoCapitalize="words"
                  autoComplete="name"
                  textContentType="givenName"
                  returnKeyType="next"
                  onSubmitEditing={() => phoneRef.current?.focus()}
                  submitBehavior="submit"
                  selectionColor={C.red}
                  style={{ height: 34, padding: 0, fontFamily: F.fell, fontSize: 18, color: C.paperInk, borderBottomWidth: 1.5, borderBottomColor: err.name ? C.red : C.paperLine, outlineStyle: 'none' } as object}
                />
                {!!err.name && <Text style={errSt}>{err.name}</Text>}
              </View>
              <View style={{ gap: 6 }}>
                <Text style={label}>{t('TELEFON RAQAM')}</Text>
                <Pressable onPress={() => phoneRef.current?.focus()}
                  style={{ height: 34, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1.5, borderBottomColor: C.red }}>
                  <Text style={{ fontFamily: F.monoBold, fontSize: 17, color: C.paperMuted }}>+998</Text>
                  <TextInput
                    ref={phoneRef}
                    value={fmtPhone(phone)}
                    onChangeText={(s) => { setPhone(digitsOf(s)); if (err.phone) setErr((x) => ({ ...x, phone: undefined })); }}
                    returnKeyType="done"
                    onSubmitEditing={submit}
                    onFocus={reveal}
                    keyboardType="phone-pad"
                    autoComplete="tel"
                    textContentType="telephoneNumber"
                    placeholder="90 412 04 12"
                    placeholderTextColor="rgba(43,32,22,.3)"
                    maxLength={14}
                    selectionColor={C.red}
                    style={{ flex: 1, height: 34, padding: 0, fontFamily: F.monoBold, fontSize: 17, color: C.paperInk, outlineStyle: 'none' } as object}
                  />
                  {phone.length === 9 && !err.phone && <Icon name="check" size={16} color={C.green} />}
                </Pressable>
                {!!err.phone && <Text style={errSt}>{err.phone}</Text>}
              </View>
              {showInvite ? (
                <View style={{ gap: 6 }}>
                  <Text style={label}>{t('TAKLIF KODI')}</Text>
                  <TextInput
                    value={invite}
                    onChangeText={(s) => setInvite(s.toUpperCase())}
                    onFocus={reveal}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    autoFocus={!invite}
                    placeholder="DOST-…"
                    placeholderTextColor="rgba(43,32,22,.3)"
                    selectionColor={C.red}
                    style={{ height: 34, padding: 0, fontFamily: F.monoBold, fontSize: 15, letterSpacing: 1.5, color: C.paperInk, borderBottomWidth: 1.5, borderBottomColor: C.paperLine, outlineStyle: 'none' } as object}
                  />
                </View>
              ) : null}
              <Text style={{ fontFamily: F.fellItalic, fontSize: 13, lineHeight: 19, color: C.paperMuted }}>
                {t('Taklif shart emas — har kim roʻyxatdan oʻta oladi.')}
              </Text>
            </View>
          </View>

          <View style={{ flex: 1, minHeight: 24 }} />

          <Btn kind="cream" label={t('ROʻYXATDAN OʻTISH')} loading={busy} onPress={submit} style={{ marginHorizontal: 24 }} />

          <Text style={{ marginTop: 15, textAlign: 'center', fontFamily: F.fellItalic, fontSize: 13, color: '#c9a17a' }}>
            {t('Taklif kodingiz bormi?')}{' '}
            <Text
              onPress={() => { tap(); setShowInvite((v) => !v); if (showInvite) setInvite(''); }}
              style={{ textDecorationLine: 'underline' }}
              suppressHighlighting
            >
              {showInvite ? t('Bekor qilish') : t('Kiritish')}
            </Text>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
