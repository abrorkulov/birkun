import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Door } from '@/components/Door';
import { Linear, LightCone } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { MiniEnvelope } from '@/components/Paper';
import { Status, tap } from '@/components/ui';
import { AMBER, C, F, GREEN, T } from '@/theme';
import { useT } from '@/i18n';
import { clock, fmt, greeting, mln, todayKicker } from '@/lib/format';
import { useDoors, useLetters, useMe, useTickets, unopened } from '@/lib/queries';
import { useUI } from '@/store/ui';
import { useFrame } from '@/lib/frame';

const DOOR_H = 210;
const PAD = 22;
const GAP = 8;

/** Seconds left until an ISO deadline, ticking every second. */
function useCountdown(iso: string | null | undefined) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return iso ? Math.max(0, (new Date(iso).getTime() - now) / 1000) : 0;
}

/** Screen 10 · "Bugun" — design-ref/screens.html L77 */
export default function Home() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { width: W } = useFrame();
  const { homeMode: mode, homeIdx, setHome } = useUI();
  const prem = mode === 'premium';
  const theme = prem ? AMBER : GREEN;

  const me = useMe();
  const doors = useDoors({ type: mode });
  const letters = useLetters();
  const tickets = useTickets();

  const items = doors.data ?? [];
  const hi = Math.min(homeIdx, Math.max(0, items.length - 1));
  const it = items[hi];
  const left = useCountdown(prem ? it?.deadline : null);

  const n = Math.max(items.length, 1);
  const doorW = (W - PAD * 2 - GAP * (n - 1)) / n;
  const [floorY, setFloorY] = useState(0);

  const envelope = unopened(letters.data);
  const activeTicket = useMemo(() => (tickets.data ?? []).find((x) => x.status === 'active'), [tickets.data]);

  const F0 = it && (prem
    ? {
      kick: `PREMIUM · ${it.prof} · ${it.letters} XAT`, kc: C.amber, meta: `${it.master} · ${it.dateLabel} · ${mln(it.amount)}`,
      icon: 'hourglass', lText: clock(left), lc: C.amberSoft, ring: 'rgba(228,182,115,.4)',
      cta: t('TAQILLATISH'), ctaBg: C.amber, ctaInk: C.onAmber, go: () => router.push(`/exp/${it.id}`),
    }
    : {
      kick: `ISH KUNI · ${it.prof} · ${it.free} OʻRIN`, kc: C.greenSoft, meta: `${it.master} · ${it.dateLabel} · +${fmt(it.amount)} soʻm`,
      icon: 'users', lText: t('{a} / {b} boʻsh', { a: it.free, b: it.total }), lc: C.greenPale, ring: 'rgba(108,192,147,.45)',
      cta: t('YOZILISH'), ctaBg: C.green, ctaInk: C.onGreen, go: () => router.push(`/job/${it.id}`),
    });

  const name = me.data?.name || '';

  return (
    <View style={{ flex: 1, backgroundColor: '#0f0b09' }}>
      {/* room: wall above the floor line, floor below (prototype: 53.9% / 54%) */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: floorY || '54%' }}>
        <Linear stops={[['#0c0a09', 0], ['#15100c', 1]]} />
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, top: floorY || '54%', bottom: 0 }}>
        <Linear stops={[['#090706', 0], ['#0f0b09', 1]]} />
      </View>

      <ScrollView contentContainerStyle={{ paddingTop: ins.top + 8, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* header */}
        <View style={{ paddingHorizontal: PAD, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={[T.kicker, { letterSpacing: 2 }]}>{todayKicker()}</Text>
            <Text style={{ fontFamily: F.serif, fontSize: 28, lineHeight: 30, color: C.ink }} numberOfLines={1}>
              {t(greeting())}{name ? `, ${name}` : ''}
            </Text>
          </View>
          <Pressable onPress={() => { tap(); router.navigate('/mail'); }}
            style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line16 }}>
            <Icon name="bell" size={18} />
            {!!envelope && <View style={{ position: 'absolute', top: 9, right: 10, width: 7, height: 7, borderRadius: 4, backgroundColor: C.wax }} />}
          </Pressable>
        </View>

        {/* mode switch */}
        <View style={{ marginTop: 14, marginHorizontal: PAD, flexDirection: 'row', borderWidth: 1, borderColor: prem ? 'rgba(228,182,115,.3)' : 'rgba(108,192,147,.35)' }}>
          {(['premium', 'job'] as const).map((k) => {
            const on = mode === k, gr = k === 'job';
            return (
              <Pressable key={k} onPress={() => { tap(); setHome({ homeMode: k, homeIdx: 0 }); }}
                style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: on ? (gr ? C.green : C.amber) : 'transparent' }}>
                <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.1, color: on ? (gr ? C.onGreen : C.onAmber) : (gr ? C.greenSoft : C.amber) }}>
                  {t(gr ? 'ISH KUNI' : 'PREMIUM')}
                </Text>
                <Text style={{ fontFamily: F.sans, fontSize: 10, color: on ? (gr ? C.onGreen : C.onAmber) : C.muted }}>
                  {t(gr ? 'sizga toʻlanadi' : 'siz toʻlaysiz')}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* doors */}
        <View
          style={{ marginTop: 20, paddingHorizontal: PAD, flexDirection: 'row', gap: GAP, minHeight: DOOR_H + 27 }}
          onLayout={(e) => setFloorY(e.nativeEvent.layout.y + e.nativeEvent.layout.height + ins.top + 8 + 10)}
        >
          {doors.isLoading || doors.error ? (
            <Status loading={doors.isLoading} error={doors.error} onRetry={() => doors.refetch()} style={{ flex: 1 }} />
          ) : items.map((d, i) => (
            <Door
              key={d.id}
              open={i === hi}
              theme={theme}
              width={doorW}
              height={DOOR_H}
              radius={prem ? 40 : 0}
              roman={d.roman}
              knobTop={118}
              onPress={() => { tap(); setHome({ homeIdx: i }); }}
            />
          ))}
          {!!it && (
            <LightCone
              width={250}
              height={150}
              topL={22}
              topR={22 + doorW}
              color={prem ? 'rgba(255,214,150,.5)' : 'rgba(150,230,180,.32)'}
              style={{ left: hi * (doorW + GAP), top: DOOR_H + 27 + 10 }}
            />
          )}
        </View>

        {/* focused door */}
        {F0 && (<>
          <View style={{ paddingTop: 26, paddingHorizontal: PAD, gap: 7 }}>
            <Text style={[T.kicker, { color: F0.kc, letterSpacing: 2 }]} numberOfLines={1}>{F0.kick}</Text>
            <Text style={{ fontFamily: F.serif, fontSize: 28, lineHeight: 30, color: C.ink }}>{it.title}</Text>
            <Text style={{ fontFamily: F.sans, fontSize: 13, color: C.muted }}>{F0.meta}</Text>
          </View>
          <View style={{ marginTop: 16, marginHorizontal: PAD, flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1, height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderWidth: 1, borderColor: F0.ring }}>
              <Icon name={F0.icon} size={15} color={F0.kc} />
              <Text style={{ fontFamily: F.serif, fontSize: 20, color: F0.lc, fontVariant: ['tabular-nums'] }}>{F0.lText}</Text>
            </View>
            <Pressable onPress={() => { tap(); F0.go(); }}
              style={({ pressed }) => ({ flex: 1.3, height: 52, alignItems: 'center', justifyContent: 'center', backgroundColor: F0.ctaBg, opacity: pressed ? 0.85 : 1 })}>
              <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 2.2, color: F0.ctaInk }}>{F0.cta}</Text>
            </Pressable>
          </View>
        </>)}

        {/* new verdict envelope */}
        {envelope && (
          <Pressable onPress={() => { tap(); router.push(`/reply/${envelope.id}`); }}
            style={{ marginTop: 14, marginHorizontal: PAD, height: 62, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, overflow: 'hidden' }}>
            <Linear angle={170} stops={[[C.paper, 0], [C.paper2, 1]]} />
            <MiniEnvelope />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ fontFamily: F.fellItalic, fontSize: 16, color: C.paperInk }}>{t('{m}dan javob', { m: envelope.door.masterShort })}</Text>
              <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.1, color: C.red }}>{t('YANGI · OCHILMAGAN')}</Text>
            </View>
            <Icon name="chevron-right" size={18} color={C.paperInk} />
          </Pressable>
        )}

        {/* active ticket */}
        {!envelope && activeTicket && (
          <Pressable onPress={() => { tap(); router.push(activeTicket.kind === 'premium' ? `/pticket/${activeTicket.id}` : `/jticket/${activeTicket.id}`); }}
            style={{ marginTop: 14, marginHorizontal: PAD, height: 62, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, backgroundColor: C.ticket, borderRadius: 4 }}>
            <Icon name="ticket" size={22} color={C.green} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text numberOfLines={1} style={{ fontFamily: F.sansBold, fontSize: 14, color: C.ticketInk }}>{t('Chipta')}: {activeTicket.door.title}</Text>
              <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.1, color: C.green }}>
                {activeTicket.dateLabel.toUpperCase()} · {activeTicket.time}
              </Text>
            </View>
            <Icon name="chevron-right" size={18} color={C.ticketInk} />
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}
