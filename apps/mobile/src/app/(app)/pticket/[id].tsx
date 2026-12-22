import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { Btn, Header, IconBtn, Skeleton, Status, Tap, FitText } from '@/components/v3';
import { ActionTile, Dashes, LiveDot, Meter, PassCode } from '@/components/v3/premium/parts';
import { profName, splitMs, useClock, useDates, usePremium } from '@/components/v3/premium/helpers';
import { doorWords } from '@/components/v3/auth/words';
import { discOf } from '@/components/v3/disc/art';
import { Disc } from '@/components/v3/disc/Disc';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { addToCalendar, openMaps, parseUzDate, shareText } from '@/lib/actions';
import { useTicket } from '@/lib/queries';
import { useUI } from '@/store/ui';

/** Live countdown pill: ring = share of the wait already behind you. */
function Countdown({ target, from, prof }: { target: number; from: number; prof: string }) {
  const t = useT();
  const now = useClock(30000);
  const { d, h, m } = splitMs(target - now);
  const share = target > from ? (now - from) / (target - from) : 1;
  return (
    <View accessible accessibilityLabel={`${t('{p} kunigacha', { p: prof })}: ${t('{d}k · {h}s · {m}d', { d, h, m })}`}
      style={{ marginTop: 6, height: 64, borderRadius: 32, backgroundColor: P.ink, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 10, paddingRight: 16 }}>
      <Meter value={share} size={44} stroke={4} color={P.latte} track="rgba(247,242,234,.14)">
        <Icon name="hourglass" size={16} color={P.latte} />
      </Meter>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.onDark }}>{t('{p} kunigacha', { p: prof })}</Text>
        <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: P.onDark2 }}>{t('{d}k · {h}s · {m}d', { d, h, m })}</Text>
      </View>
      <View style={{ height: 26, paddingHorizontal: 10, borderRadius: 13, backgroundColor: P.latte, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <LiveDot color={P.ink} size={6} />
        <Text style={{ fontFamily: TF.bodySemi, fontSize: 11, color: P.ink }}>{t('Jonli')}</Text>
      </View>
    </View>
  );
}

