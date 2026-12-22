import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import * as Clipboard from 'expo-clipboard';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { KB_BEHAVIOR } from '@/lib/account';
import { Header, Skeleton, Status, Tap, Title } from '@/components/v3';
import { Crumb, DashLine, Fill, PAD, useRefresh } from '@/components/v3/profile/kit';
import { G, P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { shareText } from '@/lib/actions';
import { K, useAct, useMe } from '@/lib/queries';
import type { User } from '@/lib/types';
import { useUI } from '@/store/ui';

/** Fallback while /me loads; the real, registered code comes from the API (`me.ownCode`). */
const ownCode = (name: string) =>
  'DOST-' + ((name.trim().split(/\s+/)[0] || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 8) || 'AZO');

/** The welcome promo that the API seeds for new members. */
const WELCOME = 'YANGI-AZO';

/** Doʻstlar — own invite code, promo code entry and the active codes. */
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
  const [copied, setCopied] = useState(false);
  const u = me.data;

  const active = [
    ...(u?.promo ? [{ code: u.promo.code, sub: t('Keyingi Premium toʻloviga −{v}%', { v: u.promo.value }) }] : []),
    ...(u?.inviteCode && u.inviteCode !== u.promo?.code ? [{ code: u.inviteCode, sub: t('Taklif kodi · yopiq eshiklar ochiq') }] : []),
  ];
  const mine = u?.ownCode || ownCode(u?.name ?? '');

  const onApply = (raw = code) => {
    const c = raw.trim().toUpperCase();
    if (apply.isPending) return;
    if (c.length < 3) { setErr(t('Kodni toʻliq kiriting')); return; }
    setErr('');
    apply.mutate(c, {
      onSuccess: (r) => {
        qc.setQueryData<User>(K.me, r.user);
        setCode('');
        say(r.type === 'chegirma'
          ? t('{code}: keyingi toʻlovga −{v}%', { code: c, v: r.value })
          : t('Taklif kodi qabul qilindi — yopiq eshiklar ochildi'));
      },
      onError: (e) => { setCode(c); setErr(t(e instanceof Error ? e.message : 'Xatolik yuz berdi')); },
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
    await Clipboard.setStringAsync(mine).catch(() => {});
    say(t('Kod nusxalandi'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };
  const share = () => shareText(
    t('BirKun — yopiq klubga taklif. Kirishda shu kodni yozing: {code}', { code: mine }),
    t('Taklif matni nusxalandi'),
    'BirKun',
  );

  const status = err ? { s: err, c: '#A4512C' } : active.length ? { s: t('Qoʻllandi'), c: P.coffee } : { s: t('Bitta kod · bitta buyurtma'), c: P.meta };

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <StatusBar style="dark" />
      <Header><Crumb top={t('Taklif va promo')} title={t('Doʻstlar')} /></Header>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={KB_BEHAVIOR}>
        <ScrollView refreshControl={refresh} contentContainerStyle={{ paddingBottom: 40 + ins.bottom }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Title a={t('Birga —')} i={t('arzonroq')} size={32} style={{ marginTop: 16, marginHorizontal: PAD }} />
          <Text style={{ marginTop: 8, marginHorizontal: PAD, fontFamily: TF.body, fontSize: 14, lineHeight: 20, color: P.ink2 }}>
            {t('Kod doʻstingizga yopiq eshiklarni ochadi, promo esa keyingi Premium kunni arzonlashtiradi.')}
          </Text>

          {!u ? (
            me.error ? <Status error={me.error} onRetry={() => me.refetch()} style={{ marginTop: 40 }} /> : (
              <View style={{ paddingHorizontal: PAD, marginTop: 16, gap: 16 }}><Skeleton h={214} r={28} /><Skeleton h={50} r={18} /><Skeleton h={64} r={22} /></View>
            )
          ) : (<>
            {/* own invite code */}
            <Animated.View entering={FadeInDown.duration(280)} style={{ marginTop: 16, marginHorizontal: PAD, borderRadius: 28, overflow: 'hidden', padding: 18, boxShadow: '0 22px 34px -22px rgba(46,33,26,.7)' }}>
              <Fill color={G.premium} />
              <View pointerEvents="none" style={{ position: 'absolute', right: -56, top: -56, width: 210, height: 210, borderRadius: 105, borderWidth: 26, borderColor: 'rgba(231,203,169,.07)' }} />
              <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, letterSpacing: 0.2, color: P.caramelB, textTransform: 'uppercase' }}>{t('Taklif kodingiz')}</Text>
              <View style={{ marginTop: 10, borderRadius: 20, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(231,203,169,.45)', padding: 7, paddingLeft: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text numberOfLines={1} adjustsFontSizeToFit selectable style={{ flex: 1, fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: mine.length > 11 ? Math.max(12, Math.floor(170 / mine.length)) : 21, letterSpacing: mine.length > 11 ? 0.3 : 0.8, color: P.onDark }}>{mine}</Text>
                <Tap onPress={copy} label={t('Nusxalash')} style={{ height: 44, borderRadius: 16, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: copied ? P.bone : P.latte }}>
                  <Icon name={copied ? 'check' : 'copy'} size={15} color={P.ink} />
                  <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.ink }}>{copied ? t('Nusxalandi') : t('Nusxalash')}</Text>
                </Tap>
              </View>
              <DashLine color="rgba(231,203,169,.28)" style={{ marginVertical: 14 }} />
              <Text style={{ fontFamily: TF.body, fontSize: 13, lineHeight: 19, color: P.onDark2 }}>
                {t('Doʻstingiz shu kod bilan kirsa, ikkalangizning keyingi xatingizga ustuvorlik muhri qoʻyiladi.')}
              </Text>
              <Tap onPress={share} label={t('Doʻstga yuborish')} style={{ marginTop: 14, height: 48, borderRadius: 24, backgroundColor: P.onDark, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 }}>
                <Icon name="share" size={16} color={P.ink} />
                <Text style={{ fontFamily: TF.bodySemi, fontSize: 15, color: P.ink }}>{t('Doʻstga yuborish')}</Text>
              </Tap>
            </Animated.View>

            {/* promo code entry */}
            <View style={{ marginTop: 24, marginBottom: 10, marginHorizontal: PAD, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 14 }}>
              <Text accessibilityRole="header" style={{ fontFamily: TF.displaySemi, fontSize: 19, letterSpacing: -0.4, color: P.ink }}>{t('Promo kod')}</Text>
              <Text accessibilityLiveRegion="polite" style={{ flex: 1, textAlign: 'right', fontFamily: TF.body, fontSize: 13, color: status.c }}>{status.s}</Text>
            </View>
            <View style={{ marginHorizontal: PAD, flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1, height: 50, borderRadius: 18, backgroundColor: P.white, borderWidth: 1.5, borderColor: err ? '#A4512C' : P.white, paddingLeft: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Icon name="ticket" size={17} color={P.coffee} />
                <TextInput
                  value={code}
                  onChangeText={(s) => { setCode(s.toUpperCase().replace(/\s/g, '')); if (err) setErr(''); }}
                  placeholder={t('Kodni kiriting')}
                  placeholderTextColor="#9C8775"
                  accessibilityLabel={t('Promo kod')}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  returnKeyType="done"
                  onSubmitEditing={() => onApply()}
                  maxLength={32}
                  style={{ flex: 1, minWidth: 0, height: 47, padding: 0, paddingRight: 10, fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: 16, color: P.ink, ...(Platform.OS === 'web' ? { outlineStyle: 'none' as never } : null) }}
                />
              </View>
              <Tap onPress={() => onApply()} label={t('Qoʻllash')} disabled={apply.isPending} style={{ height: 50, minWidth: 92, borderRadius: 18, paddingHorizontal: 16, backgroundColor: P.ink, alignItems: 'center', justifyContent: 'center' }}>
                {apply.isPending ? <ActivityIndicator color={P.onDark} /> : <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.onDark }}>{t('Qoʻllash')}</Text>}
              </Tap>
            </View>

            {active.map((p) => (
              <Animated.View key={p.code} entering={FadeIn.duration(220)} style={{ marginTop: 10, marginHorizontal: PAD, borderRadius: 22, backgroundColor: P.white, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12, boxShadow: `inset 0 0 0 1.5px ${P.coffee}` }}>
                <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: P.ink, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={17} color={P.latte} /></View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: 14, letterSpacing: 0.4, color: P.ink }}>{p.code}</Text>
                  <Text style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 16, color: P.ink2 }}>{p.sub}</Text>
                </View>
                <Tap onPress={() => onRemove(p.code)} label={t('Olib tashlash')} style={{ height: 44, borderRadius: 16, paddingHorizontal: 12, backgroundColor: P.linen, justifyContent: 'center' }}>
                  <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.ink }}>{t('Olib tashlash')}</Text>
                </Tap>
              </Animated.View>
            ))}

            {!u.promo && (
              <View style={{ marginTop: 10, marginHorizontal: PAD, borderRadius: 22, overflow: 'hidden', padding: 10, paddingLeft: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Fill color={G.job} />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={{ fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: 14, letterSpacing: 0.2, color: P.ink }}>{WELCOME}</Text>
                  <Text style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 16, color: P.walnut }}>{t('Yangi aʼzolarga · premium kunga −5%')}</Text>
                </View>
                <Tap onPress={() => onApply(WELCOME)} label={t('Ishlatish')} disabled={apply.isPending} style={{ height: 44, borderRadius: 16, paddingHorizontal: 16, backgroundColor: P.bone, justifyContent: 'center' }}>
                  <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.ink }}>{t('Ishlatish')}</Text>
                </Tap>
              </View>
            )}

            <Text style={{ marginTop: 14, marginHorizontal: PAD + 2, fontFamily: TF.body, fontSize: 12, lineHeight: 17, color: P.meta }}>
              {t('Chegirma kodi keyingi Premium toʻloviga qoʻllanadi. Taklif kodi yopiq eshiklarni ochadi.')}
            </Text>
          </>)}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
