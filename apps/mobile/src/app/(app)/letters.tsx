import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Svg, { Path } from 'react-native-svg';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { DayRing, Empty, Header, Segmented, Skeleton, Status, Tap, hours } from '@/components/v3';
import { Blink, Coin, Grad, Orb } from '@/components/v3/premium/parts';
import { iniOf, profName, replyBy, useClock, useDates } from '@/components/v3/premium/helpers';
import { dRom, letterNo } from '@/components/premium/kit';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { isDecided, useLetters } from '@/lib/queries';
import type { Letter } from '@/lib/types';

/** Sealed envelope of a reply that has not been opened yet. */
function Envelope({ l }: { l: Letter }) {
  const t = useT();
  const still = useReducedMotion();
  const v = useSharedValue(1);
  useEffect(() => { if (!still) v.set(withRepeat(withTiming(1.06, { duration: 1400, easing: Easing.inOut(Easing.quad) }), -1, true)); }, [still, v]);
  const breathe = useAnimatedStyle(() => ({ transform: [{ scale: v.value }] }));
  const [w, setW] = useState(346);
  const d = l.door;
  const from = hours(d.startTime);
  const end = hours(d.endTime);
  return (
    <Tap onPress={() => router.push(`/reply/${l.id}`)} label={t('{m}dan javob. Muhrni bosing', { m: d.master })}
      style={{ height: 178, borderRadius: 28, overflow: 'hidden', backgroundColor: P.mocha3 }}>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
        <Grad />
        <Svg width={w} height={178} style={{ position: 'absolute' }}>
          <Path d={`M0 0H${w}L${w / 2} 82Z`} fill="rgba(231,203,169,.06)" />
          <Path d={`M0 0 ${w / 2} 82 ${w} 0`} stroke="rgba(231,203,169,.22)" fill="none" />
          <Path d={`M0 178 ${w * 0.37} 96M${w} 178 ${w * 0.63} 96`} stroke="rgba(231,203,169,.08)" fill="none" />
        </Svg>
      </View>
      <Text style={{ position: 'absolute', left: 18, top: 16, fontFamily: TF.mono, fontSize: 11, color: '#B9A48F' }}>{l.decidedAt ? dRom(new Date(l.decidedAt)) : ''}</Text>
      <View style={{ position: 'absolute', right: 16, top: 12, width: 34, height: 40, borderRadius: 4, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(231,203,169,.4)', alignItems: 'center', justifyContent: 'center' }}>
        <DayRing from={from} to={end > from ? end : end + 24} size={22} stroke={3} />
      </View>
      <Animated.View style={[{ position: 'absolute', top: 54, left: w / 2 - 28, width: 56, height: 56 }, breathe]}>
        <Orb size={56} cx={0.4} cy={0.35} r={0.7} stops={[['#D29468', 0], ['#B5764A', 0.55], ['#8E5634', 1]]} />
        <View style={{ position: 'absolute', left: 8, top: 8, width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(247,242,234,.45)', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: TF.accent, fontSize: 19, color: P.onDark }}>{iniOf(d.master)}</Text>
        </View>
      </Animated.View>
      <View style={{ position: 'absolute', left: 18, right: 16, bottom: 14, flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 16, color: P.onDark }}>{d.master}</Text>
          <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.onDark3 }}>{t('Xat № {n} · muhrni bosing', { n: letterNo(l.id) })}</Text>
        </View>
        <View style={{ height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: 'rgba(231,203,169,.14)', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Blink ms={700}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#D08A5C' }} /></Blink>
          <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.latte }}>{t('Ochilmagan')}</Text>
        </View>
      </View>
    </Tap>
  );
}

function OpenedRow({ l }: { l: Letter }) {
  const t = useT();
  const D = useDates();
  const yes = l.status === 'accepted';
  return (
    <Tap onPress={() => router.push(`/verdict/${l.id}`)} label={`${l.door.master}. ${yes ? t('Qabul') : t('Rad')}`} scale={0.99}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 24, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}` }}>
      <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: P.linen, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="mail-open" size={18} color={P.coffee} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{l.door.master}</Text>
        <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>
          {profName(t, l.door.prof)} · {D.dm(l.openedAt ?? l.decidedAt ?? l.createdAt)}{yes && l.paid ? ` · ${t('toʻlangan')}` : ''}
        </Text>
      </View>
      <View style={{ height: 28, paddingHorizontal: 12, borderRadius: 14, justifyContent: 'center', backgroundColor: yes ? P.ink : P.linen }}>
        <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: yes ? P.onDark : P.ink2 }}>{yes ? t('Qabul') : t('Rad')}</Text>
      </View>
    </Tap>
  );
}

function SentCard({ l, now }: { l: Letter; now: number }) {
  const t = useT();
  const D = useDates();
  const delivered = now >= +new Date(l.createdAt) + 60000 || l.status !== 'sent';
  const reading = l.status === 'reading';
  const cur = reading ? 3 : delivered ? 3 : 1;
  const labels = [t('Muhrlandi'), t('Tekshirildi'), t('Yetkazildi'), t('Javob')];
  const by = replyBy(l.door);
  const status = reading ? t('Usta hozir oʻqimoqda') : delivered ? t('Ustada, navbatda') : t('Ustaga yetkazilmoqda');
  return (
    <Tap onPress={() => router.push(`/sealed/${l.id}`)} label={`${l.door.master}. ${status}`} scale={0.99}
      style={{ borderRadius: 26, padding: 16, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}` }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Coin name={l.door.master} size={40} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 15, color: P.ink }}>{l.door.master}</Text>
          <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{t('Xat № {n}', { n: letterNo(l.id) })} · {profName(t, l.door.prof)}</Text>
        </View>
        <Text style={{ fontFamily: TF.mono, fontSize: 11, color: P.meta }}>{D.dm(l.createdAt)}</Text>
      </View>
      <View style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Blink ms={800}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: P.coffee }} /></Blink>
        <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.coffee }}>{status}</Text>
      </View>
      <View style={{ marginTop: 10, flexDirection: 'row', gap: 6 }}>
        {labels.map((s, i) => (
          <View key={i} style={{ flex: 1, gap: 5 }}>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: i < cur ? P.ink : i === cur ? P.terra : P.line }} />
            <Text numberOfLines={1} style={{ fontFamily: i === cur ? TF.bodyBold : TF.body, fontSize: 10, color: i <= cur ? P.ink : P.meta }}>{s}</Text>
          </View>
        ))}
      </View>
      <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: P.lineSoft, flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 12, color: P.ink2 }}>{by ? t('Javob {d} gacha', { d: D.dm(by) }) : t('Javob tanlovdan soʻng')}</Text>
        <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.ink }}>{t('Kuzatish')} →</Text>
      </View>
    </Tap>
  );
}

