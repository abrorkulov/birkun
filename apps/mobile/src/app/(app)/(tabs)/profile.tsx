import { useCallback, useMemo, type ReactNode } from 'react';
import Svg, { Path } from 'react-native-svg';
import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { router, useFocusEffect } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { cardNum, phoneFmt } from '@/lib/account';
import { Backdrop } from '@/components/v3/Backdrop';
import { Vignette } from '@/components/v3/disc/Vignette';
import { Card, FitText, IconBtn, Row, Skeleton, Status, Tap, Title } from '@/components/v3';
import { PAD, useRefresh } from '@/components/v3/profile/kit';
import { Dream, Passport, YearLegend, YearSun } from '@/components/v3/profile/Passport';
import { Head } from '@/components/v3/home/sections';
import { achievements } from '@/components/v3/work/achievements';
import { Thumb } from '@/components/v3/disc/Disc';
import { useCountUp } from '@/components/v3/disc/scenes';
import { dayHours, bigWord } from '@/components/v3/work/helpers';
import { dayText, fitSize } from '@/components/v3/auth/words';
import { discOf, GROUND } from '@/components/v3/disc/art';
import { Disc, RollIn } from '@/components/v3/disc/Drawing';
import { G, P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { useFrame } from '@/lib/frame';
import { K, useAct, useCards, useDisputes, useDoors, useLetters, useMe, useSaved, useTickets } from '@/lib/queries';
import type { Door, Ticket } from '@/lib/types';
import { useSession } from '@/store/session';
import { useUI } from '@/store/ui';

/** Pasport — a card that turns over, lived days, the year as a sun, the dream, and every account section as a picture. */
export default function Profile() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { width } = useFrame();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const confirm = useUI((s) => s.confirm);
  const token = useSession((s) => s.token);

  const me = useMe();
  const letters = useLetters();
  const tickets = useTickets();
  const saved = useSaved();
  const doors = useDoors();
  const save = useAct(api.me.update, [K.me]);
  const cards = useCards();
  const disputes = useDisputes();
  // same cache as useChat(), but without the 5s polling while the tab sits in the background
  const chat = useQuery({ queryKey: K.chat, queryFn: api.chat.list, enabled: !!token });

  const refresh = useRefresh(me.refetch, letters.refetch, tickets.refetch, saved.refetch, cards.refetch, disputes.refetch, chat.refetch);

  useFocusEffect(useCallback(() => {
    qc.invalidateQueries({ queryKey: K.me });
    qc.invalidateQueries({ queryKey: K.chat });
  }, [qc]));

  const u = me.data;
  const TK = useMemo(() => tickets.data ?? [], [tickets.data]);

  // lived days first, then the coming ones: these are the pages of the passport
  const pages = useMemo(() => {
    const rank = { used: 0, active: 1, cancelled: 2 };
    return TK.filter((x) => x.status !== 'cancelled').sort((a, b) => rank[a.status] - rank[b.status] || +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [TK]);

  if (!u) {
    return (
      <View style={{ flex: 1, backgroundColor: P.bone, paddingTop: ins.top + 8, paddingHorizontal: PAD }}>
        <Backdrop kind="suzani" />
        <StatusBar style="dark" />
        {me.error ? <Status error={me.error} onRetry={() => me.refetch()} style={{ marginTop: 60 }} /> : (
          <View style={{ gap: 18 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Skeleton w={64} h={64} r={32} />
              <View style={{ flex: 1, gap: 8 }}><Skeleton w="70%" h={22} /><Skeleton w="50%" h={12} /></View>
            </View>
            <Skeleton w="80%" h={32} style={{ marginTop: 6 }} />
            <Skeleton h={170} r={20} />
            <Skeleton h={74} r={20} />
            <Skeleton h={260} r={24} />
          </View>
        )}
      </View>
    );
  }

  const level = achievements(TK, letters.data, u.savedCount);
  const activeT = TK.filter((x) => x.status === 'active').length;
  const activeD = (disputes.data ?? []).filter((d) => d.status === 'yangi' || d.status === 'korib').length;
  const lastAdmin = [...(chat.data ?? [])].reverse().find((m) => m.from === 'admin');
  const main = (cards.data ?? []).find((c) => c.id === u.mainCardId);

  const lived = TK.filter((x) => x.status === 'used');
  const hoursLived = Math.round(lived.reduce((n, x) => n + dayHours(x.door), 0));
  const coming = pages.find((x) => x.status === 'active');
  const stats = [
    { v: hoursLived, k: t('boshqa hayotda soat'), go: () => router.push('/history') },
    { v: new Set(lived.map((x) => x.door.master)).size, k: t('usta bilan tanish'), go: () => router.push('/history') },
    { v: letters.data?.length ?? 0, k: t('xat yozildi'), go: () => router.push('/letters') },
  ];
  const help = [
    { n: t('Shaxsiy maʼlumotlar'), v: phoneFmt(u.phone), go: '/pedit' },
    { n: t('Bildirishnomalar'), v: u.unreadNotif ? t('{n} ta yangi', { n: u.unreadNotif }) : '', go: '/notifications' },
    { n: t('Nizo va qaytarish'), v: activeD ? t('{n} ochiq', { n: activeD }) : '', go: '/disputes' },
    { n: t('Savol-javob'), go: '/faq' },
    { n: t('Qanday ishlaydi'), go: '/how' },
  ];

  const logout = () => confirm({
    title: t('Hisobdan chiqasizmi?'),
    body: t('Qayta kirish uchun raqamingizni kod bilan yana tasdiqlaysiz.'),
    ok: t('CHIQISH'),
    onOk: () => {
      useSession.getState().signOut();
      qc.clear();
      router.replace('/reg');
      say(t('Hisobdan chiqdingiz'));
    },
  });

  const inner = width - PAD * 2;
  const half = (inner - 10) / 2;

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <Backdrop kind="suzani" />
      <StatusBar style="dark" />
      <ScrollView refreshControl={refresh} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: ins.top + 8, paddingBottom: 124 + ins.bottom }}>
        <View style={{ paddingHorizontal: PAD, minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Title a={t('Pasport')} size={34} style={{ flex: 1 }} />
          <IconBtn icon="pencil" label={t('Profilni tahrirlash')} onPress={() => router.push('/pedit')} />
          <IconBtn icon="settings" label={t('Sozlamalar')} onPress={() => router.push('/settings')} />
        </View>

        <View style={{ marginTop: 14, marginHorizontal: PAD }}><Passport u={u} level={level} width={inner} /></View>

        {/* unread secretariat answer */}
        {u.unreadChat > 0 && !!lastAdmin && (
          <Animated.View entering={FadeInDown.duration(240)} style={{ marginTop: 10, marginHorizontal: PAD }}>
            <Tap onPress={() => router.push('/chat')} label={t('Kotibiyatdan yangi javob')} style={{ borderRadius: 22, backgroundColor: G.job, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: P.ink, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: TF.displayMed, fontSize: 17, color: P.latte }}>b.</Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.walnut }}>{t('Kotibiyatdan yangi javob')}</Text>
                <Text numberOfLines={1} style={{ fontFamily: TF.bodyMed, fontSize: 14, color: P.ink }}>{lastAdmin.text || t('Rasm yubordi')}</Text>
              </View>
              <Icon name="chevron-right" size={16} color={P.walnut} />
            </Tap>
          </Animated.View>
        )}

        <Head title={t('Yashagan hayotlaringiz')} action={TK.length ? t('Hammasi') : undefined} onAction={() => router.push('/history')} style={{ marginBottom: 0 }} />
        {pages.length ? <Shelf pages={pages} w={width} t={t} /> : tickets.isLoading ? <Skeleton h={170} r={20} style={{ margin: PAD, width: 'auto' as never }} /> : (
          <Tap onPress={() => router.navigate('/catalog')} label={t('Birinchi kunni tanlash')} style={{
            marginTop: 14, marginHorizontal: PAD, borderRadius: 26, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}`,
            alignItems: 'center', gap: 6, paddingHorizontal: 30, paddingTop: 10, paddingBottom: 22, overflow: 'hidden',
          }}>
            <View style={{ marginBottom: 6 }}><Vignette scene="saved" /></View>
            <Text style={{ fontFamily: TF.displaySemi, fontSize: 18, color: P.ink }}>{t('Pasport hali boʻsh')}</Text>
            <Text style={{ fontFamily: TF.body, fontSize: 13, lineHeight: 18, color: P.meta, textAlign: 'center' }}>{t('Birinchi yashagan kuningiz shu yerda sahifa boʻlib qoladi.')}</Text>
          </Tap>
        )}

        {/* the year */}
        <Head title={t('Yilingiz')} action={t('Taqvim')} onAction={() => router.push('/calendar')} style={{ marginBottom: 4 }} />
        <YearSun tickets={TK} size={Math.min(inner, 340)} />
        <View style={{ marginTop: 4 }}><YearLegend /></View>
        <View style={{ flexDirection: 'row', marginTop: 22, marginHorizontal: PAD }}>
          {stats.map((x, i) => (
            <Tap key={x.k} onPress={x.go} label={`${x.v} ${x.k}`} style={{ flex: 1, paddingLeft: i ? 14 : 0, borderLeftWidth: i ? 1 : 0, borderLeftColor: P.line }}>
              <Count n={x.v} />
              <Text numberOfLines={2} style={{ fontFamily: TF.body, fontSize: 13, lineHeight: 17, color: P.ink2 }}>{x.k}</Text>
            </Tap>
          ))}
        </View>

        <View style={{ marginTop: 28, marginHorizontal: PAD }}><Dream u={u} doors={doors.data ?? NONE} onSave={(dream) => save.mutate({ dream })} /></View>

        {/* sections as pictures */}
        <View style={{ marginTop: 10, marginHorizontal: PAD, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Tile w={half} bg={coming ? GROUND[discOf(coming.door.icon)].bg : '#C9B08E'} ink={coming ? GROUND[discOf(coming.door.icon)].ink : P.ink} title={t('Chiptalar')} value={activeT ? t('{n} faol', { n: activeT }) : t('Hozircha yoʻq')} go="/ticket">
            <View style={{ position: 'absolute', right: -26, top: -26 }}><Disc kind={coming ? discOf(coming.door.icon) : 'sun'} size={118} /></View>
          </Tile>
          <Tile w={half} bg="#2B1A12" ink="#FBF3E6" title={t('Yutuqlar')} value={`${level.earned} / ${level.badges.length}`} go="/achievements">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: 78, gap: 6 }}>
              {level.badges.map((b) => <View key={b.id} style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: b.got ? '#EFA94A' : 'rgba(251,243,230,.13)' }}>{b.got && <Icon name={b.icon} size={12} color="#2B1A12" />}</View>)}
            </View>
          </Tile>
          <Tile w={half} bg={P.latte} ink={P.ink} title={t('Saqlanganlar')} value={u.savedCount ? t('{n} ta eshik', { n: u.savedCount }) : t('Hozircha yoʻq')} go="/saved">
            {saved.data?.length ? (
              <View style={{ flexDirection: 'row' }}>{saved.data.slice(0, 3).map((d, i) => <Thumb key={d.id} door={d} size={54} style={{ marginLeft: i ? -16 : 0, borderWidth: 3, borderColor: P.latte }} />)}</View>
            ) : <Icon name="heart" size={34} color={P.coffee} />}
          </Tile>
          <Tile w={half} bg="#8C5430" ink="#FBF3E6" title={t('Toʻlov')} value={main ? `${main.brand} ${cardNum(main).replace('••••', '••')}` : t('Karta yoʻq')} go="/cards">
            <View style={{ width: 84, height: 54, borderRadius: 9, backgroundColor: '#F1D9BC', transform: [{ rotate: '-8deg' }], padding: 8, justifyContent: 'space-between' }}>
              <View style={{ width: 16, height: 12, borderRadius: 3, backgroundColor: '#D9A066' }} />
              <View style={{ width: 46, height: 5, borderRadius: 3, backgroundColor: '#A9763F' }} />
            </View>
          </Tile>
          <Tile w={half} bg="#D9A066" ink={P.ink} title={t('Doʻstni taklif qilish')} value={u.ownCode ?? u.promo?.code ?? u.inviteCode ?? t('Promo kodlar')} go="/promocode">
            <Svg width={86} height={56} viewBox="0 0 86 56"><Path d="M6 0H80A6 6 0 0 1 86 6V20A8 8 0 0 0 86 36V50A6 6 0 0 1 80 56H6A6 6 0 0 1 0 50V36A8 8 0 0 0 0 20V6A6 6 0 0 1 6 0Z" fill="#FBF3E6" /><Path d="M60 6V52" stroke="#D9A066" strokeWidth={2} strokeDasharray="4 4" /><Path d="M14 20H46M14 30H38" stroke="#A9593A" strokeWidth={4} strokeLinecap="round" /></Svg>
          </Tile>
          <Tile w={half} bg={P.linen} ink={P.ink} title={t('Kotibiyat')} value={u.unreadChat ? t('{n} ta yangi', { n: u.unreadChat }) : t('Savol yozish')} go="/chat">
            <Svg width={82} height={58} viewBox="0 0 82 58"><Path d="M10 0H44A10 10 0 0 1 54 10V24A10 10 0 0 1 44 34H18L6 43V32A10 10 0 0 1 0 24V10A10 10 0 0 1 10 0Z" fill={P.white} /><Path d="M38 18H72A10 10 0 0 1 82 28V40A10 10 0 0 1 76 49V58L65 50H38A10 10 0 0 1 28 40V28A10 10 0 0 1 38 18Z" fill={P.coffee} /></Svg>
          </Tile>
        </View>

        <Card pad={0} style={{ marginTop: 10, marginHorizontal: PAD }}>
          {help.map((x, i) => <Row key={x.go} first={!i} title={x.n} value={x.v} onPress={() => router.push(x.go)} />)}
        </Card>

        <Tap onPress={logout} label={t('Hisobdan chiqish')} style={{ marginTop: 10, alignSelf: 'center', height: 52, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Icon name="log-out" size={17} color={P.ink2} />
          <Text style={{ fontFamily: TF.bodySemi, fontSize: 15, color: P.ink2 }}>{t('Hisobdan chiqish')}</Text>
        </Tap>
      </ScrollView>
    </View>
  );
}

const NONE: Door[] = [];

const Count = ({ n }: { n: number }) => <Text style={{ fontFamily: TF.display, fontSize: 32, lineHeight: 37, letterSpacing: -1.1, color: P.ink }}>{useCountUp(n)}</Text>;

/** A section of the passport: picture on top, name and state below. */
function Tile({ w, bg, ink, title, value, go, children }: { w: number; bg: string; ink: string; title: string; value: string; go: string; children: ReactNode }) {
  return (
    <Tap onPress={() => (go === '/ticket' ? router.navigate(go) : router.push(go))} label={`${title}, ${value}`} style={{ width: w, height: 158, borderRadius: 26, overflow: 'hidden', backgroundColor: bg, padding: 16, justifyContent: 'space-between' }}>
      <View style={{ flex: 1 }}>{children}</View>
      <View>
        <FitText style={{ fontFamily: TF.display, fontSize: 20, lineHeight: 25, letterSpacing: -0.6, color: ink }}>{title}</FitText>
        <Text numberOfLines={1} style={{ fontFamily: TF.bodyMed, fontSize: 13, lineHeight: 18, color: ink, opacity: 0.82 }}>{value}</Text>
      </View>
    </Tap>
  );
}

const COIN = 108;

/** Lived days as discs standing on a shelf: they roll in one after another when the screen opens. */
function Shelf({ pages, w, t }: { pages: Ticket[]; w: number; t: ReturnType<typeof useT> }) {
  const shown = pages.slice(0, 8);
  const more = pages.length - shown.length;
  const cell = COIN + 14;
  const span = PAD * 2 + (shown.length + 1) * cell;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 14 }} contentContainerStyle={{ paddingHorizontal: PAD }}>
      <View style={{ position: 'absolute', left: -PAD, width: Math.max(w, span), top: COIN, height: 3, borderRadius: 2, backgroundColor: P.ink }} />
      {shown.map((x, i) => {
        const word = t(bigWord(x.door));
        const day = dayText(x.dateLabel, t);
        return (
          <Tap key={x.id} onPress={() => router.push(`/${x.kind === 'premium' ? 'pticket' : 'jticket'}/${x.id}`)} label={`${word} · ${day}`} style={{ width: cell, gap: 1 }}>
            <RollIn size={COIN} from={w} delay={120 + i * 170}>
              <View style={{ width: COIN, height: COIN, borderRadius: COIN / 2, overflow: 'hidden', backgroundColor: GROUND[discOf(x.door.icon)].bg }}><Disc kind={discOf(x.door.icon)} size={COIN} /></View>
            </RollIn>
            <Text numberOfLines={1} style={{ marginTop: 14, fontFamily: TF.display, fontSize: fitSize(word, COIN, 18), lineHeight: 22, letterSpacing: -0.4, color: P.ink }}>{word}</Text>
            <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{day}</Text>
            {x.status === 'active' && <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.coffee }}>{t('Kutmoqda')}</Text>}
          </Tap>
        );
      })}
      <Tap onPress={() => (more > 0 ? router.push('/history') : router.navigate('/catalog'))} label={more > 0 ? t('Hammasi') : t('Yangi hayot tanlash')} style={{ width: COIN, gap: 1 }}>
        <View style={{ width: COIN, height: COIN, borderRadius: COIN / 2, borderWidth: 1.5, borderStyle: 'dashed', borderColor: P.onDark3, alignItems: 'center', justifyContent: 'center' }}>
          {more > 0 ? <Text style={{ fontFamily: TF.display, fontSize: 26, color: P.ink }}>+{more}</Text> : <Icon name="plus" size={24} color={P.coffee} />}
        </View>
        <Text numberOfLines={2} style={{ marginTop: 14, fontFamily: TF.bodyMed, fontSize: 13, lineHeight: 18, color: P.meta }}>{more > 0 ? t('Hammasi') : t('Yangi hayot tanlash')}</Text>
      </Tap>
    </ScrollView>
  );
}
