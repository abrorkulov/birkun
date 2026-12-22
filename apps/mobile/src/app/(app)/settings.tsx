import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import Constants from 'expo-constants';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { phoneFmt } from '@/lib/account';
import { Header, IconBtn, Segmented, Skeleton, Status, Tap, Title, Toggle } from '@/components/v3';
import { Crumb, GroupLabel, PAD, useRefresh } from '@/components/v3/profile/kit';
import { P, TF } from '@/theme/v3';
import { LANGS, useT } from '@/i18n';
import { api } from '@/lib/api';
import { K, useAct, useMe } from '@/lib/queries';
import type { Notif, Priv, User } from '@/lib/types';
import { usePrefs, useSession } from '@/store/session';
import { useUI } from '@/store/ui';

const VERSION = Constants.expoConfig?.version ?? '1.0.0';
const CARD = { marginHorizontal: PAD, borderRadius: 24, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}` } as const;

/** Short club rules shown in the terms sheet. */
const TERMS = [
  'BirKun — yopiq klub: eshiklar faqat aʼzolar uchun ochiladi.',
  'Premiumda pul faqat usta xatingizni qabul qilgandan keyin olinadi.',
  'Sanani 72 soat oldin bepul koʻchirish mumkin; kechroq boʻlsa — ariza orqali.',
  'Ish kuni haqi smena yopilgach kartaga tushadi, 5% xizmat haqi ushlanadi.',
  'Telefon va kasbingizni faqat kotibiyat koʻradi; ustaga ismingiz va xatingiz boradi.',
  'Qoidani buzgan aʼzoning hisobi yopilishi mumkin. Savollar — kotibiyat chatida.',
];

/** Settings: language, notification and privacy prefs (PATCH /me), help, logout and account deletion. */
export default function Settings() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const confirm = useUI((s) => s.confirm);
  const lang = usePrefs((s) => s.lang);
  const setLang = usePrefs((s) => s.setLang);
  const me = useMe();
  const refresh = useRefresh(me.refetch);
  const update = useAct(api.me.update, [K.me]);
  const del = useAct(api.me.remove);
  const [terms, setTerms] = useState(false);
  const u = me.data;

  /** Optimistic PATCH /me: cache first, rollback on failure. */
  const patch = (p: Parameters<typeof api.me.update>[0]) => {
    const prev = qc.getQueryData<User>(K.me);
    if (prev) qc.setQueryData<User>(K.me, { ...prev, ...p });
    update.mutate(p, { onError: () => { if (prev) qc.setQueryData<User>(K.me, prev); } });
  };

  const leave = (toast: string) => {
    useSession.getState().signOut();
    qc.clear();
    router.replace('/reg');
    say(toast);
  };

  const askLogout = () => confirm({
    title: t('Hisobdan chiqasizmi?'),
    body: t('Qayta kirish uchun raqamingizni kod bilan yana tasdiqlaysiz.'),
    ok: t('CHIQISH'),
    onOk: () => leave(t('Hisobdan chiqdingiz')),
  });

  const askDelete = () => confirm({
    title: t('Akkauntni oʻchirasizmi?'),
    body: t('Xatlar, chiptalar va tarix oʻchadi. Toʻlangan kunlar boʻlsa, avval kotibiyat bilan hal qiling.'),
    ok: t('OʻCHIRISH'),
    danger: true,
    onOk: () => del.mutate(undefined, { onSuccess: () => leave(t('Akkaunt oʻchirildi')) }),
  });

  const notif: [keyof Notif, string, string][] = [
    ['reply', t('Usta javobi va xatlar'), t('Konvert kelganda darhol')],
    ['shift', t('Smena eslatmasi'), t('Bir kun oldin va 2 soat oldin')],
    ['fresh', t('Yangi eshiklar'), t('Siz qiziqqan yoʻnalishlarda')],
    ['sms', t('SMS orqali ham'), t('Internet boʻlmasa ham yetib boradi')],
  ];
  const priv: [keyof Priv, string, string][] = [
    ['hide', t('Ismimni xatda yashirish'), t('Usta tanlamaguncha')],
    ['show', t('Profilim ustalarga koʻrinsin'), t('Faqat ism va “oʻzim haqimda”')],
  ];

  const links: { icon: IconName; n: string; v?: string; mono?: boolean; go: () => void }[] = u ? [
    { icon: 'phone', n: t('Telefon'), v: phoneFmt(u.phone), mono: true, go: () => router.push('/chat') },
    { icon: 'user', n: t('Shaxsiy maʼlumotlar'), go: () => router.push('/pedit') },
    { icon: 'credit-card', n: t('Toʻlov usullari'), go: () => router.push('/cards') },
    { icon: 'circle-help', n: t('Savol-javob'), go: () => router.push('/faq') },
    { icon: 'door-open', n: t('Qanday ishlaydi'), go: () => router.push('/how') },
    { icon: 'file-text', n: t('Foydalanish shartlari'), go: () => setTerms(true) },
    { icon: 'message-circle', n: t('Kotibiyat chat'), go: () => router.push('/chat') },
  ] : [];

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <StatusBar style="dark" />
      <Header><Crumb top={t('Pasport · Sozlamalar')} /></Header>
      <ScrollView refreshControl={refresh} contentContainerStyle={{ paddingBottom: 40 + ins.bottom }} showsVerticalScrollIndicator={false}>
        <Title a={t('Oʻzingizga')} i={t('moslang')} size={34} style={{ marginTop: 18, marginHorizontal: PAD }} />
        {!u ? (
          me.error ? <Status error={me.error} onRetry={() => me.refetch()} /> : (
            <View style={{ padding: PAD, gap: 16 }}>
              <Skeleton h={40} r={20} />
              <Skeleton h={260} r={24} />
              <Skeleton h={150} r={24} />
            </View>
          )
        ) : (<>
          {/* language */}
          <Animated.View entering={FadeInDown.duration(240)}>
            <GroupLabel style={{ marginTop: 26 }}>{t('Til')}</GroupLabel>
            <Segmented
              items={[...LANGS]} value={lang} style={{ marginHorizontal: PAD }}
              onChange={(i) => { setLang(i); if (u.lang !== i) patch({ lang: i }); }}
            />
          </Animated.View>

          {/* toggles */}
          {([
            [t('Bildirishnomalar'), notif.map(([k, n, s]) => ({ k, n, s, on: !!u.notif?.[k], go: () => patch({ notif: { ...u.notif, [k]: !u.notif?.[k] } }) }))],
            [t('Maxfiylik'), priv.map(([k, n, s]) => ({ k, n, s, on: !!u.priv?.[k], go: () => patch({ priv: { ...u.priv, [k]: !u.priv?.[k] } }) }))],
          ] as const).map(([title, items], gi) => (
            <Animated.View key={title} entering={FadeInDown.delay(50 + gi * 50).duration(240)}>
              <GroupLabel style={{ marginTop: 22 }}>{title}</GroupLabel>
              <View style={CARD}>
                {items.map((it, i) => (
                  <Pressable key={it.k} onPress={it.go} accessibilityRole="switch" accessibilityState={{ checked: it.on }} accessibilityLabel={it.n}
                    style={({ pressed }) => ({ minHeight: 64, paddingVertical: 10, paddingLeft: 16, paddingRight: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderTopColor: P.lineSoft, opacity: pressed ? 0.8 : 1 })}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={{ fontFamily: TF.bodyMed, fontSize: 15, color: P.ink }}>{it.n}</Text>
                      <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{it.s}</Text>
                    </View>
                    <Toggle on={it.on} onPress={it.go} label={it.n} />
                  </Pressable>
                ))}
              </View>
            </Animated.View>
          ))}

          {/* account + help */}
          <Animated.View entering={FadeInDown.delay(150).duration(240)}>
            <GroupLabel style={{ marginTop: 22 }}>{t('Hisob')}</GroupLabel>
            <View style={CARD}>
              {links.map((r, i) => (
                <Tap key={r.n} onPress={r.go} label={r.n} scale={0.99}
                  style={{ minHeight: 60, paddingVertical: 10, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderTopColor: P.lineSoft }}>
                  <View style={{ width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: P.linen }}>
                    <Icon name={r.icon} size={18} color={P.coffee} />
                  </View>
                  <Text numberOfLines={1} style={{ flex: 1, fontFamily: TF.bodyMed, fontSize: 15, color: P.ink }}>{r.n}</Text>
                  {!!r.v && <Text numberOfLines={1} style={{ maxWidth: 150, fontFamily: r.mono ? TF.bodyMed : TF.body, fontSize: 12, color: P.meta }}>{r.v}</Text>}
                  <Icon name="chevron-right" size={16} color={P.faint} />
                </Tap>
              ))}
            </View>
          </Animated.View>

          <Tap onPress={askLogout} label={t('Hisobdan chiqish')}
            style={{ marginTop: 22, marginHorizontal: PAD, height: 54, borderRadius: 27, borderWidth: 1.5, borderColor: P.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
            <Icon name="log-out" size={18} color={P.ink} />
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 15, color: P.ink }}>{t('Hisobdan chiqish')}</Text>
          </Tap>
          <Tap onPress={askDelete} label={t('Hisobni oʻchirish')} style={{ marginTop: 6, alignSelf: 'center', height: 48, paddingHorizontal: 16, justifyContent: 'center' }}>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.danger }}>{t('Hisobni oʻchirish')}</Text>
          </Tap>

          <View style={{ marginTop: 14, gap: 4, alignItems: 'center' }}>
            <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.meta }}>{`BirKun ${VERSION}`}</Text>
            <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.faint }}>{t('Toshkentda kun almashinuvi bilan qilingan')}</Text>
          </View>
        </>)}
      </ScrollView>

      {/* terms sheet */}
      {terms && (
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 10, justifyContent: 'flex-end' }}>
          <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(150)} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(46,33,26,.45)' }}>
            <Pressable style={{ flex: 1 }} onPress={() => setTerms(false)} accessibilityLabel={t('Yopish')} />
          </Animated.View>
          <Animated.View entering={SlideInDown.duration(260)} exiting={SlideOutDown.duration(180)} style={{
            maxHeight: '82%', marginHorizontal: 10, marginBottom: Math.max(ins.bottom, 10) + 6, borderRadius: 28, overflow: 'hidden', backgroundColor: P.bone,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 18, paddingHorizontal: PAD }}>
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, letterSpacing: 0.2, color: P.meta }}>{t('KLUB QOIDALARI')}</Text>
              <IconBtn icon="x" tone="cream" onPress={() => setTerms(false)} label={t('Yopish')} />
            </View>
            <ScrollView contentContainerStyle={{ paddingHorizontal: PAD, paddingBottom: 24, gap: 14 }}>
              <Text style={{ fontFamily: TF.display, fontSize: 28, letterSpacing: -0.8, color: P.ink }}>{t('Foydalanish shartlari')}</Text>
              {TERMS.map((s, i) => (
                <View key={s} style={{ flexDirection: 'row', gap: 12 }}>
                  <Text style={{ width: 22, fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, lineHeight: 22, color: P.coffee }}>{String(i + 1).padStart(2, '0')}</Text>
                  <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 15, lineHeight: 22, color: P.ink }}>{t(s)}</Text>
                </View>
              ))}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 4 }}>
                <Icon name="shield-check" size={14} color={P.meta} />
                <Text style={{ flex: 1, fontFamily: TF.displayMed, fontSize: 13, color: P.ink2 }}>{t('Kirish orqali siz shu qoidalarga rozilik bildirgansiz.')}</Text>
              </View>
            </ScrollView>
          </Animated.View>
        </View>
      )}
    </View>
  );
}
