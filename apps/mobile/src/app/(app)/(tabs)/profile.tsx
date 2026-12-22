import { useCallback, useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { router, useFocusEffect } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { cardNum, memberNo, phoneFmt } from '@/components/profile/shared';
import { Card, IconBtn, Row, Skeleton, Status, Tap, Title } from '@/components/v3';
import { Avatar, Fill, GroupLabel, levelOf, PAD, short, useRefresh } from '@/components/v3/profile/kit';
import { bigWord } from '@/components/v3/work/helpers';
import { fitSize } from '@/components/v3/auth/words';
import { G, P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { useFrame } from '@/lib/frame';
import { K, useCards, useDisputes, useLetters, useMe, useOrders, useTickets } from '@/lib/queries';
import type { Ticket } from '@/lib/types';
import { useSession } from '@/store/session';
import { useUI } from '@/store/ui';

const FAN = [{ top: 16, r: '-7deg' }, { top: 4, r: '-1deg' }, { top: 14, r: '6deg' }];

/** Pasport — the member's lived days, numbers and every account section. */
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
  const orders = useOrders();
  const cards = useCards();
  const disputes = useDisputes();
  // same cache as useChat(), but without the 5s polling while the tab sits in the background
  const chat = useQuery({ queryKey: K.chat, queryFn: api.chat.list, enabled: !!token });

  const refresh = useRefresh(me.refetch, letters.refetch, tickets.refetch, orders.refetch, cards.refetch, disputes.refetch, chat.refetch);

  useFocusEffect(useCallback(() => {
    qc.invalidateQueries({ queryKey: K.me });
    qc.invalidateQueries({ queryKey: K.chat });
  }, [qc]));

  const u = me.data;
  const TK = useMemo(() => tickets.data ?? [], [tickets.data]);
  const O = orders.data ?? [];

  // lived days first, then the coming ones: these are the pages of the passport
  const pages = useMemo(() => {
    const rank = { used: 0, active: 1, cancelled: 2 };
    return TK.filter((x) => x.status !== 'cancelled').sort((a, b) => rank[a.status] - rank[b.status] || +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [TK]);

  if (!u) {
    return (
      <View style={{ flex: 1, backgroundColor: P.bone, paddingTop: ins.top + 8, paddingHorizontal: PAD }}>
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

  const fullName = [u.name, u.surname].filter(Boolean).join(' ') || t('Aʼzo');
  const level = levelOf(TK, t);
  // only wages that actually reached the card count as earned
  const earned = O.filter((o) => o.kind === 'booking' && o.status === 'paid_out').reduce((s, o) => s + o.amount, 0);
  const activeT = TK.filter((x) => x.status === 'active').length;
  const activeD = (disputes.data ?? []).filter((d) => d.status === 'yangi' || d.status === 'korib').length;
  const lastAdmin = [...(chat.data ?? [])].reverse().find((m) => m.from === 'admin');
  const main = (cards.data ?? []).find((c) => c.id === u.mainCardId);

  const stats = [
    { v: String(level.lived), k: t('kun yashaldi'), go: () => router.push('/history') },
    { v: String(letters.data?.length ?? 0), k: t('xat yozildi'), go: () => router.navigate('/mail') },
    { v: earned ? short(earned, t) : '0', k: t('soʻm topildi'), dark: true, go: () => router.push('/history?tab=1') },
  ];

  const mine = [
    { n: t('Chiptalar va tarix'), v: activeT ? t('{n} faol', { n: activeT }) : TK.length ? String(TK.length) : '', go: '/history' },
    { n: t('Taqvim'), go: '/calendar' },
    { n: t('Yutuqlar'), v: level.name, go: '/achievements' },
    { n: t('Saqlanganlar'), v: u.savedCount ? String(u.savedCount) : '', go: '/saved' },
    { n: t('Bildirishnomalar'), v: u.unreadNotif ? t('{n} ta yangi', { n: u.unreadNotif }) : '', go: '/notifications' },
    { n: t('Toʻlov usullari'), v: main ? `${main.brand} ${cardNum(main).replace('••••', '••')}` : t('Karta yoʻq'), go: '/cards' },
    { n: t('Promo va taklif kodi'), v: u.promo?.code ?? u.inviteCode ?? u.ownCode ?? '', go: '/promocode' },
  ];
  const help = [
    { n: t('Kotibiyat bilan chat'), v: u.unreadChat ? t('{n} ta yangi', { n: u.unreadChat }) : '', go: '/chat' },
    { n: t('Nizo va qaytarish'), v: activeD ? t('{n} ochiq', { n: activeD }) : '', go: '/disputes' },
    { n: t('Savol-javob'), go: '/faq' },
    { n: t('Qanday ishlaydi'), go: '/how' },
  ];
  const account = [
    { n: t('Shaxsiy maʼlumotlar'), v: phoneFmt(u.phone), go: '/pedit' },
    { n: t('Sozlamalar'), go: '/settings' },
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

  const group = (items: { n: string; v?: string; go: string }[]) => (
    <Card pad={0} style={{ marginHorizontal: PAD }}>
      {items.map((x, i) => <Row key={x.go} first={!i} title={x.n} value={x.v} onPress={() => router.push(x.go)} />)}
    </Card>
  );

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <StatusBar style="dark" />
      <ScrollView refreshControl={refresh} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: ins.top + 8, paddingBottom: 110 + ins.bottom }}>
        {/* identity */}
        <View style={{ paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Tap onPress={() => router.push('/pedit')} label={t('Profilni tahrirlash')} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Avatar name={fullName} uri={u.avatar} size={64} ring={level.value} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text numberOfLines={1} style={{ fontFamily: TF.displaySemi, fontSize: 24, letterSpacing: -0.6, color: P.ink }}>{fullName}</Text>
              <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 13, color: P.ink2 }}>
                {t('{name} · {n}-daraja · {p}%', { name: level.name, n: level.n, p: Math.round(level.value * 100) })}
              </Text>
            </View>
          </Tap>
          <IconBtn icon="settings" label={t('Sozlamalar')} onPress={() => router.push('/settings')} />
        </View>

        <Title a={t('Yashagan')} i={t('hayotlaringiz')} size={32} style={{ marginTop: 24, marginHorizontal: PAD }} />

        {pages.length ? <Fan pages={pages} w={width - PAD * 2} t={t} /> : tickets.isLoading ? <Skeleton h={170} r={20} style={{ margin: PAD, width: 'auto' as never }} /> : (
          <Tap onPress={() => router.navigate('/catalog')} label={t('Birinchi kunni tanlash')} style={{
            marginTop: 18, marginHorizontal: PAD, height: 172, borderRadius: 24, borderWidth: 1.5, borderStyle: 'dashed', borderColor: P.onDark3,
            alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 30,
          }}>
            <Icon name="plus" size={22} color={P.coffee} />
            <Text style={{ fontFamily: TF.displaySemi, fontSize: 18, color: P.ink }}>{t('Pasport hali boʻsh')}</Text>
            <Text style={{ fontFamily: TF.body, fontSize: 13, lineHeight: 18, color: P.meta, textAlign: 'center' }}>{t('Birinchi yashagan kuningiz shu yerda sahifa boʻlib qoladi.')}</Text>
          </Tap>
        )}

        {/* numbers */}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 18, marginHorizontal: PAD }}>
          {stats.map((x) => (
            <Tap key={x.k} onPress={x.go} label={`${x.v} ${x.k}`} style={{
              flex: 1, borderRadius: 20, paddingVertical: 14, paddingHorizontal: 12, gap: 4, backgroundColor: x.dark ? P.ink : P.white,
              boxShadow: x.dark ? undefined : `0 1px 0 ${P.hairline}`,
            }}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: TF.display, fontSize: x.v.length > 6 ? 19 : 24, lineHeight: 28, letterSpacing: -0.6, color: x.dark ? P.onDark : P.ink }}>{x.v}</Text>
              <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: x.dark ? P.onDark3 : P.ink2 }}>{x.k}</Text>
            </Tap>
          ))}
        </View>

        {/* unread secretariat answer */}
        {u.unreadChat > 0 && !!lastAdmin && (
          <Animated.View entering={FadeInDown.duration(240)} style={{ marginTop: 12, marginHorizontal: PAD }}>
            <Tap onPress={() => router.push('/chat')} label={t('Kotibiyatdan yangi javob')} style={{ borderRadius: 22, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
              <Fill colors={G.job} />
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: P.ink, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: TF.accent, fontSize: 20, color: P.latte }}>b.</Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.walnut }}>{t('Kotibiyatdan yangi javob')}</Text>
                <Text numberOfLines={1} style={{ fontFamily: TF.bodyMed, fontSize: 14, color: P.ink }}>{lastAdmin.text || t('Rasm yubordi')}</Text>
              </View>
              <Icon name="chevron-right" size={16} color={P.walnut} />
            </Tap>
          </Animated.View>
        )}

        <View style={{ height: 16 }} />
        {group(mine)}
        <GroupLabel>{t('Yordam')}</GroupLabel>
        {group(help)}
        <GroupLabel>{t('Hisob')}</GroupLabel>
        {group(account)}

        <Tap onPress={logout} label={t('Hisobdan chiqish')} style={{
          marginTop: 18, marginHorizontal: PAD, height: 54, borderRadius: 27, borderWidth: 1.5, borderColor: P.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
        }}>
          <Icon name="log-out" size={17} color={P.ink} />
          <Text style={{ fontFamily: TF.bodySemi, fontSize: 15, color: P.ink }}>{t('Hisobdan chiqish')}</Text>
        </Tap>
        <Text style={{ marginTop: 16, textAlign: 'center', fontFamily: TF.mono, fontSize: 11, color: P.meta }}>
          {t('Aʼzo № {n} · {city} · {y} yildan', { n: memberNo(u.phone), city: t(u.city || 'Toshkent'), y: new Date(u.createdAt).getFullYear() })}
        </Text>
      </ScrollView>
    </View>
  );
}

