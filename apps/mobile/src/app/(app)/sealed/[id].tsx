import { useEffect, useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useStill } from '@/lib/motion';
import { Icon } from '@/components/Icon';
import { Backdrop } from '@/components/v3/Backdrop';
import { BottomBar, Btn, Header, Skeleton, Status, Tap } from '@/components/v3';
import { Blink, LiveDot } from '@/components/v3/premium/parts';
import { checkLetter, replyBy, useClock, useDates } from '@/components/v3/premium/helpers';
import { dRom, hhmm, letterNo } from '@/lib/premium';
import { discOf, GROUND } from '@/components/v3/disc/art';
import { Disc } from '@/components/v3/disc/Drawing';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { isDecided, useDoor, useLetter } from '@/lib/queries';

type Step = { title: string; time?: string; desc: string; state: 'done' | 'now' | 'todo' };

/** Bar with a light sweeping across it while the master reads. */
function ScanBar({ state }: { state: 'done' | 'now' | 'todo' }) {
  const still = useStill();
  const v = useSharedValue(0);
  const [w, setW] = useState(0);
  useEffect(() => { if (state === 'now' && !still) v.set(withRepeat(withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.quad) }), -1)); }, [state, still, v]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateX: -40 + v.value * (w + 40) }] }));
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flex: 1, height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: state === 'done' ? P.latte : 'rgba(247,242,234,.14)' }}>
      {state === 'now' && <Animated.View style={[{ width: 40, height: 6, borderRadius: 3, backgroundColor: P.latte }, a]} />}
    </View>
  );
}

/** Cycles through the letter's own sentences: what is on the master's desk right now. */
function Reading({ body }: { body: string }) {
  const parts = body.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter((s) => s.length > 8);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (parts.length < 2) return;
    const id = setInterval(() => setI((x) => (x + 1) % parts.length), 3500);
    return () => clearInterval(id);
  }, [parts.length]);
  const s = parts[i] ?? body;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Blink ms={500} min={0}><View style={{ width: 2, height: 14, backgroundColor: P.latte }} /></Blink>
      <Text numberOfLines={1} style={{ flex: 1, fontFamily: TF.body, fontSize: 12, color: '#D9C7B4' }}>“{s.length > 60 ? `${s.slice(0, 58)}…` : s}”</Text>
    </View>
  );
}

function StepRow({ s, last }: { s: Step; last: boolean }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <View style={{ alignItems: 'center', width: 24 }}>
        <View style={{
          width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
          backgroundColor: s.state === 'done' ? P.ink : s.state === 'now' ? '#F3E6D4' : P.white,
          borderWidth: s.state === 'done' ? 0 : s.state === 'now' ? 2 : 1.5, borderColor: s.state === 'now' ? P.coffee : '#C9B6A2',
        }}>
          {s.state === 'done' && <Icon name="check" size={13} color={P.latte} />}
          {s.state === 'now' && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: P.coffee }} />}
        </View>
        {!last && <View style={{ flex: 1, width: 2, marginVertical: 2, backgroundColor: s.state === 'done' ? P.ink : P.line }} />}
      </View>
      <View style={{ flex: 1, paddingBottom: last ? 14 : 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Text style={{ flex: 1, fontFamily: s.state === 'now' ? TF.bodyBold : TF.bodySemi, fontSize: 14, color: s.state === 'todo' ? P.meta : P.ink }}>{s.title}</Text>
          {!!s.time && <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.meta }}>{s.time}</Text>}
        </View>
        <Text style={{ marginTop: 2, fontFamily: TF.body, fontSize: 12, lineHeight: 17, color: P.meta }}>{s.desc}</Text>
      </View>
    </View>
  );
}

