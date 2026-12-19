import { Fragment, useCallback, useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router, useFocusEffect } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linear, Radial } from '@/components/Gradients';
import { Icon, type IconName } from '@/components/Icon';
import { Avatar, Card, IconBtn, Pill, Press, Section, Skeleton, SkeletonList } from '@/components/kit';
import { Row, Status } from '@/components/ui';
import { cardNum, memberNo, phoneFmt, useRefresh } from '@/components/profile/shared';
import { C, F, R } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { fmt } from '@/lib/format';
import { K, useCards, useDisputes, useLetters, useMe, useOrders, useTickets } from '@/lib/queries';
import { useSession } from '@/store/session';
import { useUI } from '@/store/ui';

const PAD = 22;

type Item = { icon: IconName; n: string; sub?: string; go: () => void; badge?: number; count?: number };

/** Screen 40 · Profil — design-ref/screens.html L281 */
export default function Profile() {
  const t = useT();
  const ins = useSafeAreaInsets();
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
  const L = letters.data ?? [];
  const TK = tickets.data ?? [];
  const O = useMemo(() => orders.data ?? [], [orders.data]);
  const CH = chat.data ?? [];

  // only wages that actually reached the card count as "earned"
  const earned = useMemo(() => O.filter((o) => o.kind === 'booking' && o.status === 'paid_out').reduce((s, o) => s + o.amount, 0), [O]);
  const activeD = (disputes.data ?? []).filter((d) => d.status === 'yangi' || d.status === 'korib').length;
  const activeT = TK.filter((x) => x.status === 'active').length;
  const unread = u?.unreadChat ?? 0;
  const lastAdmin = [...CH].reverse().find((m) => m.from === 'admin');

  if (!u) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top + 16 }}>
        {me.error ? <Status error={me.error} onRetry={() => me.refetch()} style={{ marginTop: 60 }} /> : (
          <View style={{ gap: 26 }}>
            <View style={{ paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', gap: 16, paddingTop: 48 }}>
              <Skeleton w={76} h={76} r={38} />
              <View style={{ flex: 1, gap: 10 }}>
                <Skeleton w="70%" h={24} />
                <Skeleton w="50%" h={10} />
                <Skeleton w={70} h={16} r={4} />
              </View>
            </View>
            <View style={{ paddingHorizontal: PAD }}><Skeleton h={70} r={R.md} /></View>
            <SkeletonList rows={4} />
          </View>
        )}
      </View>
    );
  }

  const fullName = [u.name, u.surname].filter(Boolean).join(' ') || t('Aʼzo');
  const hasPremium = L.length > 0 || TK.some((x) => x.kind === 'premium');
  const hasJob = TK.some((x) => x.kind === 'job');
  const pills: { n: string; c: string }[] = [
    ...(hasPremium ? [{ n: t('PREMIUM'), c: C.amber }] : []),
    ...(hasJob ? [{ n: t('ISH KUNI'), c: C.greenSoft }] : []),
  ];
  if (!pills.length) pills.push({ n: t('AʼZO'), c: C.muted });
  const since = new Date(u.createdAt).getFullYear();

  const stats = [
    { v: String(L.length), k: t('XAT'), c: C.ink, go: () => router.navigate('/mail') },
    { v: String(TK.length), k: t('CHIPTA'), c: C.ink, go: () => router.push('/history') },
    { v: fmt(earned), k: t('ISHLADI, SOʻM'), c: C.greenSoft, go: () => router.push('/history?tab=1') },
  ];

  const main = (cards.data ?? []).find((c) => c.id === u.mainCardId);
  const nCards = cards.data?.length ?? 0;
  const promo = u.promo?.code ?? u.inviteCode;

  const groups: { k: string; items: Item[] }[] = [
    {
      k: t('MENING'), items: [
        { icon: 'ticket', n: t('Chiptalar va tarix'), sub: activeT ? t('{n} ta faol chipta', { n: activeT }) : t('{n} chipta · {m} toʻlov', { n: TK.length, m: O.length }), go: () => router.push('/history') },
        { icon: 'bookmark', n: t('Saqlanganlar'), sub: u.savedCount ? t('{n} ta eshik', { n: u.savedCount }) : t('Yoqqan eshiklarni saqlang'), go: () => router.push('/saved'), count: u.savedCount },
        { icon: 'bell', n: t('Bildirishnomalar'), sub: u.unreadNotif ? t('{n} ta yangi', { n: u.unreadNotif }) : t('Hammasi oʻqilgan'), go: () => router.push('/notifications'), badge: u.unreadNotif },
        { icon: 'credit-card', n: t('Toʻlov usullari'), sub: main ? `${main.brand} ${cardNum(main)} · ${t('asosiy')}` : t('Karta qoʻshilmagan'), go: () => router.push('/cards'), count: nCards },
        { icon: 'ticket-percent', n: t('Promo va taklif kodi'), sub: promo ? `${promo} · ${t('faol')}` : t('Kod kiritish'), go: () => router.push('/promocode') },
      ],
    },
    {
      k: t('YORDAM'), items: [
        { icon: 'message-circle', n: t('Kotibiyat chat'), sub: unread ? t('{n} ta yangi javob', { n: unread }) : t('Savol boʻlsa — shu yerga yozing'), go: () => router.push('/chat'), badge: unread },
        { icon: 'scale', n: t('Nizo va qaytarish'), sub: activeD ? t('{n} ta faol soʻrov', { n: activeD }) : t('Pul, sana yoki smena muammosi'), go: () => router.push('/disputes'), count: activeD },
        { icon: 'circle-help', n: t('Savol-javob'), sub: t('Eng koʻp soʻraladigan savollar'), go: () => router.push('/faq') },
        { icon: 'door-open', n: t('Qanday ishlaydi'), sub: t('Premium va Ish kuni — qadamma-qadam'), go: () => router.push('/how') },
      ],
    },
    {
      k: t('HISOB'), items: [
        { icon: 'user', n: t('Shaxsiy maʼlumotlar'), sub: `${fullName} · ${phoneFmt(u.phone)}`, go: () => router.push('/pedit') },
        { icon: 'settings', n: t('Sozlamalar'), sub: t('Til, bildirishnoma, maxfiylik'), go: () => router.push('/settings') },
      ],
    },
  ];

  const logout = () => confirm({
    title: t('Hisobdan chiqasizmi?'),
    body: t('Qayta kirish uchun telefon raqamingizga SMS-kod keladi.'),
    ok: t('CHIQISH'),
    onOk: () => {
      useSession.getState().signOut();
      qc.clear();
      router.replace('/reg');
      say(t('Hisobdan chiqdingiz'));
    },
  });

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 300 + ins.top }}>
        <Linear stops={[['#1c140e', 0], [C.bg, 1]]} />
        <Radial cx={0.2} cy={0.25} rx={0.7} ry={0.5} stops={[['rgba(228,182,115,.14)', 0], ['rgba(228,182,115,0)', 1]]} />
      </View>

      <ScrollView refreshControl={refresh} contentContainerStyle={{ paddingTop: ins.top + 8, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* top bar */}
        <View style={{ paddingHorizontal: PAD, minHeight: 40, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2.2, color: C.amber }}>{t('PROFIL')}</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <IconBtn icon="bell" label={t('Bildirishnomalar')} badge={u.unreadNotif || undefined} onPress={() => router.push('/notifications')} />
            <IconBtn icon="settings" label={t('Sozlamalar')} onPress={() => router.push('/settings')} />
          </View>
        </View>

        {/* identity */}
        <Animated.View entering={FadeInDown.duration(280)} style={{ paddingTop: 14, paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Press onPress={() => router.push('/pedit')} accessibilityLabel={t('Rasmni oʻzgartirish')} scale={0.94}
            style={{ width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 34px rgba(255,200,120,.22)' }}>
            <Avatar uri={u.avatar} name={fullName} size={80} />
            <View style={{
              position: 'absolute', right: -1, bottom: -1, width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center',
              backgroundColor: C.surface, borderWidth: 1, borderColor: C.amberRing45,
            }}>
              <Icon name={u.avatar ? 'pencil' : 'image'} size={12} color={C.amber} />
            </View>
          </Press>
          <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
            <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 30, lineHeight: 32, color: C.ink }}>{fullName}</Text>
            <Text numberOfLines={1} style={{ fontFamily: F.mono, fontSize: 11, letterSpacing: 0.88, color: C.dim }}>
              {t('AʼZO № {n} · {city}', { n: memberNo(u.phone), city: t(u.city || 'Toshkent').toUpperCase() })}
            </Text>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              {pills.map((b) => <Pill key={b.n} label={b.n} color={b.c} />)}
              <Text style={{ fontFamily: F.mono, fontSize: 10, color: C.dim }}>{t('{y} yildan', { y: since })}</Text>
            </View>
          </View>
        </Animated.View>

        {/* stats */}
        <Animated.View entering={FadeInDown.delay(60).duration(280)} style={{ marginTop: 20, marginHorizontal: PAD }}>
          <Card pad={0} style={{ flexDirection: 'row' }}>
            {stats.map((x, i) => (
              <Press key={x.k} onPress={x.go} scale={0.96} style={{
                flex: 1, paddingVertical: 14, paddingHorizontal: 14, gap: 5,
                borderLeftWidth: i ? 1 : 0, borderLeftColor: C.line,
              }}>
                <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.serif, fontSize: 26, lineHeight: 28, color: x.c }}>{x.v}</Text>
                <Text numberOfLines={1} style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.4, color: C.dim }}>{x.k}</Text>
              </Press>
            ))}
          </Card>
        </Animated.View>

        {/* unread secretariat answer */}
        {unread > 0 && !!lastAdmin && (
          <Animated.View entering={FadeInDown.delay(100).duration(280)} style={{ marginTop: 14, marginHorizontal: PAD }}>
            <Press onPress={() => router.push('/chat')} style={{
              paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12, overflow: 'hidden', borderRadius: R.sm,
            }}>
              <Linear angle={170} stops={[[C.paper, 0], [C.paper2, 1]]} />
              <View style={{ width: 32, height: 32, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
                <Radial cx={0.35} cy={0.3} rx={0.8} ry={0.8} stops={[[C.wax, 0], [C.waxDark, 1]]} />
                <Text style={{ fontFamily: F.romanSemi, fontSize: 10, color: '#f3d6b0' }}>BK</Text>
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text numberOfLines={1} style={{ fontFamily: F.fellItalic, fontSize: 15, color: C.paperInk }}>
                  {lastAdmin.text || t('Rasm yubordi')}
                </Text>
                <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.08, color: C.red }}>{t('KOTIBIYATDAN · YANGI JAVOB')}</Text>
              </View>
              <Icon name="chevron-right" size={18} color={C.paperInk} />
            </Press>
          </Animated.View>
        )}

        {/* grouped menu */}
        {groups.map((gr, gi) => (
          <Animated.View key={gr.k} entering={FadeInDown.delay(120 + gi * 50).duration(280)} style={{ paddingTop: 24, gap: 10 }}>
            <Section title={gr.k} />
            <Card pad={0} style={{ marginHorizontal: PAD, paddingHorizontal: 14 }}>
              {gr.items.map((it, i) => (
                <Fragment key={it.n}>
                  {i > 0 && <View style={{ height: 1, marginLeft: 50, backgroundColor: C.line }} />}
                  <Row
                    icon={it.icon} title={it.n} sub={it.sub} onPress={it.go} badge={it.badge || undefined}
                    right={!it.badge && !!it.count ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={{ fontFamily: F.monoBold, fontSize: 12, color: C.muted }}>{it.count}</Text>
                        <Icon name="chevron-right" size={18} color={C.dim} />
                      </View>
                    ) : undefined}
                  />
                </Fragment>
              ))}
            </Card>
          </Animated.View>
        ))}

        {/* footer */}
        <View style={{ paddingTop: 26, paddingHorizontal: PAD, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Press onPress={logout} hitSlop={10} style={{
            height: 40, paddingHorizontal: 14, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 8,
            borderWidth: 1, borderColor: 'rgba(224,122,110,.35)',
          }}>
            <Icon name="log-out" size={15} color={C.redPale} />
            <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: C.redPale }}>{t('Chiqish')}</Text>
          </Press>
          <Text style={{ fontFamily: F.mono, fontSize: 10, letterSpacing: 1.4, color: '#4d4237' }}>BIRKUN 1.0 · MMXXVI</Text>
        </View>
      </ScrollView>
    </View>
  );
}
