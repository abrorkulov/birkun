import { Fragment, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linear } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Card, Header, IconBtn, Section, Segmented, Skeleton } from '@/components/kit';
import { Row, Status, Toggle } from '@/components/ui';
import { useRefresh } from '@/components/profile/shared';
import { C, F, R } from '@/theme';
import { LANGS, useT } from '@/i18n';
import { api } from '@/lib/api';
import { K, useAct, useMe } from '@/lib/queries';
import type { Notif, Priv, User } from '@/lib/types';
import { usePrefs, useSession } from '@/store/session';
import { useUI } from '@/store/ui';

const VERSION = Constants.expoConfig?.version ?? '1.0.0';

/** Short club rules shown in the terms sheet. */
const TERMS = [
  'BirKun — yopiq klub: eshiklar faqat aʼzolar uchun ochiladi.',
  'Premiumda pul faqat usta xatingizni qabul qilgandan keyin olinadi.',
  'Sanani 72 soat oldin bepul koʻchirish mumkin; kechroq boʻlsa — ariza orqali.',
  'Ish kuni haqi smena yopilgach kartaga tushadi, 5% xizmat haqi ushlanadi.',
  'Telefon va kasbingizni faqat kotibiyat koʻradi; ustaga ismingiz va xatingiz boradi.',
  'Qoidani buzgan aʼzoning hisobi yopilishi mumkin. Savollar — kotibiyat chatida.',
];

