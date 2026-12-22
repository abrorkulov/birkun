import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { Image } from 'expo-image';
import Constants from 'expo-constants';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { memberNo, phoneFmt } from '@/lib/account';
import { Backdrop } from '@/components/v3/Backdrop';
import { FitText, Header, IconBtn, Segmented, Skeleton, Status, Tap, Title, Toggle } from '@/components/v3';
import { Disc } from '@/components/v3/disc/Drawing';
import { Avatar, Crumb, GroupLabel, PAD, useRefresh } from '@/components/v3/profile/kit';
import { P, TF } from '@/theme/v3';
import { LANGS, useT } from '@/i18n';
import { Ring } from '@/components/v3/profile/Ring';
import { shareText } from '@/lib/actions';
import { api } from '@/lib/api';
import { K, useAct, useMe } from '@/lib/queries';
import type { Notif, Priv, User } from '@/lib/types';
import { START_TABS, usePrefs, useSession } from '@/store/session';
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

/** Settings: language, the feel of the app on this phone, notifications, privacy with a live preview, help, logout and account deletion. */
export default function Settings() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const confirm = useUI((s) => s.confirm);
  const lang = usePrefs((s) => s.lang);
  const { setLang, setFeel, ticks, calm, startTab } = usePrefs();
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

  const invite = () => shareText(
    t('BirKun: bir kun boshqa kasbda yashab koʻring. Taklif kodim: {c}', { c: u?.ownCode ?? u?.inviteCode ?? '—' }), t('Matn nusxalandi'), 'BirKun');
  const wipe = async () => {
    await Promise.all([Image.clearDiskCache(), Image.clearMemoryCache()]).catch(() => {});
    say(t('Saqlangan rasmlar tozalandi'));
  };

  const links: { icon: IconName; n: string; bg: string; go: () => void }[] = [
    { icon: 'credit-card', n: t('Toʻlov usullari'), bg: P.latte, go: () => router.push('/cards') },
    { icon: 'gift', n: t('Doʻstni taklif qilish'), bg: '#D9A066', go: invite },
    { icon: 'message-circle', n: t('Kotibiyat chat'), bg: '#D3B893', go: () => router.push('/chat') },
    { icon: 'circle-help', n: t('Savol-javob'), bg: P.linen, go: () => router.push('/faq') },
    { icon: 'file-text', n: t('Foydalanish shartlari'), bg: P.linen, go: () => setTerms(true) },
    { icon: 'image', n: t('Rasmlar xotirasini tozalash'), bg: P.linen, go: wipe },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <Backdrop kind="tiles" />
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
          {/* who you are */}
          <Tap onPress={() => router.push('/pedit')} label={t('Shaxsiy maʼlumotlar')} scale={0.985} style={{ marginTop: 18, marginHorizontal: PAD, borderRadius: 26, backgroundColor: '#6A3D24', overflow: 'hidden', padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View pointerEvents="none" style={{ position: 'absolute', right: -40, bottom: -66 }}><Disc kind="sun" size={140} live="loop" /></View>
            <Avatar name={u.name} uri={u.avatar} size={56} />
            <View style={{ flex: 1, paddingRight: 70 }}>
              <Text numberOfLines={1} style={{ fontFamily: TF.displaySemi, fontSize: 21, letterSpacing: -0.5, color: '#FBF3E6' }}>{[u.name, u.surname].filter(Boolean).join(' ')}</Text>
              <Text numberOfLines={1} style={{ marginTop: 2, fontFamily: TF.body, fontSize: 13, color: '#E9CFB0' }}>{phoneFmt(u.phone)}</Text>
            </View>
          </Tap>

          {/* language */}
          <GroupLabel>{t('Til')}</GroupLabel>
          <View style={{ marginHorizontal: PAD, flexDirection: 'row', gap: 8 }}>
            {LANGS.map((name, i) => (
              <Choice key={name} on={lang === i} big={HELLO[i]} small={name} role="radio" onPress={() => { setLang(i); if (u.lang !== i) patch({ lang: i }); }} />
            ))}
          </View>

          {/* this phone */}
          <GroupLabel>{t('Shu telefonda')}</GroupLabel>
          <View style={CARD}>
            <Switch first n={t('Barmoq ostida tebranish')} s={t('Har bosishda yengil turtki')} on={ticks} go={() => setFeel({ ticks: !ticks })} />
            <Switch n={t('Jonli rasmlar')} s={t('Oʻchirilsa, hamma narsa tinch turadi')} on={!calm} go={() => setFeel({ calm: !calm })}
              left={<Disc key={String(calm)} kind="turbine" size={40} live="loop" />} />
            <View style={{ padding: 16, gap: 12, borderTopWidth: 1, borderTopColor: P.lineSoft }}>
              <Text style={{ fontFamily: TF.bodyMed, fontSize: 15, color: P.ink }}>{t('Ilova shu yerdan ochilsin')}</Text>
              <Segmented items={[t('Bugun'), t('Kashf'), t('Chipta')]} value={START_TABS.indexOf(startTab)} onChange={(i) => setFeel({ startTab: START_TABS[i] })} />
            </View>
          </View>

          {/* notifications */}
          <GroupLabel>{t('Bildirishnomalar')}</GroupLabel>
          <Ring style={{ marginHorizontal: PAD, marginBottom: 10 }} />
          <View style={CARD}>
            {notif.map(([k, n, s], i) => <Switch key={k} first={!i} n={n} s={s} on={!!u.notif?.[k]} go={() => patch({ notif: { ...u.notif, [k]: !u.notif?.[k] } })} />)}
          </View>

          {/* privacy, with the effect shown at once */}
          <GroupLabel>{t('Maxfiylik')}</GroupLabel>
          <Seen u={u} />
          <View style={[CARD, { marginTop: 10 }]}>
            {priv.map(([k, n, s], i) => <Switch key={k} first={!i} n={n} s={s} on={!!u.priv?.[k]} go={() => patch({ priv: { ...u.priv, [k]: !u.priv?.[k] } })} />)}
          </View>

          {/* account + help */}
          <GroupLabel>{t('Hisob')}</GroupLabel>
          <View style={{ marginHorizontal: PAD, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {links.map((r) => (
              <Tap key={r.n} onPress={r.go} label={r.n} style={{ flexBasis: '40%', flexGrow: 1, minHeight: 92, borderRadius: 22, padding: 14, justifyContent: 'space-between', gap: 10, backgroundColor: r.bg }}>
                <Icon name={r.icon} size={21} color={P.ink} />
                <Text numberOfLines={2} style={{ fontFamily: TF.bodySemi, fontSize: 14, lineHeight: 18, color: P.ink }}>{r.n}</Text>
              </Tap>
            ))}
          </View>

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

const HELLO = ['Salom', 'Привет', 'Hello'];

/** A picture-like option: big word, small caption; the chosen one is dark. */
function Choice({ on, big, small, onPress, role }: { on: boolean; big: string; small: string; onPress: () => void; role: 'radio' }) {
  return (
    <Tap onPress={onPress} role={role} selected={on} label={small} style={{ flex: 1, height: 96, borderRadius: 22, padding: 14, justifyContent: 'space-between', backgroundColor: on ? P.ink : P.latte }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <FitText style={{ flex: 1, fontFamily: TF.display, fontSize: 22, lineHeight: 27, letterSpacing: -0.7, color: on ? P.onDark : P.ink }}>{big}</FitText>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <Text numberOfLines={1} style={{ flex: 1, fontFamily: TF.bodyMed, fontSize: 12, color: on ? P.latte : P.walnut }}>{small}</Text>
        {on && <Icon name="check" size={14} color="#EFA94A" />}
      </View>
    </Tap>
  );
}

function Switch({ first, n, s, on, go, left }: { first?: boolean; n: string; s: string; on: boolean; go: () => void; left?: ReactNode }) {
  return (
    <Pressable onPress={go} accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={n}
      style={({ pressed }) => ({ minHeight: 66, paddingVertical: 11, paddingLeft: 16, paddingRight: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: first ? 0 : 1, borderTopColor: P.lineSoft, opacity: pressed ? 0.8 : 1 })}>
      {left}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: TF.bodyMed, fontSize: 15, color: P.ink }}>{n}</Text>
        <Text style={{ fontFamily: TF.body, fontSize: 13, lineHeight: 17, color: P.meta }}>{s}</Text>
      </View>
      <Toggle on={on} onPress={go} label={n} />
    </Pressable>
  );
}

/** The top of a letter as the master gets it; follows the two privacy switches. */
function Seen({ u }: { u: User }) {
  const t = useT();
  const hide = !!u.priv?.hide;
  const show = !!u.priv?.show;
  const who = hide ? t('Aʼzo № {n}', { n: memberNo(u.phone) }) : `${u.name}${u.surname ? ` ${u.surname[0]}.` : ''}`;
  return (
    <View style={{ marginHorizontal: PAD, borderRadius: 24, backgroundColor: '#EFC98F', padding: 16, gap: 12 }}>
      <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: '#5E3A1C' }}>{t('Usta sizni shunday koʻradi')}</Text>
      <View style={{ borderRadius: 16, backgroundColor: '#FFFBF3', padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {hide ? (
          <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: P.ink }}><Icon name="eye-off" size={18} color={P.latte} /></View>
        ) : <Avatar name={u.name} uri={u.avatar} size={44} />}
        <Animated.View key={`${hide}${show}`} entering={FadeIn.duration(240)} style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={{ fontFamily: TF.displaySemi, fontSize: 18, letterSpacing: -0.3, color: P.ink }}>{who}</Text>
          <Text numberOfLines={2} style={{ fontFamily: TF.body, fontSize: 13, lineHeight: 18, color: P.ink2 }}>{show ? u.about || t('“Oʻzim haqimda” hali boʻsh') : t('Profil yopiq')}</Text>
        </Animated.View>
      </View>
    </View>
  );
}
