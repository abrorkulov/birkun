import { useEffect } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { IconBtn, Skeleton, Status, Tap } from '@/components/v3';
import { discOf, GROUND } from '@/components/v3/disc/art';
import { DoorHero } from '@/components/v3/disc/Disc';
import { useFrame } from '@/lib/frame';
import { Coin, Quote, StepBar } from '@/components/v3/premium/parts';
import { daySpan, num1, profName, splitMs, useClock, useDates, useMoney } from '@/components/v3/premium/helpers';
import { dayText, doorWords } from '@/components/v3/auth/words';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { openMaps, shareText } from '@/lib/actions';
import { useDoor, useLetters, useMe, useSaveToggle } from '@/lib/queries';

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Story progress bars: the first one fills, a tap opens the door's story. */
function StoryBars({ onPress, dark }: { onPress: () => void; dark: boolean }) {
  const t = useT();
  const still = useReducedMotion();
  const v = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (!still) v.set(withTiming(1, { duration: 4000, easing: Easing.linear })); }, [still, v]);
  const a = useAnimatedStyle(() => ({ width: `${v.value * 100}%` }));
  return (
    <Tap onPress={onPress} label={t('Eshik hikoyasini koʻrish')} scale={1} style={{ flexDirection: 'row', gap: 4, paddingVertical: 8 }}>
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: dark ? 'rgba(46,33,26,.2)' : 'rgba(255,246,230,.35)', overflow: 'hidden' }}>
          {i === 0 && <Animated.View style={[{ height: 3, backgroundColor: dark ? P.ink : P.onDark }, a]} />}
        </View>
      ))}
    </Tap>
  );
}