/** Three overlapping passport pages and a dashed slot for the next life. */
function Fan({ pages, w, t }: { pages: Ticket[]; w: number; t: ReturnType<typeof useT> }) {
  const shown = pages.slice(0, 3);
  const more = pages.length - shown.length;
  const step = Math.min(92, (w - 54 - 8 - 100) / 2);
  const slotLeft = shown.length === 3 ? w - 54 : shown.length * step + 24;
  const dashed = { position: 'absolute', top: 18, height: 142, borderRadius: 18, borderWidth: 1.5, borderStyle: 'dashed', borderColor: P.onDark3, alignItems: 'center', justifyContent: 'center', gap: 4 } as const;
  const jobs = shown.filter((x) => x.kind === 'job').map((x) => x.id);
  return (
    <View style={{ height: 184, marginTop: 18, marginHorizontal: PAD }}>
      {shown.map((x, i) => {
        const second = x.kind === 'job' && jobs.indexOf(x.id) === 1; // two caramel pages in a row would blur together
        const dark = x.kind === 'premium' || second;
        return (
          <Animated.View key={x.id} entering={FadeInDown.delay(i * 70).duration(300)} style={{ position: 'absolute', left: i * step, top: FAN[i].top }}>
            <View style={{ transform: [{ rotate: FAN[i].r }] }}>
              <Tap onPress={() => router.push(`/${x.kind === 'premium' ? 'pticket' : 'jticket'}/${x.id}`)} label={`${bigWord(x.door)} · ${x.dateLabel}`}
                style={{ width: 100, height: 150, borderRadius: 20, overflow: 'hidden', padding: 12, justifyContent: 'space-between', boxShadow: '0 16px 26px -16px rgba(46,33,26,.6)' }}>
                <Fill colors={second ? ['#8A6143', '#5A3E2C'] : G.card(x.kind === 'premium')} />
                <Text numberOfLines={2} style={{ fontFamily: TF.bodyBold, fontSize: 9, letterSpacing: 0.7, color: second ? '#F3DDBF' : dark ? P.latte : P.walnut, textTransform: 'uppercase' }}>
                  {x.status === 'active' ? `${t('Kutmoqda')}\n${x.dateLabel}` : x.dateLabel}
                </Text>
                <Text numberOfLines={1} style={{ fontFamily: TF.display, fontSize: fitSize(t(bigWord(x.door)), 70, 18), letterSpacing: -0.4, color: dark ? P.onDark : P.ink }}>{t(bigWord(x.door))}</Text>
              </Tap>
            </View>
          </Animated.View>
        );
      })}
      {more > 0 ? (
        <Tap onPress={() => router.push('/history')} label={t('Hammasi')} style={[dashed, { left: slotLeft, width: 54 }]}>
          <Text style={{ fontFamily: TF.displayMed, fontSize: 20, color: P.coffee }}>+</Text>
          <Text style={{ fontFamily: TF.monoMed, fontSize: 12, color: P.ink }}>{more}</Text>
        </Tap>
      ) : (
        <Tap onPress={() => router.navigate('/catalog')} label={t('Yangi hayot tanlash')} style={[dashed, { left: slotLeft, right: 0 }]}>
          <Icon name="plus" size={18} color={P.coffee} />
          {shown.length < 3 && <Text style={{ fontFamily: TF.bodyMed, fontSize: 12, color: P.meta, textAlign: 'center', paddingHorizontal: 8 }}>{t('Yangi hayot tanlash')}</Text>}
        </Tap>
      )}
    </View>
  );
}
