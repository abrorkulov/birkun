import { useMemo, useState } from 'react';
import { Image, RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { useQueryClient } from '@tanstack/react-query';
import { Icon, type IconName } from '@/components/Icon';
import { IconBtn, LifeCard, Pill, Segmented, Skeleton, Status, Tap, Title } from '@/components/v3';
import { marked } from '@/components/v3/auth/words';
import { Grad, PAD, doorWords } from '@/components/v3/discover/parts';
import { dayLong } from '@/components/v3/discover/dates';
import { useT } from '@/i18n';
import { initials } from '@/lib/format';
import { useFrame } from '@/lib/frame';
import { K, unopened, useDoors, useLetters, useMe, useTickets } from '@/lib/queries';
import type { Door } from '@/lib/types';
import { usePrefs } from '@/store/session';
import { useUI } from '@/store/ui';
import { P, TF } from '@/theme/v3';

/** Bugun — "who will you be today": a swipeable deck of life cards, one per door of the chosen kind. */
export default function Home() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const { width: W } = useFrame();
  const lang = usePrefs((s) => s.lang);
  const { homeMode: mode, homeIdx, setHome } = useUI();
  const prem = mode === 'premium';

  const me = useMe();
  const doors = useDoors({ type: mode });
  const letters = useLetters();
  const tickets = useTickets();
  const [refreshing, setRefreshing] = useState(false);

  const items = doors.data ?? [];
  const hi = Math.min(homeIdx, Math.max(0, items.length - 1));
  const cur = items[hi] as Door | undefined;
  const envelope = unopened(letters.data);
  const active = useMemo(() => (tickets.data ?? []).find((x) => x.status === 'active'), [tickets.data]);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([me.refetch(), doors.refetch(), letters.refetch(), tickets.refetch(), qc.invalidateQueries({ queryKey: K.savedIds })]).catch(() => {});
    setRefreshing(false);
  };

  const name = me.data?.name || '';
  const head = marked(t('Bugun *kim* boʻlasiz?'));
  const cardW = Math.min(W - PAD * 2 - 42, 330);

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: ins.top + 10, paddingBottom: 110 + ins.bottom }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={P.coffee} colors={[P.coffee]} progressViewOffset={ins.top} />}
      >
        {/* greeting */}
        <View style={{ paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Tap onPress={() => router.navigate('/profile')} label={t('Profil')} scale={0.94}
            style={{ width: 46, height: 46, borderRadius: 23, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            {me.data?.avatar
              ? <Image source={{ uri: me.data.avatar }} style={{ width: 46, height: 46 }} />
              : (<>
                <LinearGradient colors={[P.latte, P.caramelB]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
                <Text style={{ fontFamily: TF.bodyBold, fontSize: 15, color: P.ink }}>{initials(name || 'B K')}</Text>
              </>)}
          </Tap>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 13, color: P.meta }}>{dayLong(lang)}</Text>
            <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 16, color: P.ink }}>{name ? t('Salom, {n}', { n: name }) : t('Salom!')}</Text>
          </View>
          <IconBtn icon="search" onPress={() => router.push('/results')} label={t('Qidiruv')} />
          <IconBtn icon="bell" onPress={() => router.push('/notifications')} badge={me.data?.unreadNotif || undefined} label={t('Bildirishnomalar')} />
        </View>

        <Title a={head.a} i={head.i} b={head.b} size={40} style={{ marginTop: 22, paddingHorizontal: PAD }} />

        <Segmented compact style={{ alignSelf: 'flex-start', marginTop: 18, marginLeft: PAD }}
          items={prem ? [t('Premium · siz toʻlaysiz'), t('Ish kuni')] : [t('Premium'), t('Ish kuni · sizga toʻlanadi')]}
          value={prem ? 0 : 1}
          onChange={(i) => setHome({ homeMode: i ? 'job' : 'premium', homeIdx: 0 })} />

        {/* deck */}
        <View style={{ marginTop: 22, height: 360, paddingLeft: PAD }}>
          {doors.isLoading ? (
            <Skeleton w={cardW} h={340} r={34} />
          ) : doors.error && !doors.data ? (
            <Status error={doors.error} onRetry={() => doors.refetch()} style={{ width: W - PAD * 2 }} />
          ) : items.length ? (
            <Deck key={mode} items={items} idx={hi} width={cardW} onIdx={(i) => setHome({ homeIdx: i })} />
          ) : (
            <View style={{ width: W - PAD * 2, height: 340, borderRadius: 34, backgroundColor: P.linen, alignItems: 'center', justifyContent: 'center', padding: 30, gap: 10 }}>
              <Icon name="door-open" size={28} color={P.coffee} />
              <Text style={{ fontFamily: TF.display, fontSize: 22, color: P.ink, textAlign: 'center' }}>{t('Hozircha eshik yoʻq')}</Text>
              <Text style={{ fontFamily: TF.body, fontSize: 14, color: P.ink2, textAlign: 'center' }}>{t('Yangi eshiklar har hafta ochiladi')}</Text>
            </View>
          )}
        </View>

        {items.length > 0 && (
          <View style={{ marginTop: 6, paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {items.length > 1 && <IconBtn icon="arrow-left" label={t('Oldingi')} onPress={() => setHome({ homeIdx: (hi - 1 + items.length) % items.length })} />}
            <View accessibilityLabel={t('{a} / {b}', { a: hi + 1, b: items.length })} style={{ flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: items.length > 1 ? 'center' : 'flex-start' }}>
              {items.length > 1 && items.slice(0, 7).map((d, i) => (
                <View key={d.id} style={{ width: i === hi ? 22 : 6, height: 6, borderRadius: 3, backgroundColor: i === hi ? P.ink : P.line }} />
              ))}
            </View>
            {cur && cur.plan.length > 0 && (
              <Tap onPress={() => router.push(`/story/${cur.id}`)} label={t('Hikoya')} scale={0.94}
                style={{ height: 44, paddingHorizontal: 14, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: P.linen }}>
                <Icon name="play" size={13} color={P.ink} />
                <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.ink }}>{t('Hikoya')}</Text>
              </Tap>
            )}
            {items.length > 1 && <IconBtn icon="arrow-right" tone="dark" label={t('Keyingi')} onPress={() => setHome({ homeIdx: (hi + 1) % items.length })} />}
          </View>
        )}

        {/* what needs you now */}
        <View style={{ marginTop: 22, paddingHorizontal: PAD, gap: 10 }}>
          {envelope && (
            <Note icon="mail" fresh title={t('{m} javob yubordi', { m: envelope.door.masterShort.split(' ')[0] || envelope.door.prof })}
              text={t('Ochish uchun bosing — kartani aylantiring')} onPress={() => router.push(`/reply/${envelope.id}`)} />
          )}
          {active && (
            <Note icon="ticket" title={t('Chiptangiz tayyor')} text={`${active.door.title} · ${active.dateLabel} · ${active.time}`}
              onPress={() => router.push(active.kind === 'premium' ? `/pticket/${active.id}` : `/jticket/${active.id}`)} />
          )}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Quick icon="map" title={t('Xaritada')} text={t('Toshkentdagi eshiklar')} onPress={() => router.push('/map')} />
            <Quick icon="calendar" title={t('Taqvim')} text={t('Kunlar boʻyicha')} onPress={() => router.push('/calendar')} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

/** Front card follows the finger; past a threshold it flies off and the next one comes up. */
function Deck({ items, idx, width, onIdx }: { items: Door[]; idx: number; width: number; onIdx: (i: number) => void }) {
  const t = useT();
  const x = useSharedValue(0);
  const n = items.length;
  const d = items[idx];
  const w = doorWords(d, t);
  const back = [items[(idx + 1) % n], items[(idx + 2) % n]].filter((b, i) => n > i + 1 && b);

  const step = (dir: number) => {
    onIdx((idx + dir + n) % n);
    x.set(0);
  };
  const pan = Gesture.Pan()
    .enabled(n > 1)
    .activeOffsetX([-12, 12])
    .failOffsetY([-14, 14])
    .onUpdate((e) => { x.set(e.translationX); })
    .onEnd((e) => {
      const dir = e.translationX < -80 || e.velocityX < -700 ? 1 : e.translationX > 80 || e.velocityX > 700 ? -1 : 0;
      if (dir) x.set(withTiming(-dir * 420, { duration: 170 }, (ok) => { if (ok) scheduleOnRN(step, dir); }));
      else x.set(withSpring(0, { damping: 18 }));
    });
  const front = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { rotate: `${interpolate(x.get(), [-300, 0, 300], [-9, 0, 9])}deg` }],
  }));

  return (
    <View style={{ width: width + 40, height: 350 }}>
      {back.slice().reverse().map((b, ri) => {
        const i = back.length - 1 - ri;
        return (
          <View key={b.id} pointerEvents="none" style={{ position: 'absolute', left: 16 + i * 14, top: 10 + i * 6, transform: [{ rotate: `${4 + i * 3}deg` }], opacity: 0.9 - i * 0.25 }}>
            <Grad dark={b.type === 'premium'} style={{ width, height: 330, borderRadius: 34 }} />
          </View>
        );
      })}
      <GestureDetector gesture={pan}>
        <Animated.View key={d.id} entering={FadeIn.duration(220)} style={front}>
          <LifeCard
            dark={d.type === 'premium'} prof={d.prof.toUpperCase()} big={w.big} small={w.small} foot={w.when} price={w.price}
            from={d.startTime} to={d.endTime} width={width} height={340} label={`${w.big} ${w.small}`}
            onPress={() => router.push(w.href)}
            right={(
              <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: d.type === 'premium' ? P.latte : P.ink, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="arrow-up-right" size={20} color={d.type === 'premium' ? P.ink : P.onDark} />
              </View>
            )}
          />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

function Note({ icon, title, text, onPress, fresh }: { icon: IconName; title: string; text: string; onPress: () => void; fresh?: boolean }) {
  const t = useT();
  return (
    <Tap onPress={onPress} label={title} scale={0.985}
      style={{ minHeight: 72, borderRadius: 24, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}`, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: P.linen, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={18} color={P.coffee} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 15, color: P.ink }}>{title}</Text>
        <Text numberOfLines={2} style={{ fontFamily: TF.body, fontSize: 12.5, lineHeight: 17, color: P.ink2 }}>{text}</Text>
      </View>
      {fresh ? <Pill label={t('Yangi')} tone="ink" /> : <Icon name="chevron-right" size={16} color={P.faint} />}
    </Tap>
  );
}

function Quick({ icon, title, text, onPress }: { icon: IconName; title: string; text: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} label={title} scale={0.97} style={{ flex: 1, borderRadius: 22, backgroundColor: P.linen, padding: 14, gap: 10 }}>
      <Icon name={icon} size={18} color={P.coffee} />
      <View>
        <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{title}</Text>
        <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{text}</Text>
      </View>
    </Tap>
  );
}
