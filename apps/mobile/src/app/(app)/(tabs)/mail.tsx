import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { Icon, type IconName } from '@/components/Icon';
import { Empty, Pill, Segmented, Skeleton, Status, Tap, Title } from '@/components/v3';
import { toCatalog } from '@/components/v3/work/helpers';
import { Fill } from '@/components/v3/work/parts';
import { Thumb } from '@/components/v3/disc/Disc';
import { G, P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { hm } from '@/lib/format';
import { isDecided, K, useLetters, useMe, useNotifications } from '@/lib/queries';
import type { Letter, Notification } from '@/lib/types';

const ICON: Record<Notification['kind'], IconName> = {
  letter: 'mail', verdict: 'mail-open', ticket: 'ticket', shift: 'briefcase', chat: 'message-circle', dispute: 'scale', door: 'sparkles',
};
const MON3 = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** Pochta — everything that happened to the user, newest first; letters and the office chat are one tap away. */
export default function Mail() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const q = useNotifications();
  const me = useMe();
  const letters = useLetters();
  const [tab, setTab] = useState(0);
  const [focused, setFocused] = useState(false);
  // what was unread during this visit: the dots stay until the person leaves the tab
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());

  useFocusEffect(useCallback(() => {
    setFocused(true);
    return () => { setFocused(false); setFresh(new Set()); };
  }, []));

  const { data } = q;
  useEffect(() => {
    const unread = (data ?? []).filter((n) => n.unread).map((n) => n.id);
    if (!focused || !unread.length) return;
    // a short pause so the dots are seen before the server marks everything read
    const tm = setTimeout(() => {
      setFresh((s) => new Set([...s, ...unread]));
      api.notifications.seen()
        .then(() => {
          qc.invalidateQueries({ queryKey: K.me });
          qc.invalidateQueries({ queryKey: K.notifications });
        })
        .catch(() => {});
    }, 1200);
    return () => clearTimeout(tm);
  }, [data, focused, qc]);

  const all = useMemo(() => data ?? [], [data]);
  const isNew = (n: Notification) => n.unread || fresh.has(n.id);
  const nNew = all.filter(isNew).length;
  const list = all.filter((n) =>
    tab === 1 ? n.kind === 'letter' || n.kind === 'verdict'
      : tab === 2 ? n.kind === 'chat' || n.kind === 'dispute'
        : tab === 3 ? isNew(n) : true);
  // the answer that has not been opened yet gets the dark card (its link still points at the flip card)
  const hero = list.find((n) => n.kind === 'verdict' && n.link?.startsWith('/reply/'));

  const now = new Date();
  const today = dayKey(now);
  const yest = dayKey(new Date(now.getTime() - 864e5));
  const groups: { title: string; items: Notification[] }[] = [];
  for (const n of list) {
    const d = new Date(n.at);
    const k = dayKey(d);
    const title = k === today ? t('Bugun') : k === yest ? t('Kecha')
      : `${d.getDate()}-${t(MONTHS[d.getMonth()])}${d.getFullYear() !== now.getFullYear() ? ` ${d.getFullYear()}` : ''}`;
    const last = groups[groups.length - 1];
    if (last?.title === title) last.items.push(n); else groups.push({ title, items: [n] });
  }
  const when = (n: Notification) => {
    const d = new Date(n.at);
    const k = dayKey(d);
    return k === today || k === yest ? hm(n.at) : `${d.getDate()}-${t(MON3[d.getMonth()])}`;
  };

  const waiting = (letters.data ?? []).filter((l) => isDecided(l) && !l.openedAt).length;
  const chatNew = me.data?.unreadChat ?? 0;
  let idx = 0;

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={{ paddingTop: ins.top + 18, paddingHorizontal: 22, paddingBottom: 110 + ins.bottom, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={q.isRefetching && !q.isLoading} onRefresh={() => { q.refetch(); letters.refetch(); me.refetch(); }} tintColor={P.coffee} colors={[P.coffee]} />}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
          <Title a={t('Pochta')} size={34} />
          {nNew > 0 && <Pill tone="terra" label={t('{n} yangi', { n: nNew })} />}
        </View>
        <Segmented items={[t('Hammasi'), t('Xatlar'), t('Chat'), t('Yangi')]} value={tab} onChange={setTab} compact style={{ marginTop: 14, justifyContent: 'space-between' }} />

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
          <Door icon="mail" title={t('Xatlar qutisi')} sub={waiting ? t('{n} javob ochilmagan', { n: waiting }) : t('{n} ta xat', { n: letters.data?.length ?? 0 })} hot={waiting > 0} onPress={() => router.push('/letters')} />
          <Door icon="message-circle" title={t('Kotibiyat')} sub={chatNew ? t('{n} yangi', { n: chatNew }) : t('Savol yozish')} hot={chatNew > 0} onPress={() => router.push('/chat')} />
        </View>

        {q.isLoading ? (
          <View style={{ gap: 10, marginTop: 20 }}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} h={88} r={24} />)}</View>
        ) : q.error && !q.data ? (
          <Status error={q.error} onRetry={() => q.refetch()} style={{ marginTop: 50 }} />
        ) : !list.length ? (
          tab === 0 ? (
            <Empty title={t('Hozircha jimjitlik')} text={t('Xatlar, javoblar, chiptalar va kotibiyat xabarlari shu yerda paydo boʻladi.')}
              action={t('Eshiklarni koʻrish')} onAction={() => toCatalog(0)} style={{ marginTop: 40 }} />
          ) : tab === 1 ? (
            <Empty title={t('Hali xat yoʻq')} text={t('Premium eshikka xat yozsangiz, uning yoʻli va javobi shu yerda koʻrinadi.')}
              action={t('Premium eshiklar')} onAction={() => toCatalog(1)} style={{ marginTop: 40 }} />
          ) : tab === 2 ? (
            <Empty title={t('Yangi xabar yoʻq')} text={t('Kotibiyat javoblari va murojaatlar holati shu yerda koʻrinadi.')}
              action={t('Kotibiyatga yozish')} onAction={() => router.push('/chat')} style={{ marginTop: 40 }} />
          ) : (
            <Empty title={t('Hammasi oʻqilgan')} text={t('Yangi xabar kelsa, shu yerda turadi.')}
              action={t('Hammasini koʻrish')} onAction={() => setTab(0)} style={{ marginTop: 40 }} />
          )
        ) : groups.map((g) => (
          <View key={g.title} style={{ marginTop: 20, gap: 10 }}>
            <Text accessibilityRole="header" style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.meta }}>{g.title}</Text>
            {g.items.map((n) => (
              <Animated.View key={n.id} entering={FadeInDown.delay(Math.min(idx++, 8) * 35).duration(240)}>
                <Item n={n} when={when(n)} unread={isNew(n)} hero={n === hero} door={(letters.data ?? []).find((l) => n.link?.endsWith(l.id))?.door} />
              </Animated.View>
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

/** Shortcut tile above the feed. */
function Door({ icon, title, sub, hot, onPress }: { icon: IconName; title: string; sub: string; hot: boolean; onPress: () => void }) {
  return (
    <Tap onPress={onPress} label={`${title}, ${sub}`} style={{ flex: 1, minHeight: 56, borderRadius: 20, borderWidth: 1, borderColor: P.line, paddingHorizontal: 13, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Icon name={icon} size={18} color={P.coffee} />
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.ink }}>{title}</Text>
        <Text numberOfLines={1} style={{ fontFamily: hot ? TF.bodySemi : TF.body, fontSize: 12, color: hot ? P.bronze : P.meta }}>{sub}</Text>
      </View>
    </Tap>
  );
}

function Item({ n, when, unread, hero, door }: { n: Notification; when: string; unread: boolean; hero: boolean; door?: Letter['door'] }) {
  const t = useT();
  const p = n.params ?? {};
  const title = t(n.key, n.params);
  const body = n.body
    || (hero ? t('Kartani aylantiring — javob ichida.')
      : n.kind === 'shift' || n.kind === 'ticket' ? [p.d, p.h].filter(Boolean).join(' · ')
        : n.kind === 'door' ? String(p.p ?? '')
          : n.kind === 'letter' || n.kind === 'verdict' ? String(p.t ?? '') : '');
  const cta = hero ? t('Ochish') : n.kind === 'door' ? t('Koʻrish') : '';
  const { link } = n;
  return (
    <Tap onPress={link ? () => router.push(link as never) : undefined} disabled={!link} scale={0.985}
      label={[title, body, when, unread ? t('Yangi') : ''].filter(Boolean).join(', ')}
      style={{ borderRadius: 24, overflow: 'hidden', padding: 14, flexDirection: 'row', gap: 12, backgroundColor: P.white, boxShadow: hero ? '0 18px 30px -20px rgba(46,33,26,.7)' : `0 1px 0 ${P.hairline}` }}>
      {hero && <Fill color={G.premium} />}
      {door ? <Thumb door={door} size={46} /> : <View style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: hero ? 'rgba(247,242,234,.14)' : P.linen }}>
        <Icon name={ICON[n.kind] ?? 'bell'} size={19} color={hero ? P.onDark : P.coffee} />
      </View>}
      <View style={{ flex: 1, gap: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
          <Text numberOfLines={3} style={{ flex: 1, fontFamily: TF.bodySemi, fontSize: 15, lineHeight: 20, color: hero ? P.onDark : P.ink }}>{title}</Text>
          <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, lineHeight: 20, color: hero ? P.onDark3 : P.meta }}>{when}</Text>
          {unread && <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 6, backgroundColor: P.terra }} />}
        </View>
        {!!body && <Text numberOfLines={3} style={{ fontFamily: TF.body, fontSize: 13, lineHeight: 18.5, color: hero ? P.onDark2 : P.ink2 }}>{body}</Text>}
        {!!cta && !!link && (
          <View style={{ alignSelf: 'flex-start', height: 30, paddingHorizontal: 13, borderRadius: 15, marginTop: 7, justifyContent: 'center', backgroundColor: hero ? P.latte : P.ink }}>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: hero ? P.ink : P.onDark }}>{cta}</Text>
          </View>
        )}
      </View>
    </Tap>
  );
}
