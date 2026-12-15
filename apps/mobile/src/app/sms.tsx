import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Icon } from '@/components/Icon';
import { tap } from '@/components/ui';
import { C, F } from '@/theme';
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
  const { regName, regPhone: rawPhone, regInvite, setReg } = usePrefs();
  const regPhone = rawPhone.replace(/\D/g, '').slice(-9);
  const [code, setCode] = useState<string[]>([]);
  const [left, setLeft] = useState(RESEND);
  const busy = useRef(false);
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
    busy.current = true;
    try {
      const r = await api.auth.verify({ phone, code: c, name: regName || undefined, inviteCode: regInvite || undefined });
      useSession.getState().setToken(r.token);
      queryClient.setQueryData(K.me, r.user);
      setReg({ regInvite: '' });
      router.replace(r.isNew || !r.user.onboarded ? '/form' : '/home');
    } catch (e) {
      setCode([]);
      say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi'));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      shake.value = withSequence(
        withTiming(-10, { duration: 50 }), withTiming(10, { duration: 50 }),
        withTiming(-6, { duration: 50 }), withTiming(6, { duration: 50 }), withTiming(0, { duration: 50 }),
      );
    } finally {
      busy.current = false;
    }
  };

  const press = (k: string) => {
    if (!k || busy.current) return;
    tap();
    if (k === '⌫') return setCode((c) => c.slice(0, -1));
    if (code.length >= 4) return;
    const next = [...code, k];
    setCode(next);
    if (next.length === 4) verify(next.join(''));
  };

  const resend = async () => {
    tap();
    setLeft(RESEND);
    try {
      const r = await api.auth.otp(phone);
      if (r.devCode) say(t('Test kodi: {c}', { c: r.devCode }));
      else say(t('Kod qayta yuborildi'));
    } catch (e) {
      setLeft(0);
      say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi'));
    }
  };

  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <View style={{ paddingTop: 16, paddingHorizontal: 24, flexDirection: 'row' }}>
        <Pressable hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace('/reg'))}>
          <Icon name="arrow-left" size={22} />
        </Pressable>
      </View>

      <View style={{ paddingTop: 28, paddingHorizontal: 28, gap: 10 }}>
        <Text style={{ fontFamily: F.serif, fontSize: 36, lineHeight: 38, color: C.ink }}>{t('Toʻrt raqam')}</Text>
        <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 22, color: C.muted }}>{t('{p} raqamiga yubordik', { p: masked })}</Text>
      </View>

      <Animated.View style={[{ marginTop: 36, marginHorizontal: 28, flexDirection: 'row', gap: 10 }, shakeSt]}>
        {[0, 1, 2, 3].map((i) => {
          const filled = i < code.length;
          return (
            <View key={i} style={{
              flex: 1, height: 84, alignItems: 'center', justifyContent: 'center', borderRadius: 4,
              backgroundColor: filled ? C.cream : C.surface2,
              boxShadow: i === code.length ? `inset 0 0 0 1.5px ${C.amber}` : undefined,
            }}>
              <Text style={{ fontFamily: F.block, fontSize: 40, color: C.ticketInk }}>{code[i] ?? ''}</Text>
              <View style={{ position: 'absolute', left: -7, top: '50%', marginTop: -7, width: 14, height: 14, borderRadius: 7, backgroundColor: C.bg }} />
              <View style={{ position: 'absolute', right: -7, top: '50%', marginTop: -7, width: 14, height: 14, borderRadius: 7, backgroundColor: C.bg }} />
            </View>
          );
        })}
      </Animated.View>

      <View style={{ marginTop: 18, marginHorizontal: 28, flexDirection: 'row' }}>
        {left > 0 ? (
          <Text style={{ fontFamily: F.mono, fontSize: 13, color: C.dim }}>{t('Kodni kiriting')} · {mm}</Text>
        ) : (
          <Pressable hitSlop={10} onPress={resend}>
            <Text style={{ fontFamily: F.mono, fontSize: 13, color: C.amber, textDecorationLine: 'underline' }}>{t('Kodni qayta yuborish')}</Text>
          </Pressable>
        )}
      </View>

      <View style={{ position: 'absolute', left: 14, right: 14, bottom: Math.max(28, ins.bottom + 8), flexDirection: 'row', flexWrap: 'wrap', rowGap: 4 }}>
        {KEYS.map((k, i) => (
          <View key={i} style={{ width: '33.333%', paddingHorizontal: 2 }}>
            <Pressable
              disabled={!k}
              onPress={() => press(k)}
              style={({ pressed }) => ({ height: 58, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? 'rgba(228,182,115,.12)' : 'transparent' })}
            >
              <Text style={{ fontFamily: F.serif, fontSize: 26, color: C.ink }}>{k}</Text>
            </Pressable>
          </View>
        ))}
      </View>
    </View>
  );
}
