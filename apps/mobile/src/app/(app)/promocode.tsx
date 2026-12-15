import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linear } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { K, useAct, useMe } from '@/lib/queries';
import type { User } from '@/lib/types';
import { useUI } from '@/store/ui';

/** dc_script myCode: DOST-<first name, latin capitals only, ≤ 8> */
const ownCode = (name: string) =>
  'DOST-' + ((name.trim().split(/\s+/)[0] || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8) || 'AZO');

/** Screen 50 · Promo va taklif kodi — design-ref/screens.html L397 */
export default function Promocode() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const me = useMe();
  const apply = useAct(api.promos.apply, [K.me, ['quote']]);
  const remove = useAct(api.promos.remove, [K.me, ['quote']]);
  const [code, setCode] = useState('');
  const u = me.data;

  const active = [
    ...(u?.promo ? [{ code: u.promo.code, sub: t('Keyingi Premium toʻloviga −{v}%', { v: u.promo.value }) }] : []),
    ...(u?.inviteCode && u.inviteCode !== u.promo?.code ? [{ code: u.inviteCode, sub: t('Taklif kodi · yopiq eshiklar ochiq') }] : []),
  ];
  const mine = ownCode(u?.name ?? '');

  const onApply = () => {
    const c = code.trim().toUpperCase();
    if (!c || apply.isPending) return;
    tap();
    apply.mutate(c, {
      onSuccess: (r) => {
        qc.setQueryData<User>(K.me, r.user);
        setCode('');
        say(r.type === 'chegirma'
          ? t('{code}: keyingi toʻlovga −{v}%', { code: c, v: r.value })
          : t('Taklif kodi qabul qilindi — yopiq eshiklar ochildi'));
      },
    });
  };

  const onRemove = () => {
    tap();
    remove.mutate(undefined, {
      onSuccess: (nu) => { qc.setQueryData<User>(K.me, nu); say(t('Kod olib tashlandi')); },
    });
  };

  const copy = async () => {
    tap();
    await Clipboard.setStringAsync(mine).catch(() => {});
    say(t('Havola nusxalandi'));
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flex: 1, paddingTop: ins.top }}>
        <View style={{ paddingTop: 10, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Pressable hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}>
            <Icon name="arrow-left" size={22} />
          </Pressable>
          <Text style={{ fontFamily: F.serif, fontSize: 24, color: C.ink }}>{t('Promo va taklif kodi')}</Text>
        </View>

        <ScrollView contentContainerStyle={{ paddingTop: 16, paddingHorizontal: 22, paddingBottom: 40 + ins.bottom, gap: 16 }}
          keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 22.4, color: C.muted }}>
            {t('Chegirma kodi keyingi Premium toʻloviga qoʻllanadi. Taklif kodi yopiq eshiklarni ochadi.')}
          </Text>

          {/* code entry */}
          <View style={{ paddingVertical: 20, paddingHorizontal: 18, gap: 14 }}>
            <Linear stops={[[C.paper, 0], ['#eadbc0', 1]]} />
            <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.62, color: C.paperMuted }}>{t('KODNI KIRITING')}</Text>
            <TextInput
              value={code}
              onChangeText={(s) => setCode(s.toUpperCase())}
              placeholder="YANGI-AZO"
              placeholderTextColor="rgba(43,32,22,.35)"
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={onApply}
              maxLength={32}
              style={{
                height: 44, padding: 0, fontFamily: F.monoBold, fontSize: 22, letterSpacing: 2.2, color: C.paperInk,
                borderBottomWidth: 1.5, borderBottomColor: C.red,
              }}
            />
            <Pressable onPress={onApply} disabled={apply.isPending}
              style={({ pressed }) => ({ height: 46, alignItems: 'center', justifyContent: 'center', backgroundColor: C.paperInk, opacity: pressed || apply.isPending ? 0.8 : 1 })}>
              <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.76, color: C.paper }}>{t('QOʻLLASH')}</Text>
            </Pressable>
          </View>

          {/* active codes */}
          {active.map((p) => (
            <View key={p.code} style={{ paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#12221a', borderWidth: 1, borderColor: C.greenSoft }}>
              <Icon name="badge-percent" size={22} color={C.greenSoft} />
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ fontFamily: F.monoBold, fontSize: 14, color: C.greenSoft }}>{p.code}</Text>
                <Text style={{ fontFamily: F.sans, fontSize: 12, color: '#cbbba6' }}>{p.sub}</Text>
              </View>
              <Pressable hitSlop={10} disabled={remove.isPending} onPress={onRemove}>
                <Icon name="x" size={18} color={C.dim} />
              </Pressable>
            </View>
          ))}

          {/* own invite code */}
          <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.dim, paddingTop: 8 }}>{t('MENING TAKLIF KODIM')}</Text>
          <View style={{ padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#15110e', borderWidth: 1, borderColor: C.amberRing }}>
            <View style={{ flex: 1, gap: 5 }}>
              <Text style={{ fontFamily: F.monoBold, fontSize: 18, letterSpacing: 1.44, color: C.amber }}>{mine}</Text>
              <Text style={{ fontFamily: F.sans, fontSize: 12, lineHeight: 17.4, color: C.muted }}>
                {t('Doʻstingiz shu kod bilan kirsa, ikkalangizning keyingi xatingizga ustuvorlik muhri qoʻyiladi.')}
              </Text>
            </View>
            <Pressable onPress={copy}
              style={({ pressed }) => ({ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(228,182,115,.4)', opacity: pressed ? 0.7 : 1 })}>
              <Icon name="copy" size={18} color={C.amber} />
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
