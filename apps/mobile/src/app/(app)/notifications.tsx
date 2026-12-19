import { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { Briefcase, DoorOpen, Mail, MailOpen, MessageCircle, Scale, Ticket, type LucideIcon } from 'lucide-react-native';
import { Empty, Header, Press, SkeletonList } from '@/components/kit';
import { Status } from '@/components/ui';
import { C, F, R } from '@/theme';
import { useT } from '@/i18n';
import { usePrefs } from '@/store/session';
import { api } from '@/lib/api';
import { hm } from '@/lib/format';
import { K, useNotifications } from '@/lib/queries';
import type { Notification } from '@/lib/types';

const KIND: Record<Notification['kind'], LucideIcon> = {
  letter: Mail, verdict: MailOpen, ticket: Ticket, shift: Briefcase, chat: MessageCircle, dispute: Scale, door: DoorOpen,
};
const TONE: Record<Notification['tone'], { c: string; bg: string; ring: string }> = {
  amber: { c: C.amber, bg: 'rgba(228,182,115,.12)', ring: C.amberRing },
  green: { c: C.greenSoft, bg: 'rgba(108,192,147,.12)', ring: 'rgba(108,192,147,.3)' },
  red: { c: C.redPale, bg: 'rgba(224,122,110,.12)', ring: 'rgba(224,122,110,.3)' },
  neutral: { c: C.muted, bg: 'rgba(241,231,216,.06)', ring: C.hair },
};
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** Bildirishnomalar — everything that happened to the user, newest first, grouped by day. */
export default function Notifications() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const lang = usePrefs((s) => s.lang);
  const q = useNotifications();
  // remember what was unread when the screen opened, so the dots stay visible during this visit
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const marked = useRef(false);

  const [toMark, setToMark] = useState(false);
  useEffect(() => {
    if (!q.data || marked.current) return;
    marked.current = true;
    const unread = q.data.filter((n) => n.unread).map((n) => n.id);
    // Capture the initial unread set so it remains visible during this screen visit.
    setFresh(new Set(unread));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (unread.length) setToMark(true);
  }, [q.data]);
  useEffect(() => {
    if (!toMark) return;
    // a short pause so the unread dots are seen before the server marks everything read
    const tm = setTimeout(() => {
      setToMark(false);
      api.notifications.seen()
        .then(() => {
          qc.invalidateQueries({ queryKey: K.me });
          qc.invalidateQueries({ queryKey: K.notifications });
        })
        .catch(() => {});
    }, 1200);
    return () => clearTimeout(tm);
  }, [toMark, qc]);

  const groups = useMemo(() => {
    const now = new Date();
    const today = dayKey(now);
    const yest = dayKey(new Date(now.getTime() - 864e5));
    const out: { title: string; items: Notification[] }[] = [];
    for (const n of q.data ?? []) {
      const d = new Date(n.at);
      const k = dayKey(d);
      const title = k === today ? t('BUGUN') : k === yest ? t('KECHA')
        : `${d.getDate()}-${t(MONTHS[d.getMonth()])}${d.getFullYear() !== now.getFullYear() ? ` ${d.getFullYear()}` : ''}`.toUpperCase();
      const last = out[out.length - 1];
      if (last && last.title === title) last.items.push(n); else out.push({ title, items: [n] });
    }
    return out;
    // lang: month names and BUGUN/KECHA change with the language
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.data, lang]);

  const unreadNow = (q.data ?? []).filter((n) => n.unread || fresh.has(n.id)).length;
  let idx = 0;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header
        kicker={unreadNow ? t('{n} TA YANGI', { n: unreadNow }) : t('HAMMASI OʻQILGAN')}
        title={t('Bildirishnomalar')}
        right={null}
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingTop: 10, paddingBottom: 40 + ins.bottom, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }} tintColor={C.amber} colors={[C.amber]} />}
      >
        {q.isLoading ? (
          <SkeletonList rows={6} style={{ paddingTop: 14 }} />
        ) : q.error ? (
          <Status error={q.error} onRetry={() => q.refetch()} />
        ) : groups.length === 0 ? (
          <Empty
            icon="bell"
            title={t('Hozircha jimjitlik')}
            text={t('Xatlar, javoblar, chiptalar va kotibiyat xabarlari shu yerda paydo boʻladi.')}
            action={t('KATALOGGA')}
            onAction={() => router.navigate('/catalog')}
            style={{ flex: 1, justifyContent: 'center' }}
          />
        ) : groups.map((g) => (
          <View key={g.title} style={{ paddingTop: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 22, paddingBottom: 6 }}>
              <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.dim }}>{g.title}</Text>
              <View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
            </View>
            {g.items.map((n) => (
              <Animated.View key={n.id} entering={FadeInDown.delay(Math.min(idx++, 8) * 40).duration(260)}>
                <Row n={n} unread={n.unread || fresh.has(n.id)} />
              </Animated.View>
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function Row({ n, unread }: { n: Notification; unread: boolean }) {
  const t = useT();
  const I = KIND[n.kind] ?? Mail;
  const tone = TONE[n.tone] ?? TONE.neutral;
  const p = n.params ?? {};
  const meta = n.kind === 'shift' || n.kind === 'ticket'
    ? [p.d, p.h].filter(Boolean).join(' · ')
    : n.kind === 'door' ? String(p.p ?? '') : n.kind === 'letter' || n.kind === 'verdict' ? String(p.t ?? '') : '';
  const body = (
    <View style={{
      flexDirection: 'row', gap: 14, paddingVertical: 14, paddingHorizontal: 22,
      backgroundColor: unread ? 'rgba(228,182,115,.035)' : 'transparent',
    }}>
      <View style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: tone.bg, borderWidth: 1, borderColor: tone.ring }}>
        <I size={18} color={tone.c} strokeWidth={1.75} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
          <Text numberOfLines={2} style={{ flex: 1, fontFamily: unread ? F.sansBold : F.sansMedium, fontSize: 14, lineHeight: 19, color: C.ink }}>
            {t(n.key, n.params)}
          </Text>
          <Text style={{ fontFamily: F.mono, fontSize: 11, lineHeight: 19, color: C.dim }}>{hm(n.at)}</Text>
        </View>
        {!!meta && <Text numberOfLines={1} style={{ fontFamily: F.mono, fontSize: 11, color: tone.c === C.muted ? C.dim : tone.c }}>{meta}</Text>}
        {!!n.body && (
          <Text numberOfLines={3} style={{ fontFamily: F.sans, fontSize: 13, lineHeight: 19, color: C.muted }}>{n.body}</Text>
        )}
      </View>
      {unread && <View style={{ position: 'absolute', left: 10, top: 32, width: 6, height: 6, borderRadius: 3, backgroundColor: C.wax }} />}
    </View>
  );
  const link = n.link;
  return link ? (
    <Press onPress={() => router.push(link as never)} scale={0.985} accessibilityLabel={t(n.key, n.params)}>
      <View style={{ borderRadius: R.xs }}>{body}</View>
    </Press>
  ) : body;
}