/** Chipta — the premium ticket: countdown, pass, actions and a small packing list. */
export default function PTicket() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const Dt = useDates();
  const say = useUI((s) => s.say);
  const packed = usePremium((s) => s.packed[id]);
  const togglePacked = usePremium((s) => s.togglePacked);
  const q = useTicket(id);
  const T0 = q.data;
  const now = useClock(60000);

  const back = () => (router.canGoBack() ? router.back() : router.navigate('/ticket'));
  const share = () => {
    if (!T0) return;
    shareText(
      t('BirKun chiptam: {title} · {date} · {time}', { title: T0.door.title, date: Dt.label(T0.dateLabel), time: T0.time }) + ` · № ${T0.serial}`,
      t('Matn nusxalandi'),
      T0.door.title,
    );
  };
  const head = (right?: ReactNode) => (
    <Header onBack={back} right={right}>
      <Text style={{ textAlign: 'center', fontFamily: TF.bodySemi, fontSize: 15, color: P.ink }}>{t('Chiptangiz')}</Text>
    </Header>
  );

  if (!T0) {
    return (
      <View style={{ flex: 1, backgroundColor: P.bone }}>
        <StatusBar style="dark" />
        {head()}
        {q.isLoading ? (
          <View style={{ padding: 22, gap: 14 }}><Skeleton h={64} r={32} /><Skeleton h={470} r={30} /></View>
        ) : (
          <Status error={q.error ?? new Error('Chipta topilmadi')} onRetry={() => q.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
        )}
      </View>
    );
  }

  const D = T0.door;
  const at = parseUzDate(T0.dateLabel, T0.time);
  const target = at ? +at : 0;
  const past = T0.status !== 'active' || (!!target && target < now);
  const cancelled = T0.status === 'cancelled';
  const { big, small: tail } = doorWords(D, t);
  const dateShort = T0.dateLabel.replace(/^[^,]+,\s*/, '').replace('-', ' ').toUpperCase();
  // a dress code the door provides ("… beriladi") is nothing to pack
  const items = [t('Pasport'), D.dress && !/beriladi$/i.test(D.dress) ? t(D.dress) : t('Qulay, yopiq poyabzal'), t('Suv va yengil tamaddi')];
  const done = packed ?? [];
  const calendar = () => {
    const ok = addToCalendar({
      title: `BirKun · ${D.title}`, dateLabel: T0.dateLabel, start: T0.time, end: D.endTime, place: D.place,
      details: `${D.master} · № ${T0.serial}`,
    });
    if (!ok) say(t('Sanani aniqlab boʻlmadi'));
  };
  const city = D.city ? D.city.charAt(0) + D.city.slice(1).toLowerCase() : undefined;
  const pill = past ? (cancelled ? t('Bekor qilingan') : t('Oʻtgan')) : t('Faol');

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <StatusBar style="dark" />
      {head(<IconBtn icon="share" label={t('Ulashish')} onPress={share} />)}
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48 }} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }} tintColor={P.coffee} />}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
          <Text style={{ fontFamily: TF.display, fontSize: 30, letterSpacing: -1, color: P.ink }}>{t('Chipta')}</Text>
          <View style={{ height: 30, paddingHorizontal: 12, borderRadius: 15, justifyContent: 'center', backgroundColor: past ? P.linen : P.ink }}>
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: past ? P.ink2 : P.onDark }}>{pill}</Text>
          </View>
        </View>

        {!past && target > 0 && <Countdown target={target} from={+new Date(T0.createdAt)} prof={profName(t, D.prof)} />}

        {/* the ticket */}
        <Animated.View entering={FadeInDown.duration(320)} style={{ marginTop: 14, borderRadius: 30, overflow: 'hidden', boxShadow: '0 30px 40px -24px rgba(46,33,26,.7)' }}>
          <View style={{ backgroundColor: P.ink, opacity: past ? 0.8 : 1 }}>
            <View style={{ position: 'absolute', right: -64, top: -64, opacity: past ? 0.6 : 1 }}><Disc kind={discOf(D.icon)} size={210} /></View>
            <View style={{ padding: 22, paddingBottom: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontFamily: TF.display, fontSize: 20, color: P.onDark }}>birkun<Text style={{ color: P.latte }}>.</Text></Text>
              <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, letterSpacing: 0.2, color: P.onDark2 }}>{T0.serial}</Text>
            </View>
            <FitText style={{ marginTop: 26, fontFamily: TF.display, fontSize: 54, lineHeight: 58, letterSpacing: -2, color: P.onDark }}>{big}</FitText>
            {!!tail && <Text numberOfLines={2} style={{ fontFamily: TF.displayMed, fontSize: 24, lineHeight: 32, color: P.latte }}>{tail}</Text>}
            <View style={{ marginTop: 22, flexDirection: 'row', gap: 10 }}>
              {([[t('Sana'), dateShort], [t('Yigʻilish'), T0.time], [t('Joy'), D.place]] as const).map(([k, v]) => (
                <View key={k} style={{ flex: k === t('Joy') ? 1.4 : 1, minWidth: 0 }}>
                  <Text style={{ fontFamily: TF.body, fontSize: 11, color: P.onDark3 }}>{k}</Text>
                  <Text numberOfLines={1} style={{ marginTop: 2, fontFamily: TF.bodySemi, fontSize: 15, color: P.onDark }}>{v}</Text>
                </View>
              ))}
            </View>
            </View>
          <View style={{ height: 24, justifyContent: 'center' }}>
            <Dashes color="rgba(247,242,234,.28)" dash="6 6" w={1.5} style={{ marginHorizontal: 22 }} />
            <View style={{ position: 'absolute', left: -12, top: 0, width: 24, height: 24, borderRadius: 12, backgroundColor: P.bone }} />
            <View style={{ position: 'absolute', right: -12, top: 0, width: 24, height: 24, borderRadius: 12, backgroundColor: P.bone }} />
          </View>
          <View style={{ padding: 20, paddingTop: 8, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <View accessible accessibilityRole="image" accessibilityLabel={t('Chipta QR kodi')}><PassCode serial={T0.serial} /></View>
            <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 14, lineHeight: 20, color: P.onDark2 }}>
              {past
                ? (cancelled ? t('Bu chipta bekor qilingan.') : t('Bu kun oʻtdi. Esdaliklaringizni yozib qoʻying.'))
                : t('Darvozada koʻrsating. Usta {m} sizni kutadi.', { m: D.masterShort })}
            </Text>
          </View>
          </View>
        </Animated.View>

        {past && !cancelled ? (
          <Btn label={t('Kunni eslash')} icon="sunrise" showArrow onPress={() => router.push(`/recap/${T0.id}`)} style={{ marginTop: 14 }} />
        ) : !past ? (
          <View style={{ marginTop: 14, flexDirection: 'row', gap: 10 }}>
            <ActionTile icon="calendar" label={t('Kalendar')} onPress={calendar} />
            <ActionTile icon="map-pin" label={t('Yoʻnalish')} onPress={() => openMaps(D.place, city)} />
            <ActionTile icon="share" label={t('Ulashish')} onPress={share} />
          </View>
        ) : null}

        {!past && (
          <View style={{ marginTop: 14, borderRadius: 24, padding: 18, backgroundColor: P.linen }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{t('Tayyorgarlik')}</Text>
              <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: P.ink2 }}>{done.length} / {items.length}</Text>
            </View>
            <View style={{ marginTop: 6 }}>
              {items.map((it, i) => {
                const on = done.includes(i);
                return (
                  <Tap key={i} onPress={() => { Haptics.selectionAsync().catch(() => {}); togglePacked(id, i); }} label={it} role="checkbox" selected={on} scale={0.99}
                    style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? P.ink : 'transparent', borderWidth: on ? 0 : 1.5, borderColor: P.onDark3 }}>
                      {on && <Icon name="check" size={13} color={P.onDark} />}
                    </View>
                    <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 14, color: on ? P.meta : P.ink, textDecorationLine: on ? 'line-through' : 'none' }}>{it}</Text>
                  </Tap>
                );
              })}
            </View>
          </View>
        )}

        <View style={{ marginTop: 18, flexDirection: 'row', justifyContent: 'center', gap: 26 }}>
          <Tap onPress={() => router.navigate('/ticket')} label={t('Barcha chiptalar')} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="ticket" size={15} color={P.coffee} />
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.coffee }}>{t('Barcha chiptalar')}</Text>
          </Tap>
          <Tap onPress={() => router.push(`/exp/${D.id}`)} label={t('Eshikni ochish')} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="door-open" size={15} color={P.coffee} />
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.coffee }}>{t('Eshikni ochish')}</Text>
          </Tap>
        </View>
      </ScrollView>
    </View>
  );
}
