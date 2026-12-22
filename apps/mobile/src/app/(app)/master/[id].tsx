import { useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { Backdrop } from '@/components/v3/Backdrop';
import { BottomBar, Btn, Header, hours, IconBtn, Skeleton, Status, Tap } from '@/components/v3';
import { discOf } from '@/components/v3/disc/art';
import { Disc, RollIn } from '@/components/v3/disc/Drawing';
import { useFrame } from '@/lib/frame';
import { Coin, Quote, SegRing, StatTile } from '@/components/v3/premium/parts';
import { profName, useDates, useMoney } from '@/components/v3/premium/helpers';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { shareText } from '@/lib/actions';
import { useDoor, useLetters, useSaveToggle } from '@/lib/queries';
import { tap } from '@/lib/haptics';

const SEG = ['#D7B48C', '#2E211A', '#B98A62', '#E7CBA9', '#8A6143', '#E2D6C6'];
const PALE = ['#EFE2D0', '#B3A294', '#E6D5C3', '#F2E7D9', '#D9C6B4', '#EEE6DA'];

/** Usta — the person behind door `id`: who they are, their day, what they will ask you. */
export default function Master() {
  const { width: W } = useFrame();
  const t = useT();
  const Dt = useDates();
  const money = useMoney();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const door = useDoor(id);
  const letters = useLetters();
  const [following, toggleFollow] = useSaveToggle(id);
  const [seg, setSeg] = useState(-1);
  const d = door.data;
  const back = () => (router.canGoBack() ? router.back() : router.navigate('/catalog'));

  if (!d) {
    return (
      <View style={{ flex: 1, backgroundColor: P.bone }}>
        <Backdrop kind="suzani" />
        <StatusBar style="dark" />
        <Header onBack={back} />
        {door.isLoading ? (
          <View style={{ alignItems: 'center', paddingTop: 20, gap: 14, paddingHorizontal: 22 }}>
            <Skeleton w={140} h={140} r={70} /><Skeleton w={200} h={30} /><Skeleton w={160} h={14} />
            <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}><Skeleton h={70} r={20} style={{ flex: 1 }} /><Skeleton h={70} r={20} style={{ flex: 1 }} /><Skeleton h={70} r={20} style={{ flex: 1 }} /></View>
            <Skeleton h={260} r={28} />
          </View>
        ) : (
          <Status error={door.error ?? new Error('Topilmadi')} onRetry={() => door.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
        )}
      </View>
    );
  }

  const prem = d.type === 'premium';
  const sent = (letters.data ?? []).find((l) => l.door.id === d.id);
  const share = () => shareText(t('BirKun · {m} — {title}', { m: d.master, title: d.title }), t('Havola nusxalandi'), d.master);
  const follow = () => { tap(); toggleFollow(); };
  const creds = (d.signSub || '').split('·').map((s) => s.trim()).filter(Boolean).slice(0, 4);

  // the master's day on a 24h ring: each plan step lasts until the next one, the last one until the end time
  const steps = d.plan.length ? d.plan : [{ t: d.startTime, n: d.title }];
  const endH = hours(d.endTime);
  const segs = steps.map((p, i) => {
    const from = hours(p.t);
    let to = i < steps.length - 1 ? hours(steps[i + 1].t) : endH;
    if (to <= from) to += 24;
    return { from, to, n: p.n, at: p.t, till: i < steps.length - 1 ? steps[i + 1].t : d.endTime };
  });
  const cur = seg >= 0 ? segs[Math.min(seg, segs.length - 1)] : undefined;
  const dur = (h: number) => t('{n} soat', { n: String(Math.round(h * 10) / 10).replace('.', ',') });
  const total = segs.reduce((a, s) => a + (s.to - s.from), 0);

  const stats: [string, string, boolean][] = prem
    ? [[money.fmt(d.letters), t('xat keldi'), false], [String(d.dates.length || 1), t('sana'), false], ['1', t('oʻrin'), true]]
    : [[`${d.free}/${d.total}`, t('boʻsh oʻrin'), false], [t('{n} soat', { n: d.hours }), t('smena'), false], [money.mlnShort(d.amount), t('sizga'), true]];
  const first = d.dates[0];

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <Backdrop kind="suzani" />
      <StatusBar style="dark" />
      <Header onBack={back} right={
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <IconBtn icon="share" label={t('Ulashish')} onPress={share} />
          <Tap onPress={follow} label={following ? t('Kuzatishni bekor qilish') : t('Ustani kuzatish')} role="switch" selected={following}
            style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: following ? P.ink : P.white, boxShadow: `0 1px 0 ${P.hairline}` }}>
            <Icon name="bell" size={18} color={following ? P.latte : P.ink} />
          </Tap>
        </View>
      }>
        <Text style={{ textAlign: 'center', fontFamily: TF.bodyBold, fontSize: 11, letterSpacing: 0.2, color: P.meta }}>{t('USTA PROFILI')}</Text>
      </Header>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 150 }} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={door.isRefetching} onRefresh={() => { door.refetch(); letters.refetch(); }} tintColor={P.coffee} />}>
        {/* identity */}
        <View style={{ alignItems: 'center', paddingTop: 6 }}>
          <RollIn size={186} from={W}>
            <Disc kind={discOf(d.icon)} size={186} live="loop" />
          </RollIn>
          <View style={{ marginTop: -44, marginLeft: 128, borderRadius: 34, borderWidth: 4, borderColor: P.bone }}><Coin name={d.master} size={56} /></View>
          <View style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <View accessible accessibilityRole="image" accessibilityLabel={t('Tekshirilgan usta')}><Icon name="shield-check" size={16} color={P.coffee} /></View>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.coffee }}>{`${profName(t, d.prof)} · ${d.city ? d.city.charAt(0) + d.city.slice(1).toLowerCase() : ''}`}</Text>
          </View>
          <Text style={{ marginTop: 6, textAlign: 'center', fontFamily: TF.display, fontSize: 34, lineHeight: 38, letterSpacing: -1.2, color: P.ink }}>{d.master}</Text>
          {!!d.masterSub && <Text style={{ marginTop: 6, textAlign: 'center', fontFamily: TF.displayMed, fontSize: 16.5, lineHeight: 24, color: P.ink2 }}>{d.masterSub}</Text>}
        </View>

        <View style={{ marginTop: 20, flexDirection: 'row', gap: 8 }}>
          {stats.map(([v, l, dark]) => <StatTile key={l} value={v} label={l} dark={dark} />)}
        </View>
        {creds.length > 0 && (
          <View style={{ marginTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            {creds.map((c) => (
              <View key={c} style={{ height: 30, paddingHorizontal: 12, borderRadius: 15, borderWidth: 1, borderColor: P.line, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name="check" size={12} color={P.coffee} />
                <Text style={{ fontFamily: TF.bodyMed, fontSize: 12, color: P.ink2 }}>{c}</Text>
              </View>
            ))}
          </View>
        )}

        {/* the master's day */}
        <View style={{ marginTop: 22, borderRadius: 28, padding: 18, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}` }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: TF.display, fontSize: 22, letterSpacing: -0.6, color: P.ink }}>
              {t('Ustaning')} {t('kuni')}
            </Text>
            <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.meta }}>{d.startTime} — {d.endTime}</Text>
          </View>
          <View style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View accessible accessibilityRole="image" accessibilityLabel={`${t('24 soatlik kun')}: ${segs.map((s) => `${s.at} ${s.n}`).join(', ')}`}>
              <SegRing size={136} stroke={14} track={P.lineSoft} segs={segs.map((s, i) => ({ from: s.from, to: s.to, color: seg < 0 || i === seg ? SEG[i % SEG.length] : PALE[i % PALE.length] }))}>
                <Animated.View key={seg} entering={FadeIn.duration(200)} style={{ alignItems: 'center', paddingHorizontal: 18 }}>
                  <Text style={{ fontFamily: TF.display, fontSize: 18, color: P.ink }}>{dur(cur ? cur.to - cur.from : total)}</Text>
                  <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 10, color: P.meta }}>{cur ? `${cur.at}–${cur.till}` : `${d.startTime}–${d.endTime}`}</Text>
                </Animated.View>
              </SegRing>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              {segs.map((s, i) => (
                <Tap key={i} onPress={() => setSeg(i === seg ? -1 : i)} label={`${s.at} ${s.n}`} selected={i === seg} scale={0.99}
                  style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, borderRadius: 12, backgroundColor: i === seg ? P.linen : 'transparent' }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: SEG[i % SEG.length] }} />
                  <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.meta }}>{s.at}</Text>
                  <Text numberOfLines={2} style={{ flex: 1, fontFamily: i === seg ? TF.bodySemi : TF.body, fontSize: 12, lineHeight: 15, color: P.ink }}>{s.n}</Text>
                </Tap>
              ))}
            </View>
          </View>
          <Text style={{ marginTop: 12, fontFamily: TF.body, fontSize: 13, lineHeight: 19, color: P.ink2 }}>
            {t('Siz {from} dan {to} gacha usta yonidasiz — jami {d}.', { from: d.startTime, to: d.endTime, d: dur(total) })}
          </Text>
        </View>

        {/* reviews: none yet in the API, so say so honestly */}
        <View style={{ marginTop: 22, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: TF.display, fontSize: 22, letterSpacing: -0.6, color: P.ink }}>{t('Shogirdlar aytadi')}</Text>
        </View>
        <View style={{ marginTop: 10, borderRadius: 24, padding: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: P.line, backgroundColor: P.bone, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Icon name="mail-open" size={20} color={P.coffee} />
          <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 13, lineHeight: 19, color: P.ink2 }}>
            {t('Sharhlar shu ustaning birinchi BirKun kunlaridan keyin chiqadi. Birinchisi sizniki boʻlishi mumkin.')}
          </Text>
        </View>

        {!!d.quote && <Quote label={prem ? t('Usta sizga savol beradi') : t('Ustaning soʻzi')} quote={d.quote} style={{ marginTop: 22 }} />}
      </ScrollView>

      <BottomBar style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ fontFamily: TF.display, fontSize: 20, letterSpacing: -0.5, color: P.ink }}>{first ? Dt.short(first) : Dt.label(d.dateLabel)}</Text>
          <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.ink2 }}>
            {prem ? t('1 oʻrin · {n} xat', { n: money.fmt(d.letters) }) : t('{f}/{n} boʻsh oʻrin', { f: d.free, n: d.total })}
          </Text>
        </View>
        {prem ? (
          sent
            ? <Btn label={t('Xatni koʻrish')} showArrow onPress={() => router.push(`/sealed/${sent.id}`)} />
            : <Btn label={t('Xat yozish')} showArrow onPress={() => router.push(`/letter/${d.id}`)} />
        ) : (
          <Btn label={t('Eshikka oʻtish')} showArrow onPress={() => router.push(`/job/${d.id}`)} />
        )}
      </BottomBar>
    </View>
  );
}