/** Live "time left to write" line. */
function Deadline({ iso }: { iso: string }) {
  const t = useT();
  const { dmLong } = useDates();
  const now = useClock(1000);
  const left = +new Date(iso) - now;
  const closed = left <= 0;
  const s = Math.max(0, Math.floor(left / 1000));
  const { d, h, m } = splitMs(left);
  return (
    <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}` }}>
      <Icon name="hourglass" size={18} color={closed ? P.danger : P.coffee} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: closed ? P.danger : P.ink }}>{closed ? t('Xat qabuli yopildi') : t('Xat qabuli yopiladi')}</Text>
        <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{dmLong(iso)}</Text>
      </View>
      {!closed && (
        <Text style={{ fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: 13, color: P.ink }}>
          {t('{d} k', { d })} · {pad2(h)}:{pad2(m)}:{pad2(s % 60)}
        </Text>
      )}
    </View>
  );
}

function ExpSkeleton() {
  const ins = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <View style={{ height: ins.top + 383, backgroundColor: P.ink, padding: 22, justifyContent: 'flex-end', gap: 10 }}>
        <Skeleton w={140} h={28} r={14} style={{ opacity: 0.25 }} />
        <Skeleton w={220} h={56} style={{ opacity: 0.25 }} />
      </View>
      <View style={{ padding: 22, gap: 12 }}>
        <Skeleton h={72} r={22} />
        <View style={{ flexDirection: 'row', gap: 8 }}><Skeleton w="31%" h={70} r={20} /><Skeleton w="31%" h={70} r={20} /><Skeleton w="31%" h={70} r={20} /></View>
        <Skeleton h={120} r={24} />
      </View>
    </View>
  );
}

export default function Exp() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const ins = useSafeAreaInsets();
  const { width: W } = useFrame();
  const money = useMoney();
  const dates = useDates();
  const door = useDoor(id);
  const letters = useLetters();
  const me = useMe();
  const [saved, toggleSave] = useSaveToggle(id);
  const now = useClock(30000);
  const S = door.data;

  if (door.isLoading) return <><StatusBar style="light" /><ExpSkeleton /></>;
  if (!S) {
    return (
      <View style={{ flex: 1, backgroundColor: P.bone, paddingTop: ins.top + 60 }}>
        <StatusBar style="dark" />
        <Status error={door.error ?? new Error('Eshik topilmadi')} onRetry={() => door.refetch()} />
      </View>
    );
  }

  const top = Math.max(ins.top, 14);
  const sent = letters.data?.find((l) => l.doorId === S.id);
  const closed = !!S.deadline && +new Date(S.deadline) < now;
  const span = daySpan(S);
  const { big, small } = doorWords(S, t);
  const prof = profName(t, S.prof);
  const mine = (me.data?.profession ?? '').split(',')[0].trim() || t('Siz');
  const share = () => shareText(
    t('BirKun’da bir kun: «{title}» — {master} bilan. {date}. Siz ham xat yozing!', { title: S.title, master: S.master, date: dayText(S.dateLabel, t) }),
    t('Matn nusxalandi'), S.title,
  );
  const back = () => (router.canGoBack() ? router.back() : router.replace('/home'));

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 150 }}
        refreshControl={<RefreshControl refreshing={door.isRefetching} onRefresh={() => { door.refetch(); letters.refetch(); }} tintColor={P.latte} />}
        style={{ backgroundColor: P.bone }}
      >
        {/* hero */}
        <DoorHero door={S} big={big} small={small} width={W} top={top - 7} onBack={back}
          line={`${dayText(S.dateFull, t)} · ${S.startTime}–${S.endTime} · ${t('{n} soat', { n: num1(span.to - span.from) })}`}
          actions={<>
            <IconBtn icon="share" label={t('Ulashish')} onPress={share} />
            <IconBtn icon="heart" label={saved ? t('Saqlanganlardan olib tashlash') : t('Saqlash')} onPress={toggleSave} color={saved ? P.terra : undefined} filled={saved} />
          </>}>
          <StoryBars onPress={() => router.push(`/story/${S.id}`)} dark={GROUND[discOf(S.icon)].ink === '#2B1A12'} />
        </DoorHero>

        {/* sheet */}
        <View style={{ marginTop: -22, borderTopLeftRadius: 30, borderTopRightRadius: 30, backgroundColor: P.bone, paddingTop: 24, paddingHorizontal: 22 }}>
          <Tap onPress={() => router.push(`/master/${S.id}`)} label={S.master} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 22, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}` }}>
            <Coin name={S.master} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 15, color: P.ink }}>{S.master}</Text>
              <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 13, color: P.ink2 }}>{S.masterSub}</Text>
            </View>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.coffee }}>{t('Profil')}</Text>
          </Tap>

          <View style={{ flexDirection: 'row', marginTop: 18, marginBottom: 6 }}>
            {([[S.letters, t('xat keldi')], [1, t('oʻrin')], [S.dates.length, t('sana')]] as const).map(([v, k], i) => (
              <View key={k} style={{ flex: 1, paddingLeft: i ? 16 : 0, borderLeftWidth: i ? 1 : 0, borderLeftColor: P.line }}>
                <Text style={{ fontFamily: TF.display, fontSize: 28, letterSpacing: -0.9, color: P.ink }}>{v}</Text>
                <Text style={{ fontFamily: TF.body, fontSize: 14, color: P.ink2 }}>{k}</Text>
              </View>
            ))}
          </View>
          {!!S.deadline && <Deadline iso={S.deadline} />}

          <View style={{ marginTop: 12, padding: 16, borderRadius: 24, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}`, gap: 12 }}>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.ink2 }}>{t('Hayot almashinuvi')}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ flexShrink: 1, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 14, backgroundColor: P.linen }}>
                <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{mine}</Text>
              </View>
              <Icon name="arrow-right" size={18} color={P.meta} />
              <View style={{ flexShrink: 1, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 14, backgroundColor: P.ink }}>
                <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.onDark }}>{prof}</Text>
              </View>
            </View>
          </View>

          <Text style={{ marginTop: 24, marginBottom: 10, fontFamily: TF.displaySemi, fontSize: 20, letterSpacing: -0.4, color: P.ink }}>{t('Kun rejasi')}</Text>
          <View style={{ gap: 6 }}>
            {S.plan.map((p, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 18, backgroundColor: P.white }}>
                <Text style={{ width: 44, fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 13, lineHeight: 19, color: P.coffee }}>{p.t}</Text>
                <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 14, lineHeight: 19, color: P.ink }}>{p.n}</Text>
              </View>
            ))}
          </View>

          <Quote label={t('Usta savoli')} quote={S.quote} style={{ marginTop: 16 }} />

          <View style={{ marginTop: 16, borderRadius: 24, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}`, overflow: 'hidden' }}>
            <Tap onPress={() => openMaps(S.place, S.city ? S.city.charAt(0) + S.city.slice(1).toLowerCase() : undefined)} label={`${S.place}. ${t('Xarita')}`} scale={0.99} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
              <Icon name="map-pin" size={18} color={P.coffee} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{t('Joy')}</Text>
                <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{S.place}</Text>
              </View>
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.coffee }}>{t('Xarita')}</Text>
            </Tap>
            {!!S.dress && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: 1, borderTopColor: P.lineSoft }}>
                <Icon name="shirt" size={18} color={P.coffee} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{t('Kiyim')}</Text>
                  <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{S.dress}</Text>
                </View>
              </View>
            )}
            {!sent && !closed && S.dates.length > 0 && (
              <Tap onPress={() => router.push(`/dates/${S.id}`)} label={t('Sanani tanlash')} scale={0.99} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: 1, borderTopColor: P.lineSoft }}>
                <Icon name="calendar" size={18} color={P.coffee} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{t('Sanalar')}</Text>
                  <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{S.dates.map(dates.short).join(' · ')}</Text>
                </View>
                <Icon name="chevron-right" size={18} color={P.faint} />
              </Tap>
            )}
          </View>

          <View style={{ marginTop: 16, flexDirection: 'row', gap: 10, padding: 14, borderRadius: 20, backgroundColor: P.linen }}>
            <Icon name="info" size={16} color={P.coffee} />
            <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 13, lineHeight: 19, color: P.ink2 }}>{t('Ustaga xat yozasiz. U bitta odamni tanlaydi. Toʻlov faqat sizni tanlasa yechiladi.')}</Text>
          </View>
        </View>
      </ScrollView>

      {sent ? (
        <StepBar title={t('Xat yuborildi')} sub={t('Har bir ustaga faqat bitta xat yoziladi')} label={t('Xatni koʻrish')} onPress={() => router.push(`/sealed/${sent.id}`)} />
      ) : (
        <StepBar
          title={money.mln(S.amount)} titleSize={24}
          sub={closed ? t('Xat qabuli yopildi') : t('faqat tanlansangiz')}
          label={closed ? t('Qabul yopildi') : t('Xat yozish')}
          disabled={closed}
          onPress={() => router.push(`/dates/${S.id}`)}
        />
      )}
    </View>
  );
}