/** Xatlar — replies that came in, and letters still on their way. */
export default function Letters() {
  const t = useT();
  const [head, tail] = t('Xat|lar').split('|');
  const q = useLetters();
  const now = useClock(30000);
  const all = q.data ?? [];
  const unopened = all.filter((l) => isDecided(l) && !l.openedAt);
  const opened = all.filter((l) => isDecided(l) && !!l.openedAt);
  const waiting = all.filter((l) => !isDecided(l));
  const [tab, setTab] = useState<'in' | 'out'>(() => (all.length && !unopened.length && !opened.length ? 'out' : 'in'));

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <StatusBar style="dark" />
      <Header onBack={() => (router.canGoBack() ? router.back() : router.navigate('/mail'))} />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 8, paddingBottom: 60 }}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }} tintColor={P.coffee} />}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <Text style={{ fontFamily: TF.display, fontSize: 34, letterSpacing: -1.3, color: P.ink }}>
            {head}<Text style={{ fontFamily: TF.accent, letterSpacing: 0, color: P.coffee }}>{tail}</Text>
          </Text>
          {unopened.length > 0 && (
            <View style={{ height: 30, paddingHorizontal: 12, borderRadius: 15, backgroundColor: P.white, flexDirection: 'row', alignItems: 'center', gap: 7, boxShadow: `0 1px 0 ${P.hairline}` }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: P.terra }} />
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.ink }}>{t('{n} ochilmagan', { n: unopened.length })}</Text>
            </View>
          )}
        </View>
        <Segmented
          style={{ marginTop: 16 }}
          value={tab === 'in' ? 0 : 1}
          onChange={(i) => setTab(i === 0 ? 'in' : 'out')}
          items={[`${t('Kelgan')} ${unopened.length + opened.length}`, `${t('Yuborilgan')} ${waiting.length}`]}
        />

        {q.isLoading ? (
          <View style={{ marginTop: 16, gap: 10 }}><Skeleton h={178} r={28} /><Skeleton h={72} r={24} /><Skeleton h={72} r={24} /></View>
        ) : q.error ? (
          <Status error={q.error} onRetry={() => q.refetch()} style={{ marginTop: 40 }} />
        ) : tab === 'in' ? (
          unopened.length + opened.length === 0 ? (
            <Empty icon="mail" title={t('Hali javob yoʻq')} text={waiting.length ? t('Usta javob berganda shu yerda muhrli konvert paydo boʻladi.') : t('Ustaga xat yozing — javobi shu yerga keladi.')}
              action={waiting.length ? t('Yuborilganlar') : t('Eshiklarni koʻrish')} onAction={() => (waiting.length ? setTab('out') : router.navigate('/catalog'))} style={{ marginTop: 30 }} />
          ) : (
            <View style={{ marginTop: 16, gap: 10 }}>
              {unopened.map((l) => <Envelope key={l.id} l={l} />)}
              {opened.length > 0 && <Text style={{ marginTop: 8, fontFamily: TF.bodySemi, fontSize: 12, letterSpacing: 0.6, color: P.meta }}>{t('OCHILGAN')}</Text>}
              {opened.map((l) => <OpenedRow key={l.id} l={l} />)}
              <Text style={{ marginTop: 10, textAlign: 'center', fontFamily: TF.body, fontSize: 13, color: P.meta }}>{t('Javob tanlov tugagach bir kun ichida keladi')}</Text>
            </View>
          )
        ) : (
          <View style={{ marginTop: 16, gap: 10 }}>
            {waiting.map((l) => <SentCard key={l.id} l={l} now={now} />)}
            {waiting.length === 0 && <Text style={{ textAlign: 'center', fontFamily: TF.body, fontSize: 13, color: P.meta, marginVertical: 12 }}>{t('Kutilayotgan xat yoʻq')}</Text>}
            <Tap onPress={() => router.navigate('/catalog')} label={t('Yangi eshikka xat yozish')}
              style={{ height: 58, borderRadius: 26, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#C9B6A2', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Icon name="plus" size={16} color={P.ink} />
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{t('Yangi eshikka xat yozish')}</Text>
            </Tap>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