/** Screen 48 · Sozlamalar — design-ref/screens.html L378 */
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
    body: t('Qayta kirish uchun telefon raqamingizga SMS-kod keladi.'),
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

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView refreshControl={refresh} contentContainerStyle={{ paddingBottom: 40 + ins.bottom, gap: 12 }} showsVerticalScrollIndicator={false}>
        <Header title={t('Sozlamalar')} />

        {!u ? (
          me.error ? <Status error={me.error} onRetry={() => me.refetch()} /> : (
            <View style={{ padding: 22, gap: 16 }}>
              <Skeleton h={44} r={R.md} />
              <Skeleton h={220} r={R.md} />
              <Skeleton h={140} r={R.md} />
            </View>
          )
        ) : (<>
          {/* language */}
          <Animated.View entering={FadeInDown.duration(260)} style={{ gap: 10, paddingTop: 10 }}>
            <Section title={t('TIL')} />
            <Segmented
              items={[...LANGS]} value={lang} style={{ marginHorizontal: 22 }}
              onChange={(i) => { setLang(i); if (u.lang !== i) patch({ lang: i }); }}
            />
          </Animated.View>

          {/* toggles */}
          {([
            [t('BILDIRISHNOMALAR'), notif.map(([k, n, s]) => ({ k, n, s, on: !!u.notif?.[k], go: () => patch({ notif: { ...u.notif, [k]: !u.notif?.[k] } }) }))],
            [t('MAXFIYLIK'), priv.map(([k, n, s]) => ({ k, n, s, on: !!u.priv?.[k], go: () => patch({ priv: { ...u.priv, [k]: !u.priv?.[k] } }) }))],
          ] as const).map(([title, items], gi) => (
            <Animated.View key={title} entering={FadeInDown.delay(60 + gi * 50).duration(260)} style={{ gap: 10, paddingTop: 12 }}>
              <Section title={title} />
              <Card pad={0} style={{ marginHorizontal: 22, paddingHorizontal: 16 }}>
                {items.map((it, i) => (
                  <Pressable key={it.k} onPress={it.go} accessibilityRole="switch" accessibilityState={{ checked: it.on }}
                    style={({ pressed }) => ({ paddingVertical: 13, flexDirection: 'row', alignItems: 'center', gap: 14, borderTopWidth: i ? 1 : 0, borderTopColor: C.line, opacity: pressed ? 0.75 : 1 })}>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={{ fontFamily: F.sansMedium, fontSize: 15, color: C.ink }}>{it.n}</Text>
                      <Text style={{ fontFamily: F.sans, fontSize: 12, color: C.dim }}>{it.s}</Text>
                    </View>
                    <Toggle on={it.on} onPress={it.go} />
                  </Pressable>
                ))}
              </Card>
            </Animated.View>
          ))}

          {/* help */}
          <Animated.View entering={FadeInDown.delay(160).duration(260)} style={{ gap: 10, paddingTop: 12 }}>
            <Section title={t('YORDAM')} />
            <Card pad={0} style={{ marginHorizontal: 22, paddingHorizontal: 14 }}>
              {[
                { icon: 'circle-help', n: t('Savol-javob'), go: () => router.push('/faq') },
                { icon: 'door-open', n: t('Qanday ishlaydi'), go: () => router.push('/how') },
                { icon: 'file-text', n: t('Foydalanish shartlari'), go: () => setTerms(true) },
                { icon: 'message-circle', n: t('Kotibiyat chat'), go: () => router.push('/chat') },
              ].map((r, i) => (
                <Fragment key={r.n}>
                  {i > 0 && <View style={{ height: 1, marginLeft: 50, backgroundColor: C.line }} />}
                  <Row icon={r.icon} title={r.n} onPress={r.go} />
                </Fragment>
              ))}
            </Card>
          </Animated.View>

          {/* account */}
          <Animated.View entering={FadeInDown.delay(200).duration(260)} style={{ gap: 10, paddingTop: 12 }}>
            <Section title={t('HISOB')} />
            <Card pad={0} style={{ marginHorizontal: 22, paddingHorizontal: 14 }}>
              <Row icon="log-out" title={t('Hisobdan chiqish')} onPress={askLogout} right={<View />} />
              <View style={{ height: 1, marginLeft: 50, backgroundColor: C.line }} />
              <Row icon="trash-2" title={t('Akkauntni oʻchirish')} sub={t('Qaytarib boʻlmaydi')} onPress={askDelete} right={<View />} />
            </Card>
          </Animated.View>

          <Text style={{ paddingTop: 18, textAlign: 'center', fontFamily: F.mono, fontSize: 10, letterSpacing: 1.4, color: '#4d4237' }}>
            {`BIRKUN ${VERSION} · ${Platform.OS.toUpperCase()} · MMXXVI`}
          </Text>
        </>)}
      </ScrollView>

      {/* terms sheet */}
      {terms && (
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 10, justifyContent: 'flex-end' }}>
          <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(150)} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,.6)' }}>
            <Pressable style={{ flex: 1 }} onPress={() => setTerms(false)} accessibilityLabel={t('Yopish')} />
          </Animated.View>
          <Animated.View entering={SlideInDown.duration(260)} exiting={SlideOutDown.duration(180)} style={{
            maxHeight: '82%', marginHorizontal: 10, marginBottom: Math.max(ins.bottom, 10) + 6, borderRadius: R.lg, overflow: 'hidden',
          }}>
            <Linear stops={[[C.paper, 0], ['#eadbc0', 1]]} />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 20, paddingHorizontal: 22 }}>
              <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.62, color: C.paperMuted }}>{t('KLUB QOIDALARI')}</Text>
              <IconBtn icon="x" size={34} color={C.paperInk} onPress={() => setTerms(false)} label={t('Yopish')} style={{ backgroundColor: 'rgba(43,32,22,.06)', borderColor: C.paperLine }} />
            </View>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 24, gap: 14 }}>
              <Text style={{ fontFamily: F.fell, fontSize: 26, lineHeight: 30, color: C.paperInk }}>{t('Foydalanish shartlari')}</Text>
              {TERMS.map((s, i) => (
                <View key={s} style={{ flexDirection: 'row', gap: 12 }}>
                  <Text style={{ width: 18, fontFamily: F.romanSemi, fontSize: 13, color: C.red }}>{['I', 'II', 'III', 'IV', 'V', 'VI'][i]}</Text>
                  <Text style={{ flex: 1, fontFamily: F.fell, fontSize: 15.5, lineHeight: 22, color: C.paperInk }}>{t(s)}</Text>
                </View>
              ))}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 4 }}>
                <Icon name="shield-check" size={14} color={C.paperMuted} />
                <Text style={{ flex: 1, fontFamily: F.fellItalic, fontSize: 13, color: C.paperMuted }}>{t('Kirish orqali siz shu qoidalarga rozilik bildirgansiz.')}</Text>
              </View>
            </ScrollView>
          </Animated.View>
        </View>
      )}
    </View>
  );
}
