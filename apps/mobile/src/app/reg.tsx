import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View, type TextInputInstance } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/v3/Backdrop';
import { IconBtn, Tap, Title } from '@/components/v3';
import { Cta, Ghost, Keypad, Mono } from '@/components/v3/auth/kit';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { openTelegramBot } from '@/lib/actions';
import { K, queryClient, useAuthMethods } from '@/lib/queries';
import type { User } from '@/lib/types';
import { usePrefs, useSession } from '@/store/session';
import { useUI } from '@/store/ui';
import { buzz } from '@/lib/haptics';

/** "904120412" → "90 412 04 12" */
const fmtPhone = (d: string) => [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' ');

/** Keep the 9 local digits; tolerate a pasted +998 prefix. */
const digitsOf = (s: string) => {
  let d = s.replace(/\D/g, '');
  if (d.length > 9 && d.startsWith('998')) d = d.slice(3);
  return d.slice(0, 9);
};

const CODES = /^(33|50|55|77|88|90|91|93|94|95|97|98|99|20|71)/;
/** Names for the chip only; a valid code without a name here just shows no chip. */
const OPERATORS: Record<string, string> = {
  '90': 'Beeline', '91': 'Beeline', '93': 'Ucell', '94': 'Ucell', '50': 'Ucell', '97': 'Mobiuz', '88': 'Mobiuz',
  '99': 'Uzmobile', '95': 'Uzmobile', '77': 'Uzmobile', '33': 'Humans', '98': 'Perfectum',
};

