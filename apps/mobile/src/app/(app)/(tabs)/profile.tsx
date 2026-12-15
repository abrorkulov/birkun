import { useCallback, useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linear, Radial } from '@/components/Gradients';
import { Icon, type IconName } from '@/components/Icon';
import { Status, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { LANGS, useT } from '@/i18n';
import { api } from '@/lib/api';
import { fmt, initials } from '@/lib/format';
import { K, useCards, useDisputes, useLetters, useMe, useOrders, useTickets } from '@/lib/queries';
import type { Card } from '@/lib/types';
import { useSession } from '@/store/session';
import { useUI } from '@/store/ui';

const PAD = 22;

/** "+998901234567" -> "+998 90 123 45 67" */
const phoneFmt = (p: string) => {
  const d = p.replace(/\D/g, '');
  if (d.length !== 12) return p;
  return `+${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}`;
};
const cardNum = (c: Card) => (c.brand === 'Click' ? `+998 ••• •• ${c.last4.slice(-2)}` : `•••• ${c.last4}`);

type Item = { icon: IconName; n: string; sub: string; go: () => void; badge?: number };

/** Screen 40 · Profil — design-ref/screens.html L281 */
export default function Profile() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const token = useSession((s) => s.token);

  const me = useMe();
  const letters = useLetters();
  const tickets = useTickets();
  const orders = useOrders();
  const cards = useCards();
  const disputes = useDisputes();
  // same cache as useChat(), but without the 5s polling while the tab sits in the background
  const chat = useQuery({ queryKey: K.chat, queryFn: api.chat.list, enabled: !!token });

  useFocusEffect(useCallback(() => {
    qc.invalidateQueries({ queryKey: K.me });
    qc.invalidateQueries({ queryKey: K.chat });
  }, [qc]));

  const u = me.data;
  const L = letters.data ?? [];
  const TK = tickets.data ?? [];
  const O = orders.data ?? [];
  const CH = chat.data ?? [];

  const earned = useMemo(() => O.filter((o) => o.kind === 'booking').reduce((s, o) => s + o.amount, 0), [O]);
  const activeD = (disputes.data ?? []).filter((d) => d.status === 'yangi' || d.status === 'korib').length;
  const unread = u?.unreadChat ?? 0;
  const lastAdmin = [...CH].reverse().find((m) => m.from !== 'user');
  const lastMsg = CH[CH.length - 1];

  if (!u) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top + 40 }}>
        <Status loading={me.isLoading} error={me.error} onRetry={() => me.refetch()} />
      </View>
    );
  }

  const fullName = [u.name, u.surname].filter(Boolean).join(' ');
  const hasPremium = L.length > 0 || TK.some((x) => x.kind === 'premium');
  const hasJob = TK.some((x) => x.kind === 'job');
  const badges: { n: string; c: string }[] = [
    ...(hasPremium ? [{ n: t('PREMIUM'), c: C.amber }] : []),
    ...(hasJob ? [{ n: t('ISH KUNI'), c: C.greenSoft }] : []),
  ];
  if (!badges.length) badges.push({ n: t('AʼZO'), c: C.muted });

  const stats = [
    { v: String(L.length), k: t('XAT'), c: C.ink, go: () => router.navigate('/mail') },
    { v: String(TK.length), k: t('CHIPTA'), c: C.ink, go: () => router.push('/history') },
    { v: fmt(earned), k: t('ISHLADI'), c: C.greenSoft, go: () => router.push('/history?tab=1') },
  ];

  const main = (cards.data ?? []).find((c) => c.id === u.mainCardId);
  const promoCode = u.promo?.code ?? u.inviteCode;
  const notifOn = Object.values(u.notif ?? {}).filter(Boolean).length;
  const greet = t('Assalomu alaykum, {name}! Bu — BirKun kotibiyati. Xat, toʻlov, smena yoki boshqa savol boʻlsa, shu yerga yozing.', { name: u.name });

  const groups: { k: string; items: Item[] }[] = [
    {
      k: t('MENING'), items: [
        { icon: 'ticket', n: t('Chiptalar va tarix'), sub: t('{n} chipta · {m} toʻlov', { n: TK.length, m: O.length }), go: () => router.push('/history') },
        { icon: 'credit-card', n: t('Toʻlov usullari'), sub: main ? `${main.brand} ${cardNum(main)} · ${t('asosiy')}` : t('Karta qoʻshilmagan'), go: () => router.push('/cards') },
        { icon: 'ticket-percent', n: t('Promo va taklif kodi'), sub: promoCode ? `${promoCode} · ${t('faol')}` : t('Kod kiritish'), go: () => router.push('/promocode') },
      ],
    },
    {
      k: t('KOTIBIYAT'), items: [
        { icon: 'message-circle', n: t('Kotibiyat bilan yozishish'), sub: lastMsg?.text ?? greet, go: () => router.push('/chat'), badge: unread },
        { icon: 'scale', n: t('Nizo va qaytarish'), sub: activeD ? t('{n} ta faol soʻrov', { n: activeD }) : t('Pul, sana yoki smena muammosi'), go: () => router.push('/disputes') },
        { icon: 'circle-help', n: t('Savol-javob'), sub: t('Eng koʻp soʻraladigan savollar'), go: () => router.push('/faq') },
      ],
    },
    {
      k: t('SOZLAMALAR'), items: [
        { icon: 'user', n: t('Shaxsiy maʼlumotlar'), sub: `${u.name} · ${phoneFmt(u.phone)}`, go: () => router.push('/pedit') },
        { icon: 'bell', n: t('Bildirishnomalar va til'), sub: `${LANGS[u.lang] ?? LANGS[0]} · ${t('{n} ta yoqilgan', { n: notifOn })}`, go: () => router.push('/settings') },
        { icon: 'shield-check', n: t('Maxfiylik va xavfsizlik'), sub: u.priv?.face ? t('Face ID yoqilgan') : t('Face ID oʻchiq'), go: () => router.push('/settings') },
      ],
    },
  ];

  const logout = () => {
    useSession.getState().signOut();
    qc.clear();
    router.replace('/reg');
    say(t('Hisobdan chiqdingiz'));
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {/* linear-gradient(180deg,#17110d 0%,#0f0b09 260px) */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 260 + ins.top }}>
        <Linear stops={[['#17110d', 0], [C.bg, 1]]} />
      </View>

      <ScrollView contentContainerStyle={{ paddingTop: ins.top + 8, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* header */}
        <View style={{ paddingHorizontal: PAD, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.amber }}>{t('PROFIL')}</Text>
          <Pressable hitSlop={12} onPress={() => { tap(); router.push('/settings'); }}>
            <Icon name="settings" size={20} color={C.muted} />
          </Pressable>
        </View>

        {/* identity */}
        <View style={{ paddingTop: 16, paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Pressable onPress={() => { tap(); router.push('/pedit'); }}
            style={{ width: 72, height: 72, borderRadius: 36, boxShadow: '0 0 0 1px rgba(228,182,115,.6), 0 0 30px rgba(255,200,120,.25)' }}>
            <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 36, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
              <Radial cx={0.5} cy={0.7} rx={0.7} ry={0.6} stops={[['#fff1cf', 0], ['#f0b866', 0.6], ['#b36b2a', 1]]} />
              <Text style={{ fontFamily: F.romanSemi, fontSize: 24, color: '#2a1a0e' }}>{initials(fullName)}</Text>
            </View>
            <View style={{
              position: 'absolute', right: -2, bottom: -2, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
              backgroundColor: C.bg, borderWidth: 1, borderColor: 'rgba(228,182,115,.5)',
            }}>
              <Icon name="pencil" size={11} color={C.amber} />
            </View>
          </Pressable>
          <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
            <Text numberOfLines={1} style={{ fontFamily: F.serif, fontSize: 30, lineHeight: 32, color: C.ink }}>{fullName}</Text>
            <Text numberOfLines={1} style={{ fontFamily: F.mono, fontSize: 11, letterSpacing: 0.88, color: C.dim }}>
              {t('AʼZO № {n} · {city}', { n: u.phone.replace(/\D/g, '').slice(-4).padStart(4, '0'), city: t(u.city || 'Toshkent').toUpperCase() })}
            </Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {badges.map((b) => (
                <View key={b.n} style={{ paddingVertical: 3, paddingHorizontal: 7, borderWidth: 1, borderColor: b.c }}>
                  <Text style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.26, color: b.c }}>{b.n}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* stats */}
        <View style={{ marginTop: 20, marginHorizontal: PAD, flexDirection: 'row', borderWidth: 1, borderColor: 'rgba(241,231,216,.1)' }}>
          {stats.map((x, i) => (
            <Pressable key={x.k} onPress={() => { tap(); x.go(); }}
              style={({ pressed }) => ({
                flex: 1, paddingVertical: 12, paddingHorizontal: 14, gap: 5, opacity: pressed ? 0.7 : 1,
                borderRightWidth: i < stats.length - 1 ? 1 : 0, borderRightColor: 'rgba(241,231,216,.08)',
              })}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.serif, fontSize: 24, lineHeight: 26, color: x.c }}>{x.v}</Text>
              <Text style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.44, color: C.dim }}>{x.k}</Text>
            </Pressable>
          ))}
        </View>

        {/* unread secretariat answer */}
        {unread > 0 && (
          <Pressable onPress={() => { tap(); router.push('/chat'); }}
            style={{ marginTop: 14, marginHorizontal: PAD, paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12, overflow: 'hidden' }}>
            <Linear angle={170} stops={[[C.paper, 0], [C.paper2, 1]]} />
            <View style={{ width: 30, height: 30, borderRadius: 15, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
              <Radial cx={0.35} cy={0.3} rx={0.8} ry={0.8} stops={[[C.wax, 0], [C.waxDark, 1]]} />
              <Text style={{ fontFamily: F.romanSemi, fontSize: 10, color: '#f3d6b0' }}>BK</Text>
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text numberOfLines={1} style={{ fontFamily: F.fellItalic, fontSize: 15, color: C.paperInk }}>{lastAdmin?.text ?? ''}</Text>
              <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.08, color: C.red }}>{t('KOTIBIYATDAN · YANGI JAVOB')}</Text>
            </View>
            <Icon name="chevron-right" size={18} color={C.paperInk} />
          </Pressable>
        )}

        {/* grouped rows */}
        {groups.map((gr) => (
          <View key={gr.k} style={{ paddingTop: 22, paddingHorizontal: PAD }}>
            <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.dim, paddingBottom: 4 }}>{gr.k}</Text>
            {gr.items.map((it) => (
              <Pressable key={it.n} onPress={() => { tap(); it.go(); }}
                style={({ pressed }) => ({
                  height: 56, flexDirection: 'row', alignItems: 'center', gap: 14,
                  borderBottomWidth: 1, borderBottomColor: 'rgba(241,231,216,.07)',
                  backgroundColor: pressed ? 'rgba(228,182,115,.06)' : 'transparent',
                })}>
                <View style={{ width: 20, alignItems: 'center' }}><Icon name={it.icon} size={18} color={C.amber} /></View>
                <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                  <Text style={{ fontFamily: F.sansMedium, fontSize: 15, color: C.ink }}>{it.n}</Text>
                  <Text numberOfLines={1} style={{ fontFamily: F.sans, fontSize: 11, color: C.dim }}>{it.sub}</Text>
                </View>
                {!!it.badge && it.badge > 0 && (
                  <View style={{ minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: C.wax }}>
                    <Text style={{ fontFamily: F.sansBold, fontSize: 10, color: '#fff' }}>{it.badge}</Text>
                  </View>
                )}
                <Icon name="chevron-right" size={16} color="#4d4237" />
              </Pressable>
            ))}
          </View>
        ))}

        {/* footer */}
        <View style={{ paddingTop: 26, paddingHorizontal: PAD, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Pressable hitSlop={10} onPress={() => { tap(); logout(); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="log-out" size={15} color={C.redPale} />
            <Text style={{ fontFamily: F.sansMedium, fontSize: 14, color: C.redPale }}>{t('Chiqish')}</Text>
          </Pressable>
          <Text style={{ fontFamily: F.mono, fontSize: 10, letterSpacing: 1.4, color: '#4d4237' }}>BIRKUN 1.0 · MMXXVI</Text>
        </View>
      </ScrollView>
    </View>
  );
}
