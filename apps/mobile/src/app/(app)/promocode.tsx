import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import * as Clipboard from 'expo-clipboard';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { Card, Header, IconBtn, Section, Skeleton } from '@/components/kit';
import { Btn, Status, tap } from '@/components/ui';
import { KB_BEHAVIOR, PaperSheet, PLABEL, useRefresh } from '@/components/profile/shared';
import { C, F, R } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { shareText } from '@/lib/actions';
import { K, useAct, useMe } from '@/lib/queries';
import type { User } from '@/lib/types';
import { useUI } from '@/store/ui';

/** Fallback while /me loads; the real, registered code comes from the API (`me.ownCode`). */
const ownCode = (name: string) =>
  'DOST-' + ((name.trim().split(/\s+/)[0] || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8) || 'AZO');

/** Screen 50 · Promo va taklif kodi — design-ref/screens.html L397 */
export default function Promocode() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const confirm = useUI((s) => s.confirm);
  const me = useMe();
  const refresh = useRefresh(me.refetch);
  const apply = useAct(api.promos.apply, [K.me, ['quote']]);
  const remove = useAct(api.promos.remove, [K.me, ['quote']]);
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const u = me.data;

  const active = [
    ...(u?.promo ? [{ code: u.promo.code, sub: t('Keyingi Premium toʻloviga −{v}%', { v: u.promo.value }), icon: 'badge-percent' }] : []),
    ...(u?.inviteCode && u.inviteCode !== u.promo?.code ? [{ code: u.inviteCode, sub: t('Taklif kodi · yopiq eshiklar ochiq'), icon: 'door-open' }] : []),
  ];
  const mine = u?.ownCode || ownCode(u?.name ?? '');

  const onApply = () => {
    const c = code.trim().toUpperCase();
    if (apply.isPending) return;
    if (c.length < 3) { setErr(t('Kodni toʻliq kiriting')); return; }
    tap();
    setErr('');
    apply.mutate(c, {
      onSuccess: (r) => {
        qc.setQueryData<User>(K.me, r.user);
        setCode('');
        say(r.type === 'chegirma'
          ? t('{code}: keyingi toʻlovga −{v}%', { code: c, v: r.value })
          : t('Taklif kodi qabul qilindi — yopiq eshiklar ochildi'));
      },
      onError: (e) => setErr(t(e instanceof Error ? e.message : 'Xatolik yuz berdi')),
    });
  };

  const onRemove = (c: string) => confirm({
    title: t('Kodni olib tashlaysizmi?'),
    body: t('{code} endi qoʻllanmaydi. Keyin qayta kiritishingiz mumkin.', { code: c }),
    ok: t('OLIB TASHLASH'),
    danger: true,
    onOk: () => remove.mutate(undefined, { onSuccess: (nu) => { qc.setQueryData<User>(K.me, nu); say(t('Kod olib tashlandi')); } }),
  });

  const copy = async () => {
    tap();
    await Clipboard.setStringAsync(mine).catch(() => {});
    say(t('Kod nusxalandi'));
  };
  const share = () => shareText(
    t('BirKun — yopiq klubga taklif. Kirishda shu kodni yozing: {code}', { code: mine }),
    t('Taklif matni nusxalandi'),
    'BirKun',
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={KB_BEHAVIOR}>
        <ScrollView refreshControl={refresh} contentContainerStyle={{ paddingBottom: 40 + ins.bottom, gap: 16 }}
          keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Header title={t('Promo va taklif kodi')}
            sub={t('Chegirma kodi keyingi Premium toʻloviga qoʻllanadi. Taklif kodi yopiq eshiklarni ochadi.')} />

          {!u ? (
            me.error ? <Status error={me.error} onRetry={() => me.refetch()} /> : (
              <View style={{ paddingHorizontal: 22, gap: 16 }}><Skeleton h={170} r={R.xs} /><Skeleton h={90} r={R.md} /></View>
            )
          ) : (<>
            {/* code entry */}
            <Animated.View entering={FadeInDown.duration(260)} style={{ marginHorizontal: 22 }}>
              <PaperSheet style={{ gap: 14 }}>
                <Text style={PLABEL}>{t('KODNI KIRITING')}</Text>
                <TextInput
                  value={code}
                  onChangeText={(s) => { setCode(s.toUpperCase().replace(/\s/g, '')); if (err) setErr(''); }}
                  placeholder="YANGI-AZO"
                  placeholderTextColor="rgba(43,32,22,.3)"
                  autoCapitalize="characters"
                  autoCorrect={false}
                  returnKeyType="done"
                  onSubmitEditing={onApply}
                  maxLength={32}
                  style={{
                    height: 46, padding: 0, fontFamily: F.monoBold, fontSize: 22, letterSpacing: 2.2, color: C.paperInk,
                    borderBottomWidth: 1.5, borderBottomColor: err ? C.red : C.paperLine,
                    ...(Platform.OS === 'web' ? { outlineStyle: 'none' as never } : null),
                  }}
                />
                {!!err && (
                  <Animated.View entering={FadeIn.duration(160)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: -4 }}>
                    <Icon name="info" size={13} color={C.red} />
                    <Text style={{ flex: 1, fontFamily: F.sansMedium, fontSize: 12, color: C.red }}>{err}</Text>
                  </Animated.View>
                )}
                <Btn kind="dark" label={t('QOʻLLASH')} onPress={onApply} loading={apply.isPending} disabled={!code.trim()} height={48} />
              </PaperSheet>
            </Animated.View>

            {/* active codes */}
            <Section title={t('FAOL KODLAR')} style={{ paddingTop: 6 }} />
            {active.length === 0 ? (
              <Text style={{ paddingHorizontal: 22, fontFamily: F.serifItalic, fontSize: 16, lineHeight: 22, color: C.dim }}>
                {t('Hozircha faol kod yoʻq. Yuqorida kiriting.')}
              </Text>
            ) : active.map((p) => (
              <Animated.View key={p.code} entering={FadeInDown.duration(240)} style={{ marginHorizontal: 22 }}>
                <Card accent="green" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(108,192,147,.1)' }}>
                    <Icon name={p.icon} size={19} color={C.greenSoft} />
                  </View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={{ fontFamily: F.monoBold, fontSize: 15, letterSpacing: 1, color: C.greenSoft }}>{p.code}</Text>
                    <Text style={{ fontFamily: F.sans, fontSize: 12, color: '#cbbba6' }}>{p.sub}</Text>
                  </View>
                  <IconBtn icon="x" size={34} label={t('Olib tashlash')} onPress={() => onRemove(p.code)} />
                </Card>
              </Animated.View>
            ))}

            {/* own invite code */}
            <Section title={t('MENING TAKLIF KODIM')} style={{ paddingTop: 10 }} />
            <View style={{ marginHorizontal: 22 }}>
              <Card accent="amber" style={{ gap: 14 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Text style={{ flex: 1, fontFamily: F.monoBold, fontSize: 20, letterSpacing: 1.6, color: C.amber }}>{mine}</Text>
                  <IconBtn icon="copy" color={C.amber} label={t('Nusxalash')} onPress={copy} />
                </View>
                <Text style={{ fontFamily: F.sans, fontSize: 12.5, lineHeight: 18.5, color: C.muted }}>
                  {t('Doʻstingiz shu kod bilan kirsa, ikkalangizning keyingi xatingizga ustuvorlik muhri qoʻyiladi.')}
                </Text>
                <Btn kind="outline" icon="share" label={t('DOʻSTGA YUBORISH')} height={46} onPress={share} />
              </Card>
            </View>
          </>)}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