/** Phone number — artboard Kirish.dc.html, step 1. */
export default function Reg() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const say = useUI((s) => s.say);
  const draft = usePrefs();
  const [phone, setPhone] = useState(() => digitsOf(draft.regPhone));
  const [invite, setInvite] = useState(draft.regInvite);
  const [showInvite, setShowInvite] = useState(!!draft.regInvite);
  const [typing, setTyping] = useState(false); // system keyboard is up for the invite code
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const inviteRef = useRef<TextInputInstance>(null);

  // A finished member can only get here with the back gesture from inside the app.
  useFocusEffect(useCallback(() => {
    if (useSession.getState().token && queryClient.getQueryData<User>(K.me)?.onboarded) router.replace('/home');
  }, []));

  const change = (d: string) => { setPhone(d); setErr(''); };
  const press = (k: string) => {
    if (busy) return;
    if (k === '⌫') change(phone.slice(0, -1));
    else if (phone.length < 9) change(phone + k);
  };

  const methods = useAuthMethods().data;
  const bot = methods?.telegram;
  // without SMS the bot is the way in; with both, SMS stays first and the bot is the second button
  const botFirst = !!bot && !methods?.sms;

  const check = () => {
    const e = phone.length !== 9 ? t('Telefon raqam 9 ta raqamdan iborat boʻlsin') : !CODES.test(phone) ? t('Operator kodi notoʻgʻri') : '';
    setErr(e);
    if (e) {
      buzz('Warning');
    }
    return !e;
  };

  const keep = (devCode = '') => draft.setReg({
    // the name is asked on the anketa now; an old draft name only belongs to the same number
    regName: phone === digitsOf(draft.regPhone) ? draft.regName : '',
    regPhone: phone, regInvite: showInvite ? invite.trim().toUpperCase() : '', regDevCode: devCode,
  });

  const viaTelegram = () => {
    if (busy || !bot || !check()) return;
    keep();
    openTelegramBot(bot);
    router.push('/sms?via=telegram');
  };

  const viaSms = async () => {
    if (busy || !check()) return;
    setBusy(true);
    try {
      const r = await api.auth.otp('+998' + phone);
      keep(r.devCode);
      router.push('/sms');
    } catch (x) {
      say(t(x instanceof Error ? x.message : 'Xatolik yuz berdi'));
    } finally {
      setBusy(false);
    }
  };

  const submit = botFirst ? viaTelegram : viaSms;

  // web: physical keyboard and paste work without focusing anything
  const live = useRef({ press, submit, change });
  useEffect(() => { live.current = { press, submit, change }; });
  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const inField = (e: Event) => (e.target as HTMLElement | null)?.tagName === 'INPUT';
    const onKey = (e: KeyboardEvent) => {
      if (inField(e) || e.ctrlKey || e.metaKey) return;
      if (/^\d$/.test(e.key)) live.current.press(e.key);
      else if (e.key === 'Backspace') live.current.press('⌫');
    };
    const onPaste = (e: ClipboardEvent) => {
      const d = digitsOf(e.clipboardData?.getData('text') ?? '');
      if (!inField(e) && d) live.current.change(d);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('paste', onPaste);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('paste', onPaste); };
  }, []));

  const badCode = phone.length >= 2 && !CODES.test(phone);
  const ready = phone.length === 9 && !badCode;
  const op = OPERATORS[phone.slice(0, 2)];
  const problem = err || (badCode ? t('Operator kodi notoʻgʻri') : '');

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: P.bone }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Backdrop kind="city" />
      <StatusBar style="dark" />
      <View style={{ paddingTop: ins.top + 8, paddingHorizontal: 22, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconBtn icon="arrow-left" label={t('Orqaga')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <Mono>1 / 2</Mono>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 22, paddingBottom: 14 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Title a={t('Raqamingiz')} i={t('qani?')} size={40} />
        <Text style={{ fontFamily: TF.body, fontSize: 15, lineHeight: 22, color: P.ink2, marginTop: 10, maxWidth: 320 }}>{t('Eshik hamma uchun ochiq — taklif shart emas.')}</Text>

        <Animated.View entering={FadeInDown.delay(150).duration(420)} style={{ marginTop: 24, padding: 20, borderRadius: 26, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}` }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 20, color: P.meta }}>+998</Text>
            {/* real input for paste / autofill / caret; our own keypad replaces the system one */}
            <TextInput
              value={fmtPhone(phone)}
              onChangeText={(s) => change(digitsOf(s))}
              inputMode="none"
              showSoftInputOnFocus={false}
              onSubmitEditing={submit}
              autoComplete="tel"
              textContentType="telephoneNumber"
              accessibilityLabel={t('Telefon raqam')}
              placeholder="__ ___ __ __"
              placeholderTextColor={P.faint}
              maxLength={17}
              selectionColor={P.coffee}
              style={{ flex: 1, minWidth: 0, height: 42, padding: 0, fontFamily: TF.displaySemi, fontSize: 33, letterSpacing: -0.4, color: P.ink, outlineStyle: 'none' } as object}
            />
          </View>
          <View style={{ marginTop: 10, minHeight: 26, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {!!op || phone.length < 2 ? (
              <View style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: op ? P.ink : P.linen }}>
                <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: op ? P.onDark : P.ink2 }}>{op ?? t('Operator?')}</Text>
              </View>
            ) : null}
            <Text accessibilityLiveRegion="polite" style={{ flex: 1, fontFamily: problem ? TF.bodySemi : TF.body, fontSize: 12, lineHeight: 16, color: problem ? P.danger : P.meta }}>
              {problem || (ready ? t('Raqam toʻgʻri') : t('{n} ta raqam qoldi', { n: 9 - phone.length }))}
            </Text>
          </View>
        </Animated.View>

        {showInvite ? (
          <Animated.View entering={FadeInDown.delay(210).duration(320)} style={{ marginTop: 10, height: 56, paddingLeft: 20, paddingRight: 8, borderRadius: 22, backgroundColor: P.white, flexDirection: 'row', alignItems: 'center', gap: 10, boxShadow: `inset 0 0 0 1.5px ${typing ? P.coffee : P.hairline}` }}>
            <TextInput
              ref={inviteRef}
              value={invite}
              onChangeText={(s) => setInvite(s.toUpperCase())}
              onFocus={() => setTyping(true)}
              onBlur={() => setTyping(false)}
              onSubmitEditing={() => inviteRef.current?.blur()}
              returnKeyType="done"
              autoCapitalize="characters"
              autoCorrect={false}
              autoFocus={!invite}
              accessibilityLabel={t('Taklif kodi')}
              placeholder="DOST-…"
              placeholderTextColor={P.faint}
              selectionColor={P.coffee}
              style={{ flex: 1, minWidth: 0, height: 44, padding: 0, fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: 16, letterSpacing: 0.2, color: P.ink, outlineStyle: 'none' } as object}
            />
            <Tap onPress={() => { setShowInvite(false); setInvite(''); setTyping(false); }} label={t('Bekor qilish')} style={{ height: 44, paddingHorizontal: 12, justifyContent: 'center' }}>
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.coffee }}>{t('Bekor qilish')}</Text>
            </Tap>
          </Animated.View>
        ) : (
          <Tap role="link" onPress={() => setShowInvite(true)} label={t('Taklif kodingiz bormi?')} style={{ alignSelf: 'flex-start', marginTop: 6, paddingVertical: 10, paddingHorizontal: 4 }}>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.coffee }}>{t('Taklif kodingiz bormi?')}</Text>
          </Tap>
        )}
      </ScrollView>

      <View style={{ paddingHorizontal: 22, paddingBottom: Math.max(ins.bottom, 12) + (typing ? 4 : 22) }}>
        {/* the system keyboard needs the room while the invite code is typed */}
        {!(typing && Platform.OS !== 'web') && <Keypad onKey={press} disabled={busy} style={{ marginBottom: 18 }} />}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Cta label={botFirst ? t('Telegram orqali kod olish') : t('Kod olish')} icon={botFirst ? 'send' : undefined} onPress={submit} ready={ready} loading={busy} arrow={false} style={{ flex: 1 }} />
          {!!bot && !botFirst && <Ghost icon="send" label={t('Telegram orqali kod olish')} text="Telegram" onPress={viaTelegram} disabled={busy} style={{ flex: 1 }} />}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