/** Letter tracking: live status card, the letter's road and the letter itself. */
export default function Sealed() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const D = useDates();
  const q = useLetter(id);
  const L = q.data;
  // the door inside a letter comes without its letter count
  const total = useDoor(L?.doorId ?? '').data?.letters;
  const decided = L ? isDecided(L) : false;
  const { refetch } = q;
  useEffect(() => {
    if (!L || decided) return;
    const tm = setInterval(() => { refetch(); }, 20000);
    return () => clearInterval(tm);
  }, [L, decided, refetch]);
  const now = useClock(15000);
  const [open, setOpen] = useState(false);

  const head = (right?: ReactNode, master?: string) => (
    <Header onBack={() => (router.canGoBack() ? router.back() : router.navigate('/mail'))} right={right}>
      {!!master && <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{t('{m}ga', { m: master })}</Text>}
      <Text style={{ fontFamily: TF.bodySemi, fontSize: 16, color: P.ink }}>{t('Xat kuzatuvi')}</Text>
    </Header>
  );

  if (!L) {
    return (
      <View style={{ flex: 1, backgroundColor: P.bone }}>
        <Backdrop kind="road" />
        <StatusBar style="dark" />
        {head()}
        {q.isLoading ? (
          <View style={{ padding: 22, gap: 12 }}><Skeleton h={230} r={30} /><Skeleton h={300} r={26} /></View>
        ) : (
          <Status error={q.error ?? new Error('Xat topilmadi')} onRetry={() => q.refetch()} style={{ marginTop: 40 }} />
        )}
      </View>
    );
  }

  const S = L.door;
  const kind = discOf(S.icon);
  const g = GROUND[kind];
  const created = new Date(L.createdAt);
  const delivered = new Date(+created + 60000);
  const isDelivered = now >= +delivered || L.status !== 'sent';
  const reading = L.status === 'reading';
  const by = replyBy(S);
  const daysLeft = by ? Math.max(0, Math.ceil((+by - now) / 864e5)) : null;
  const c = checkLetter(L.body, S.quote);
  const words = L.body.trim().split(/\s+/).filter(Boolean).length;
  const stamp = (d: Date) => `${dRom(d)} · ${hhmm(d)}`;

  const steps: Step[] = [
    { title: t('Muhrlandi'), time: stamp(created), desc: t('Xat yopildi, matnni endi oʻzgartirib boʻlmaydi'), state: 'done' },
    { title: t('Kotibiyat tekshirdi'), desc: t('Familiya va telefon raqami ustadan yashirildi'), state: isDelivered ? 'done' : 'now' },
    {
      title: isDelivered ? t('Ustaga yetkazildi') : t('Ustaga yetkazilmoqda'), time: isDelivered ? stamp(delivered) : undefined,
      desc: total ? t('{n} xat ichida, navbat boʻyicha', { n: total }) : t('Navbat boʻyicha'), state: isDelivered ? 'done' : 'todo',
    },
    {
      title: decided ? t('Usta oʻqidi') : reading ? t('Oʻqilmoqda') : t('Usta oʻqiydi'),
      desc: decided ? t('tanlov yakunlandi') : reading ? t('Usta xatni hozir ochiq tutib turibdi') : by ? t('tanlov {d} gacha', { d: D.dm(S.deadline!) }) : t('tanlov davom etmoqda'),
      state: decided ? 'done' : reading ? 'now' : isDelivered ? 'now' : 'todo',
    },
    {
      title: t('Javob'), time: decided && L.decidedAt ? stamp(new Date(L.decidedAt)) : undefined,
      desc: decided ? (L.openedAt ? t('ochilgan') : t('Kelganda muhrli karta sifatida keladi')) : t('Kelganda muhrli karta sifatida keladi'),
      state: decided ? (L.openedAt ? 'done' : 'now') : 'todo',
    },
  ];
  const hero = decided
    ? { live: t('JAVOB KELDI'), a: t('Javob'), i: t('keldi'), bars: ['done', 'done', 'done'] as const }
    : reading
      ? { live: t('JONLI'), a: t('Usta'), i: t('oʻqiyapti'), bars: ['done', 'done', 'now'] as const }
      : isDelivered
        ? { live: t('JONLI'), a: t('Ustada'), i: t('navbatda'), bars: ['done', 'now', 'todo'] as const }
        : { live: t('JONLI'), a: t('Yoʻlda'), i: '', bars: ['now', 'todo', 'todo'] as const };

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <Backdrop kind="road" />
      <StatusBar style="dark" />
      {head(
        <View style={{ height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: P.linen, justifyContent: 'center' }}>
          <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: P.ink }}>№ {letterNo(L.id)}</Text>
        </View>,
        S.master,
      )}
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 14, paddingBottom: 170 }}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }} tintColor={P.coffee} />}
      >
        <View style={{ borderRadius: 30, paddingTop: 18, paddingHorizontal: 20, paddingBottom: 16, overflow: 'hidden', backgroundColor: g.bg }}>
          <View style={{ position: 'absolute', right: -44, top: -44 }}><Disc kind={kind} size={164} live="loop" /></View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {decided ? <Icon name="mail" size={13} color={P.latte} /> : <LiveDot />}
            <Text style={{ flex: 1, fontFamily: TF.bodyBold, fontSize: 11, letterSpacing: 0.2, color: P.latte }}>{hero.live}</Text>
          </View>
          <Text style={{ marginTop: 92, fontFamily: TF.display, fontSize: 38, lineHeight: 42, letterSpacing: -1.4, color: P.onDark }}>
            {hero.a}{hero.i ? ' ' : ''}{hero.i}
          </Text>
          <View style={{ marginTop: 14, flexDirection: 'row', gap: 6 }}>
            {hero.bars.map((b, i) => <ScanBar key={i} state={b} />)}
          </View>
          <View style={{ marginTop: 12 }}>
            {reading ? <Reading body={L.body} /> : (
              <Text numberOfLines={2} style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 17, color: '#D9C7B4' }}>
                {decided ? t('Muhrli konvert sizni kutmoqda') : isDelivered ? t('Usta xatlarni navbat bilan oʻqiydi') : t('Ustaga yetkazilmoqda')}
              </Text>
            )}
          </View>
          <View style={{ marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: 'rgba(247,242,234,.12)', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(247,242,234,.1)', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={decided ? 'mail-open' : 'calendar'} size={17} color={P.latte} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 15, color: P.onDark }}>
                {decided ? t('Javob keldi') : by ? t('Javob {d} gacha', { d: D.dm(by) }) : t('Javob tanlovdan soʻng')}
              </Text>
              <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.onDark3 }}>
                {decided && L.decidedAt ? stamp(new Date(L.decidedAt)) : S.deadline ? t('Tanlov {d} yakunlanadi', { d: D.dm(S.deadline) }) : t('tanlov davom etmoqda')}
              </Text>
            </View>
            {!decided && daysLeft !== null && (
              <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 13, color: P.latte }}>{t('{n} kun', { n: daysLeft })}</Text>
            )}
          </View>
        </View>

        <View style={{ marginTop: 12, borderRadius: 26, paddingTop: 16, paddingHorizontal: 18, paddingBottom: 4, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}` }}>
          <Text style={{ marginBottom: 14, fontFamily: TF.bodyBold, fontSize: 11, letterSpacing: 0.2, color: P.meta }}>{t('XAT YOʻLI')}</Text>
          {steps.map((s, i) => <StepRow key={i} s={s} last={i === steps.length - 1} />)}
        </View>

        <Tap onPress={() => router.push(`/exp/${S.id}`)} label={S.title} scale={0.99} style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 22, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}` }}>
          <Icon name="door-open" size={18} color={P.coffee} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{S.title}</Text>
            <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{S.master}</Text>
          </View>
          <Icon name="chevron-right" size={18} color={P.faint} />
        </Tap>

        <View style={{ marginTop: 12, borderRadius: 26, paddingVertical: 16, paddingHorizontal: 18, backgroundColor: P.linen }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontFamily: TF.bodyBold, fontSize: 11, letterSpacing: 0.2, color: P.meta }}>{t('SIZNING XATINGIZ')}</Text>
            <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.meta }}>{t('{w} soʻz · {s} ball', { w: words, s: c.score })}</Text>
          </View>
          <Text style={{ marginTop: 10, fontFamily: TF.displayMed, fontSize: 16.5, lineHeight: 23, color: P.ink }}>{t('Hurmatli {m},', { m: S.master })}</Text>
          <Text numberOfLines={open ? undefined : 4} style={{ marginTop: 6, fontFamily: TF.body, fontSize: 14, lineHeight: 22, color: '#4E3D31' }}>{L.body}</Text>
          <Tap onPress={() => setOpen((o) => !o)} label={open ? t('Yigʻish') : t('Toʻliq oʻqish')}
            style={{ marginTop: 12, height: 44, borderRadius: 22, backgroundColor: P.white, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{open ? t('Yigʻish') : t('Toʻliq oʻqish')}</Text>
            <View style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }}><Icon name="chevron-down" size={16} color={P.ink} /></View>
          </Tap>
        </View>
      </ScrollView>

      <BottomBar style={{ gap: 8 }}>
        {decided ? (
          <Btn label={L.openedAt ? t('Javobni koʻrish') : t('Javobni ochish')} icon="mail-open" onPress={() => router.push(L.openedAt ? `/verdict/${L.id}` : `/reply/${L.id}`)} />
        ) : (
          <Btn label={t('Xatlarim')} icon="mail" showArrow={false} onPress={() => router.navigate('/letters')} />
        )}
        <Btn kind="ghost" height={44} label={t('Boshqa eshiklarni koʻrish')} onPress={() => router.navigate('/catalog')} />
      </BottomBar>
    </View>
  );
}

