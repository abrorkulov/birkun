import { useEffect, useRef, type ReactNode } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useQueryClient } from '@tanstack/react-query';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { BottomBar, Btn, IconBtn, Skeleton, Status, Tap, Toggle } from '@/components/v3';
import { Grad, InfoTile, NoFace, Stamp, YesFace } from '@/components/v3/premium/parts';
import { dateOf, profName, useDates, useMoney } from '@/components/v3/premium/helpers';
import { doorWords } from '@/components/v3/auth/words';
import { MON, dRom, hhmm } from '@/components/premium/kit';
import { G, P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { K, isDecided, useDoors, useLetter, useLetters, useMe, useSaveToggle, useTickets } from '@/lib/queries';
import type { Door } from '@/lib/types';
import { useUI } from '@/store/ui';

/** Three doors like the one that said no, by profession tag first. */
function Similar({ door }: { door: Door }) {
  const t = useT();
  const D = useDates();
  const money = useMoney();
  const all = useDoors();
  const mine = useLetters();
  const wrote = new Set((mine.data ?? []).map((l) => l.doorId));
  const list = (all.data ?? [])
    .filter((d) => d.id !== door.id && !wrote.has(d.id))
    .map((d) => ({ d, s: (d.type === door.type ? 2 : 0) + d.tags.filter((x) => door.tags.includes(x)).length }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 3)
    .map((x) => x.d);
  if (all.isLoading) return <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>{[0, 1, 2].map((i) => <Skeleton key={i} h={112} r={22} style={{ flex: 1 }} />)}</View>;
  if (!list.length) return null;
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
      {list.map((d, i) => {
        const job = d.type === 'job';
        const ink = job ? P.ink : P.onDark;
        const first = d.dates[0];
        return (
          <Tap key={d.id} onPress={() => router.push(job ? `/job/${d.id}` : `/exp/${d.id}`)} label={d.title}
            style={{ flex: 1, height: 112, borderRadius: 22, padding: 12, overflow: 'hidden', backgroundColor: i === 1 && !job ? P.walnut : P.mocha3 }}>
            {(job || i !== 1) && <Grad colors={job ? G.coffee : G.premium} />}
            <Text numberOfLines={1} style={{ fontFamily: TF.bodyBold, fontSize: 9, letterSpacing: 1, color: job ? P.ink2 : P.latte }}>{profName(t, d.prof).toUpperCase()}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{ marginTop: 6, fontFamily: TF.display, fontSize: 21, letterSpacing: -0.6, color: ink }}>{doorWords(d, t).big}</Text>
            <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 11, color: job ? P.ink2 : P.onDark3 }}>{first ? D.day(first) : d.dateLabel}</Text>
            <View style={{ flex: 1 }} />
            <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 14, color: ink }}>{money.mlnShort(d.amount)}</Text>
          </Tap>
        );
      })}
    </View>
  );
}

