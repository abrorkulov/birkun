import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeIn, FadeInDown, ZoomIn, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Linear, Radial } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Flap, PaperBg, WaxSeal } from '@/components/Paper';
import { Btn, Status } from '@/components/ui';
import { Header, IconBtn, Press, Skeleton } from '@/components/kit';
import { BottomBar, dRom, hhmm, letterNo, useDayMonth, useNow } from '@/components/premium/kit';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { isDecided, useLetter } from '@/lib/queries';
import { useFrame } from '@/lib/frame';

const BG = '#140809';
type Step = { n: string; t: string; st: 'done' | 'now' | 'todo' };

function NowDot() {
  const o = useSharedValue(0.25);
  useEffect(() => { o.value = withRepeat(withTiming(0.6, { duration: 900 }), -1, true); }, [o]);
  const a = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <View style={{ width: 14, height: 14, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: C.amber }, a]} />
      <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: '#f3d6b0' }} />
    </View>
  );
}

/** Screen 43 · Letter sealed + tracking — design-ref/screens.html L201 */
export default function Sealed() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const dm = useDayMonth();
  const { width: W } = useFrame();
  const q = useLetter(id);
  const now = useNow(15_000);
  const [barH, setBarH] = useState(130);
  const [showBody, setShowBody] = useState(false);
  const L = q.data;
  const decided = !!L && isDecided(L);

  // keep the tracking fresh while the master is still choosing
  const loaded = !!L;
  const refetch = q.refetch;
  useEffect(() => {
    if (!loaded || decided) return;
    const h = setInterval(() => { refetch(); }, 20_000);
    return () => clearInterval(h);
  }, [loaded, decided, refetch]);

  const bg = <Radial cx={0.5} cy={0.25} rx={1.2} ry={0.6} stops={[['#3d171a', 0], [BG, 0.75], [BG, 1]]} />;
  const close = <IconBtn icon="x" label={t('Yopish')} onPress={() => router.navigate('/mail')} />;

  if (!L) {
    return (
      <View style={{ flex: 1, backgroundColor: BG }}>
        {bg}
        <Header back={false} right={close} />
        {q.isLoading ? (
          <View style={{ alignItems: 'center', gap: 16, paddingTop: 20 }}>
            <Skeleton w={280} h={180} r={2} />
            <Skeleton w={200} h={26} />
            <Skeleton w={240} h={12} />
          </View>
        ) : (
          <Status error={q.error ?? new Error('Xat topilmadi')} onRetry={() => q.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
        )}
      </View>
    );
  }

  const D = L.door;
  const created = new Date(L.createdAt);
  const delivered = new Date(created.getTime() + 60_000);
  const deadline = D.deadline ? new Date(D.deadline) : null;
  const replyBy = deadline ? new Date(deadline.getTime() + 86_400_000) : null;
  const dt = D.dates[Math.min(L.dateIdx, D.dates.length - 1)];
  const ok = L.status === 'accepted';

  const track: Step[] = [
    { n: t('Muhrlandi'), t: `${dRom(created)} · ${hhmm(created)}`, st: 'done' },
    now >= delivered.getTime() || L.status !== 'sent'
      ? { n: t('Ustaga yetkazildi'), t: `${dRom(delivered)} · ${hhmm(delivered)}`, st: 'done' }
      : { n: t('Ustaga yetkazilmoqda'), t: t('bir daqiqa ichida'), st: 'now' },
    decided
      ? { n: t('Usta oʻqidi'), t: t('tanlov yakunlandi'), st: 'done' }
      : L.status === 'reading'
        ? { n: t('Usta oʻqiydi'), t: t('hozir oʻqimoqda'), st: 'now' }
        : { n: t('Usta oʻqiydi'), t: deadline ? t('tanlov {d} gacha', { d: dRom(deadline) }) : t('tanlov davom etmoqda'), st: now >= delivered.getTime() ? 'now' : 'todo' },
    decided && L.decidedAt
      ? { n: t('Javob konverti'), t: `${dRom(new Date(L.decidedAt))} · ${hhmm(new Date(L.decidedAt))} · ${L.openedAt ? t('ochilgan') : t('ochilmagan')}`, st: 'done' }
      : { n: t('Javob konverti'), t: replyBy ? t('{d} gacha', { d: dRom(replyBy) }) : t('tanlovdan soʻng'), st: 'todo' },
  ];

  const envW = Math.min(290, W - 70);
  const envH = envW * (186 / 290);
  const flapH = envW * (112 / 290);

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      {bg}
      <ScrollView contentContainerStyle={{ paddingBottom: barH + 12 }} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => { q.refetch(); }} tintColor={C.amber} />}>
        <Header back={false} right={close} />

        {/* sealed envelope */}
        <Animated.View entering={ZoomIn.duration(420)} style={{
          alignSelf: 'center', marginTop: 4, width: envW, height: envH, transform: [{ rotate: '-3deg' }],
          boxShadow: '0 30px 40px -18px rgba(0,0,0,.85)',
        }}>
          <PaperBg />
          <Flap width={envW} height={flapH} />
          <WaxSeal size={78} style={{
            position: 'absolute', top: flapH - 36, left: envW / 2 - 39,
            boxShadow: '0 5px 10px rgba(0,0,0,.45), inset 0 0 0 6px rgba(0,0,0,.15), 0 0 0 3px rgba(122,20,20,.35)',
          }} />
          <Text numberOfLines={1} style={{ position: 'absolute', left: 18, right: 18, bottom: 12, fontFamily: F.fellItalic, fontSize: 14, color: '#3a2a1c' }}>
            {t('{m}ga', { m: D.master })}
          </Text>
          {decided && (
            <View style={{ position: 'absolute', right: 14, top: 12, paddingHorizontal: 6, paddingVertical: 2, borderWidth: 1.5, borderColor: ok ? C.green : C.redSoft, transform: [{ rotate: '8deg' }] }}>
              <Text style={{ fontFamily: F.block, fontSize: 12, letterSpacing: 1.4, color: ok ? C.green : C.redSoft }}>{t('JAVOB BOR')}</Text>
            </View>
          )}
        </Animated.View>

        <Animated.View entering={FadeIn.delay(200).duration(320)} style={{ marginTop: 34, paddingHorizontal: 30, alignItems: 'center', gap: 10 }}>
          <Text style={{ fontFamily: F.monoBold, fontSize: 10, letterSpacing: 2, color: '#c9a17a' }}>
            {t('XAT №')} {letterNo(L.id)} · {dRom(created)}.{created.getFullYear()}
          </Text>
          <Text style={{ fontFamily: F.fell, fontSize: 34, lineHeight: 38, color: C.ink, textAlign: 'center' }}>
            {decided ? t('Javob keldi') : t('Xatingiz muhrlandi')}
          </Text>
          <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 22, color: '#c9b29a', textAlign: 'center' }}>
            {decided
              ? L.openedAt ? t('Konvert ochilgan — javobni qayta oʻqishingiz mumkin.') : t('Usta javob berdi — konvertni oching.')
              : replyBy
                ? t('Javob {d}gacha konvertda keladi.', { d: dm(replyBy) })
                : t('Javob tez orada konvertda keladi.')}
          </Text>
        </Animated.View>

        {/* tracking */}
        <View style={{ marginTop: 28, marginHorizontal: 40 }}>
          {track.map((s, i) => {
            const last = i === track.length - 1;
            return (
              <Animated.View key={i} entering={FadeInDown.delay(260 + i * 70).duration(260)} style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
                <View style={{ alignItems: 'center', width: 14 }}>
                  {s.st === 'now' ? <NowDot /> : (
                    <View style={{
                      width: 14, height: 14, borderRadius: 7, alignItems: 'center', justifyContent: 'center',
                      backgroundColor: s.st === 'done' ? C.amber : 'transparent', borderWidth: s.st === 'done' ? 0 : 1.5, borderColor: 'rgba(241,231,216,.25)',
                    }}>
                      {s.st === 'done' && <Icon name="check" size={9} color={C.onAmber} strokeWidth={3} />}
                    </View>
                  )}
                  {!last && <View style={{ width: 1.5, height: 30, backgroundColor: s.st === 'done' ? C.amber : 'rgba(241,231,216,.15)' }} />}
                </View>
                <View style={{ flex: 1, gap: 2, marginTop: -2 }}>
                  <Text style={{ fontFamily: F.sansMedium, fontSize: 14, color: s.st === 'todo' ? '#9c8572' : C.ink }}>{s.n}</Text>
                  <Text style={{ fontFamily: F.mono, fontSize: 11, color: '#9c8572' }}>{s.t}</Text>
                </View>
              </Animated.View>
            );
          })}
        </View>

        {/* details: chosen date + the letter itself */}
        <View style={{ marginTop: 26, marginHorizontal: 22, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(228,182,115,.22)', backgroundColor: 'rgba(20,8,9,.6)' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(241,231,216,.06)' }}>
            <Icon name="calendar-plus" size={16} color={C.amber} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text numberOfLines={1} style={{ fontFamily: F.sansMedium, fontSize: 14, color: C.ink }}>{D.title}</Text>
              <Text style={{ fontFamily: F.mono, fontSize: 11, color: '#9c8572' }}>
                {dt ? `${t(dt.w)}, ${+dt.d}-${dt.m.toLowerCase()}` : D.dateLabel} · {D.startTime}
              </Text>
            </View>
            <Press onPress={() => router.push(`/exp/${D.id}`)} hitSlop={8}>
              <Text style={{ fontFamily: F.sansMedium, fontSize: 12, color: C.amber }}>{t('Eshik')}</Text>
            </Press>
          </View>
          <Press onPress={() => setShowBody((v) => !v)} scale={0.99} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
            <Icon name="file-text" size={16} color={C.amber} />
            <Text style={{ flex: 1, fontFamily: F.sansMedium, fontSize: 14, color: C.ink }}>{showBody ? t('Xatni yashirish') : t('Xatimni oʻqish')}</Text>
            <View style={{ transform: [{ rotate: showBody ? '180deg' : '0deg' }] }}><Icon name="chevron-down" size={16} color={C.dim} /></View>
          </Press>
          {showBody && (
            <Animated.View entering={FadeIn.duration(220)} style={{ margin: 10, marginTop: 0, padding: 18, overflow: 'hidden' }}>
              <Linear stops={[[C.paper, 0], ['#eadbc0', 1]]} />
              <Text style={{ fontFamily: F.fellItalic, fontSize: 17, color: C.paperInk, marginBottom: 6 }}>{t('Hurmatli {m},', { m: D.master })}</Text>
              <Text selectable style={{ fontFamily: F.fell, fontSize: 15, lineHeight: 23, color: C.paperInk }}>{L.body}</Text>
            </Animated.View>
          )}
        </View>
      </ScrollView>

      <BottomBar bg={BG} onHeight={setBarH} style={{ gap: 12 }}>
        {decided ? (
          <Btn kind="red" label={L.openedAt ? t('JAVOBNI KOʻRISH') : t('JAVOBNI OCHISH')} textStyle={{ letterSpacing: 2.4 }}
            onPress={() => router.push(L.openedAt ? `/verdict/${L.id}` : `/reply/${L.id}`)} />
        ) : (
          <Btn kind="outline" label={t('POCHTAGA')} icon="mail" textStyle={{ letterSpacing: 2.4 }} onPress={() => router.navigate('/mail')} />
        )}
        <Press onPress={() => router.navigate('/catalog')} hitSlop={8} style={{ alignSelf: 'center' }}>
          <Text style={{ textAlign: 'center', fontFamily: F.sansMedium, fontSize: 13, color: C.amber }}>{t('Boshqa eshiklarni koʻrish')}</Text>
        </Press>
      </BottomBar>
    </View>
  );
}
