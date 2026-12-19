import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Icon } from '@/components/Icon';
import { IconBtn, Press } from '@/components/kit';
import { tap } from '@/components/ui';
import { C, F, R } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { K, queryClient } from '@/lib/queries';
import { usePrefs, useSession } from '@/store/session';
import { useUI } from '@/store/ui';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];
const RESEND = 60;

/** Screen 07 · SMS code — design-ref/screens.html L57 */
export default function Sms() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const say = useUI((s) => s.say);
  const { regName, regPhone: rawPhone, regInvite, regDevCode, setReg } = usePrefs();
  const regPhone = rawPhone.replace(/\D/g, '').slice(-9);
  const [code, setCode] = useState<string[]>([]);
  const [left, setLeft] = useState(RESEND);
  const [busy, setBusy] = useState(false);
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
      router.replace(r.isNew || !r.user.onboarded ? '/form' : '/home');
    } catch (e) {
      put([]);
      setError(t(e instanceof Error ? e.message : 'Xatolik yuz berdi'));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      shake.value = withSequence(
        withTiming(-10, { duration: 50 }), withTiming(10, { duration: 50 }),
        withTiming(-6, { duration: 50 }), withTiming(6, { duration: 50 }), withTiming(0, { duration: 50 }),
      );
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
    tap();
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
    tap();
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

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <View style={{ paddingTop: 8, paddingHorizontal: 20, flexDirection: 'row' }}>
        <IconBtn icon="arrow-left" onPress={() => (router.canGoBack() ? router.back() : router.replace('/reg'))} label={t('Orqaga')} />
      </View>

      <View style={{ paddingTop: 22, paddingHorizontal: 28, gap: 10 }}>
        <Text style={{ fontFamily: F.serif, fontSize: 36, lineHeight: 38, color: C.ink }}>{t('Toʻrt raqam')}</Text>
        <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 22, color: C.muted }}>
          {t('{p} raqamiga yubordik', { p: masked })}{'  '}
          <Text onPress={() => { tap(); if (router.canGoBack()) router.back(); else router.replace('/reg'); }} style={{ color: C.amber, textDecorationLine: 'underline' }}>
            {t('Raqamni oʻzgartirish')}
          </Text>
        </Text>
      </View>

      <Animated.View style={[{ marginTop: 32, marginHorizontal: 28, flexDirection: 'row', gap: 10 }, shakeSt]}>
        {[0, 1, 2, 3].map((i) => {
          const filled = i < code.length;
          const cur = i === code.length && !busy;
          return (
            <View key={i} style={{
              flex: 1, height: 84, alignItems: 'center', justifyContent: 'center', borderRadius: R.sm,
              backgroundColor: filled ? C.cream : C.surface2,
              boxShadow: error ? `inset 0 0 0 1.5px ${C.redPale}` : cur ? `inset 0 0 0 1.5px ${C.amber}` : undefined,
            }}>
              <Text style={{ fontFamily: F.block, fontSize: 40, color: C.ticketInk }}>{code[i] ?? ''}</Text>
              {cur && <View style={{ position: 'absolute', bottom: 18, width: 18, height: 2, backgroundColor: C.amber }} />}
              <View style={{ position: 'absolute', left: -7, top: '50%', marginTop: -7, width: 14, height: 14, borderRadius: 7, backgroundColor: C.bg }} />
              <View style={{ position: 'absolute', right: -7, top: '50%', marginTop: -7, width: 14, height: 14, borderRadius: 7, backgroundColor: C.bg }} />
            </View>
          );
        })}
      </Animated.View>

      <View style={{ marginTop: 18, marginHorizontal: 28, minHeight: 22, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {busy ? (
          <>
            <ActivityIndicator size="small" color={C.amber} />
            <Text style={{ fontFamily: F.mono, fontSize: 13, color: C.muted }}>{t('Tekshirilmoqda…')}</Text>
          </>
        ) : error ? (
          <Animated.View entering={FadeIn.duration(200)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="info" size={14} color={C.redPale} />
            <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: C.redPale }}>{error}</Text>
          </Animated.View>
        ) : left > 0 ? (
          <Text style={{ fontFamily: F.mono, fontSize: 13, color: C.dim }}>{t('Kodni qayta yuborish')} · {mm}</Text>
        ) : (
          <Pressable hitSlop={10} onPress={resend}>
            <Text style={{ fontFamily: F.mono, fontSize: 13, color: C.amber, textDecorationLine: 'underline' }}>{t('Kodni qayta yuborish')}</Text>
          </Pressable>
        )}
      </View>
      {!!error && left <= 0 && !busy && (
        <Pressable hitSlop={10} onPress={resend} style={{ marginTop: 10, marginHorizontal: 28 }}>
          <Text style={{ fontFamily: F.mono, fontSize: 13, color: C.amber, textDecorationLine: 'underline' }}>{t('Kodni qayta yuborish')}</Text>
        </Pressable>
      )}

      {!!devCode && (
        <Press onPress={() => typeDigits(devCode, [])} scale={0.96} accessibilityLabel={t('Test kodi: {c}', { c: devCode })}
          style={{ marginTop: 18, marginHorizontal: 28, alignSelf: 'flex-start', height: 34, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 17, borderWidth: 1, borderColor: C.amberRing, backgroundColor: 'rgba(228,182,115,.06)' }}>
          <Icon name="zap" size={13} color={C.amber} />
          <Text style={{ fontFamily: F.mono, fontSize: 12, color: C.amberSoft }}>{t('Test kodi: {c}', { c: devCode })} · {t('qoʻyish')}</Text>
        </Press>
      )}

      <View style={{ position: 'absolute', left: 14, right: 14, bottom: Math.max(28, ins.bottom + 8), flexDirection: 'row', flexWrap: 'wrap', rowGap: 4, opacity: busy ? 0.4 : 1 }}>
        {KEYS.map((k, i) => (
          <View key={i} style={{ width: '33.333%', paddingHorizontal: 2 }}>
            <Pressable
              disabled={!k || busy}
              onPress={() => press(k)}
              accessibilityLabel={k === '⌫' ? t('Oʻchirish') : k || undefined}
              style={({ pressed }) => ({ height: 58, borderRadius: R.md, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? 'rgba(228,182,115,.12)' : 'transparent' })}
            >
              {k === '⌫' ? <Icon name="arrow-left" size={22} color={C.ink} /> : <Text style={{ fontFamily: F.serif, fontSize: 28, color: C.ink }}>{k}</Text>}
            </Pressable>
          </View>
        ))}
      </View>
    </View>
  );
}