/** Verdict: accepted = the reply card plus the way to pay; rejected = "not yet" letter. */
export default function Verdict() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const D = useDates();
  const money = useMoney();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const q = useLetter(id);
  const me = useMe();
  const tickets = useTickets();
  const marked = useRef(false);
  const L = q.data;
  const [saved, toggleSaved] = useSaveToggle(L?.doorId ?? '');

  // landing here directly (push / deep link): mark the envelope as opened; undecided → tracking
  useEffect(() => {
    if (!L) return;
    if (!isDecided(L)) { router.replace(`/sealed/${L.id}`); return; }
    if (!L.openedAt && !marked.current) {
      marked.current = true;
      api.letters.open(L.id).then((nl) => { qc.setQueryData(K.letter(L.id), nl); qc.invalidateQueries({ queryKey: K.letters }); }).catch(() => {});
    }
  }, [L, qc]);

  const toMail = () => router.navigate('/mail');
  const top = (date?: string) => (
    <View style={{ paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <IconBtn icon="x" label={t('Yopish')} onPress={toMail} />
      {!!date && <Text style={{ fontFamily: TF.mono, fontSize: 12, color: P.meta }}>{date}</Text>}
    </View>
  );

  if (!L) {
    return (
      <View style={{ flex: 1, backgroundColor: P.bone }}>
        <StatusBar style="dark" />
        <SafeTop>{top()}</SafeTop>
        {q.isLoading ? (
          <View style={{ padding: 22, gap: 14 }}><Skeleton w={200} h={40} /><Skeleton h={380} r={30} /></View>
        ) : (
          <Status error={q.error ?? new Error('Xat topilmadi')} onRetry={() => q.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
        )}
      </View>
    );
  }

  const S = L.door;
  const ok = L.status === 'accepted';
  const at = new Date(L.decidedAt ?? L.createdAt);
  const name = me.data?.name ?? '';
  const full = me.data ? `${me.data.name}${me.data.surname ? ` ${me.data.surname}` : ''}` : '';
  const ticket = (tickets.data ?? []).find((x) => x.letterId === L.id);
  const date = dateOf(L);
  const go = () => {
    if (!ok) return router.navigate('/catalog');
    if (!L.paid) return router.push(`/pay/${L.id}`);
    if (ticket) return router.push(`/pticket/${ticket.id}`);
    tickets.refetch();
    say(t('Chipta yuklanmoqda, qayta urinib koʻring'));
  };
  const refresh = <RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); tickets.refetch(); }} tintColor={P.coffee} />;

  if (ok) {
    return (
      <View style={{ flex: 1, backgroundColor: P.bone }}>
        <StatusBar style="dark" />
        <ScrollView contentContainerStyle={{ paddingBottom: 170 }} refreshControl={refresh}>
          <SafeTop>{top(`${dRom(at)} · ${hhmm(at)}`)}</SafeTop>
          <Animated.View entering={FadeIn.duration(300)} style={{ paddingHorizontal: 22, marginTop: 18 }}>
            <Text style={{ fontFamily: TF.display, fontSize: 36, letterSpacing: -1.4, color: P.ink }}>
              {t('Javob')} <Text style={{ fontFamily: TF.accent, letterSpacing: 0, color: P.coffee }}>{t('keldi')}</Text>
            </Text>
            <Text numberOfLines={1} style={{ marginTop: 4, fontFamily: TF.body, fontSize: 15, color: P.ink2 }}>{t('{m}dan', { m: S.master })}</Text>
          </Animated.View>
          <View style={{ paddingHorizontal: 22, marginTop: 20 }}>
            <YesFace l={L} name={full} style={{ minHeight: 360 }} />
            <Animated.View entering={FadeInDown.delay(150).duration(320)} style={{ marginTop: 12, flexDirection: 'row', gap: 8 }}>
              <InfoTile top={date ? D.short(date) : S.dateLabel} bottom={`${S.startTime}–${S.endTime} · ${S.place}`} />
              <InfoTile top={money.mln(S.amount)} bottom={L.paid ? t('Toʻlangan. Chiptangiz tayyor.') : t('Pul seyfda turadi, kun oʻtgach ustaga oʻtadi')} />
            </Animated.View>
          </View>
        </ScrollView>
        <BottomBar style={{ gap: 8 }}>
          <Btn label={L.paid ? t('Chiptani koʻrish') : t('Toʻlovga oʻtish')} icon={L.paid ? 'ticket' : 'credit-card'} showArrow onPress={go} />
          <Text style={{ textAlign: 'center', fontFamily: TF.body, fontSize: 12, color: P.meta }}>
            {L.paid ? t('Chipta va kalendar eslatmasi tayyor') : t('Chipta toʻlovdan soʻng beriladi. Pul kun oʻtgach ustaga oʻtadi.')}
          </Text>
        </BottomBar>
      </View>
    );
  }

  // rejected — "Hali emas"
  const season = `${t(MON[at.getMonth()]).toUpperCase()} ${at.getFullYear()}`;
  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ paddingBottom: 150 }} refreshControl={refresh}>
        <SafeTop>{top(`${dRom(at)} · ${hhmm(at)}`)}</SafeTop>
        <View style={{ paddingHorizontal: 22, marginTop: 18 }}>
          <Text style={{ fontFamily: TF.display, fontSize: 36, letterSpacing: -1.4, color: P.ink }}>
            {t('Hali')} <Text style={{ fontFamily: TF.accent, letterSpacing: 0, color: P.coffee }}>{t('emas')}</Text>
          </Text>
          <Text numberOfLines={1} style={{ marginTop: 4, fontFamily: TF.body, fontSize: 15, color: P.ink2 }}>{t('{m}dan', { m: S.master })}</Text>
        </View>

        <View style={{ marginHorizontal: 22, marginTop: 22 }}>
          <View style={{ position: 'absolute', left: 14, right: 14, top: 8, bottom: -8, borderRadius: 30, overflow: 'hidden', transform: [{ rotate: '-2deg' }] }}>
            <Grad />
          </View>
          <View>
            <NoFace l={L} name={name} style={{ minHeight: 300 }} />
            <Stamp ring={`${t('HALI EMAS')} · ${season} · BIRKUN ·`} mid={t(MON[at.getMonth()])} sub={String(at.getFullYear())} style={{ position: 'absolute', right: 16, top: 14 }} />
          </View>
        </View>
        <View style={{ marginHorizontal: 22, marginTop: 20, flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 14, borderTopWidth: 1, borderStyle: 'dashed', borderTopColor: P.line }}>
          <Icon name="shield-check" size={17} color={P.coffee} />
          <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 13, lineHeight: 18, color: P.ink2 }}>
            <Text style={{ fontFamily: TF.bodySemi, color: P.ink }}>{t('0 soʻm yechildi.')}</Text> {t('Pul faqat qabulda olinadi.')}
          </Text>
        </View>

        <Tap onPress={toggleSaved} role="switch" selected={saved} label={t('Eshik qayta ochilsa, xabar bering')}
          style={{ marginHorizontal: 22, marginTop: 16, minHeight: 60, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: P.white, flexDirection: 'row', alignItems: 'center', gap: 12, boxShadow: `0 1px 0 ${P.hairline}` }}>
          <Icon name="bell" size={18} color={P.coffee} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{t('Eshik qayta ochilsa, xabar bering')}</Text>
            <Text style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 16, color: P.meta }}>
              {saved ? t('Eshik saqlanganlarda — yangi sanalar chiqsa koʻrasiz') : t('Eshikni saqlanganlarga qoʻshadi')}
            </Text>
          </View>
          <Toggle on={saved} onPress={toggleSaved} label={t('Eshik qayta ochilsa, xabar bering')} />
        </Tap>

        <View style={{ marginHorizontal: 22, marginTop: 26, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: TF.display, fontSize: 20, letterSpacing: -0.6, color: P.ink }}>
            {t('Sizga oʻxshash')} <Text style={{ fontFamily: TF.accent, letterSpacing: 0, color: P.coffee }}>{t('eshiklar')}</Text>
          </Text>
          <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{t('xatingiz asosida')}</Text>
        </View>
        <View style={{ paddingHorizontal: 22 }}><Similar door={S} /></View>
      </ScrollView>
      <BottomBar>
        <Btn label={t('Boshqa eshiklarni koʻrish')} showArrow onPress={go} />
      </BottomBar>
    </View>
  );
}

/** Top inset spacer so the close row sits below the status bar. */
function SafeTop({ children }: { children: ReactNode }) {
  const ins = useSafeAreaInsets();
  return <View style={{ paddingTop: ins.top + 8 }}>{children}</View>;
}
