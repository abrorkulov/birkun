import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { IconBtn, Tap, Title } from '@/components/v3';
import { Cta, Keypad, Mono } from '@/components/v3/auth/kit';
import { flushInterests } from '@/components/v3/auth/interests';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { K, queryClient } from '@/lib/queries';
import { usePrefs, useSession } from '@/store/session';
import { useUI } from '@/store/ui';

const RESEND = 60;

/** SMS code — artboard Kirish.dc.html, step 2. */
export default function Sms() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const say = useUI((s) => s.say);
  const { regName, regPhone: rawPhone, regInvite, regDevCode, setReg } = usePrefs();
  const regPhone = rawPhone.replace(/\D/g, '').slice(-9);
  const [code, setCode] = useState<string[]>([]);
  const [left, setLeft] = useState(RESEND);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [devCode, setDevCode] = useState(regDevCode);
  const busyRef = useRef(false);
  const shake = useSharedValue(0);
  const shakeSt = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  useEffect(() => {
    if (!regPhone) router.replace('/reg');
  }, [regPhone]);

  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((v) => v - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  const phone = '+998' + regPhone;
  const masked = `+998 ${regPhone.slice(0, 2)} ••• •• ${regPhone.slice(7, 9)}`;

  const verify = async (c: string) => {
    busyRef.current = true;
    setBusy(true);
    try {
      const r = await api.auth.verify({ phone, code: c, name: regName || undefined, inviteCode: regInvite || undefined });
      // Cached data belongs to the previous session and must not flash after account switching.
      queryClient.clear();
      useSession.getState().setToken(r.token);
      queryClient.setQueryData(K.me, r.user);
      setReg({ regInvite: '' });
      setReg({ regDevCode: '' });
      setDone(true);
      const toForm = r.isNew || !r.user.onboarded;
      // the anketa sends the picked interests with its own PATCH
      if (!toForm) flushInterests();
      router.replace(toForm ? '/form' : '/home');
    } catch (e) {
      put([]);
      setError(t(e instanceof Error ? e.message : 'Xatolik yuz berdi'));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      shake.set(withSequence(
        withTiming(-10, { duration: 50 }), withTiming(10, { duration: 50 }),
        withTiming(-6, { duration: 50 }), withTiming(6, { duration: 50 }), withTiming(0, { duration: 50 }),
      ));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  /** code mirror so rapid key presses (or a paste) never see a stale state */
  const codeRef = useRef<string[]>([]);
  const put = (next: string[]) => { codeRef.current = next; setCode(next); };

  const typeDigits = (digits: string, base = codeRef.current) => {
    if (busyRef.current) return;
    setError('');
    const next = [...base, ...digits.replace(/\D/g, '').split('')].slice(0, 4);
    put(next);
    if (next.length === 4 && base.length < 4) verify(next.join(''));
  };

  const press = (k: string) => {
    if (!k || busyRef.current) return;
    if (k === '⌫') { setError(''); put(codeRef.current.slice(0, -1)); return; }
    typeDigits(k);
  };

  // web: physical keyboard and paste
  const pressRef = useRef({ press, typeDigits });
  useEffect(() => { pressRef.current = { press, typeDigits }; });
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) pressRef.current.press(e.key);
      else if (e.key === 'Backspace') pressRef.current.press('⌫');
    };
    const onPaste = (e: ClipboardEvent) => {
      const txt = e.clipboardData?.getData('text') ?? '';
      if (/\d/.test(txt)) pressRef.current.typeDigits(txt);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('paste', onPaste);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('paste', onPaste); };
  }, []);

  const resend = async () => {
    setLeft(RESEND);
    setError('');
    try {
      const r = await api.auth.otp(phone);
      if (r.devCode) setDevCode(r.devCode);
      say(t('Kod qayta yuborildi'));
    } catch (e) {
      setLeft(0);
      say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi'));
    }
  };

  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;

  const change = () => (router.canGoBack() ? router.back() : router.replace('/reg'));
  const full = code.length === 4;

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <StatusBar style="dark" />
      <View style={{ paddingTop: ins.top + 8, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconBtn icon="arrow-left" label={t('Orqaga')} onPress={change} />
        <Mono>2 / 2</Mono>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 22, paddingBottom: 14 }} showsVerticalScrollIndicator={false}>
        <Title a={t('Kodni')} i={t('kiriting')} />
        <Text style={{ fontFamily: TF.body, fontSize: 15, lineHeight: 21, color: P.ink2, marginTop: 10 }}>
          {t('{p} raqamiga SMS yubordik.', { p: masked })}{' '}
          <Text accessibilityRole="link" onPress={change} style={{ fontFamily: TF.bodySemi, color: P.coffee, textDecorationLine: 'underline' }}>{t('Raqamni oʻzgartirish')}</Text>
        </Text>

        <Animated.View accessible accessibilityLiveRegion="polite" accessibilityLabel={t('{n} / 4 raqam kiritildi', { n: code.length })} style={[{ marginTop: 26, flexDirection: 'row', gap: 10 }, shakeSt]}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={{
              flex: 1, height: 80, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: full ? P.ink : P.white,
              boxShadow: error ? `inset 0 0 0 2px ${P.danger}` : !full && i === code.length ? `inset 0 0 0 2px ${P.coffee}` : `0 1px 0 ${P.hairline}`,
            }}>
              <Text style={{ fontFamily: TF.displaySemi, fontSize: 34, color: full ? P.onDark : P.ink }}>{code[i] ?? ''}</Text>
            </View>
          ))}
        </Animated.View>

        <View style={{ marginTop: 6, minHeight: 40, justifyContent: 'center' }}>
          {done ? <Hint color={P.coffee}>{t('Tasdiqlandi — xush kelibsiz!')}</Hint>
            : busy ? <Hint>{t('Tekshirilmoqda…')}</Hint>
              : error ? <Hint color={P.danger}>{error}</Hint>
                : left > 0 ? <Hint>{t('Qayta yuborish')} · {mm}</Hint> : null}
          {left <= 0 && !busy && !done && (
            <Tap role="link" onPress={resend} label={t('Kodni qayta yuborish')} style={{ alignSelf: 'flex-start', paddingVertical: 10 }}>
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.coffee, textDecorationLine: 'underline' }}>{t('Kodni qayta yuborish')}</Text>
            </Tap>
          )}
        </View>

        {!!devCode && !busy && !done && (
          <Tap onPress={() => typeDigits(devCode, [])} label={t('Test kodi: {c}', { c: devCode })}
            style={{ alignSelf: 'flex-start', minHeight: 36, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 18, backgroundColor: P.linen }}>
            <Text style={{ fontFamily: TF.mono, fontSize: 12, color: P.walnut }}>{t('Test kodi: {c}', { c: devCode })} · {t('qoʻyish')}</Text>
          </Tap>
        )}
      </ScrollView>

      <View style={{ paddingHorizontal: 22, paddingBottom: Math.max(ins.bottom, 12) + 22 }}>
        <Keypad onKey={press} disabled={busy || done} style={{ marginBottom: 18 }} />
        <Cta label={t('Tasdiqlash')} loading={busy} ready={full} arrow={false}
          onPress={() => (codeRef.current.length === 4 ? verify(codeRef.current.join('')) : setError(t('Toʻrt raqamni toʻliq kiriting')))} />
      </View>
    </View>
  );
}

function Hint({ children, color = P.meta }: { children: ReactNode; color?: string }) {
  return <Text accessibilityLiveRegion="polite" style={{ fontFamily: TF.bodySemi, fontSize: 14, lineHeight: 19, color }}>{children}</Text>;
}
