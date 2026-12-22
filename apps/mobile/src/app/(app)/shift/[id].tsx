import { useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useStill } from '@/lib/motion';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { Btn, IconBtn, Skeleton, Status, Tap } from '@/components/v3';
import { bigWord, earned, phaseOf, shiftWindow, split, useNow, cityName } from '@/components/v3/work/helpers';
import { Fill, ShiftRing } from '@/components/v3/work/parts';
import { useShift } from '@/components/v3/work/shiftStore';
import { dayText } from '@/components/v3/auth/words';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { clock, fmt } from '@/lib/format';
import { useTicket } from '@/lib/queries';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/ticket'));
const NONE: number[] = [];

/** Smena — the live working day: clock, earnings so far, and the master's plan as a checklist. */
export default function LiveShift() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const ticket = useTicket(id);
  const now = useNow(1000);
  const done = useShift((s) => s.done[id] ?? NONE);
  const toggle = useShift((s) => s.toggle);
  const tk = ticket.data;
  const d = tk?.door;
  const w = d ? shiftWindow(d, tk, new Date(now)) : null;

  if (!tk || !d || !w || tk.kind !== 'job' || tk.status === 'cancelled') {
    return (
      <View style={{ flex: 1 }}>
        <StatusBar style="light" />
        <Fill color={P.mocha3} />
        <View style={{ paddingTop: ins.top + 8, paddingHorizontal: 22 }}>
          <IconBtn icon="chevron-down" tone="glass" onPress={goBack} label={t('Yopish')} />
        </View>
        {ticket.isLoading ? (
          <View style={{ alignItems: 'center', gap: 26, padding: 22, paddingTop: 60 }}>
            <Skeleton w={200} h={200} r={100} style={{ backgroundColor: 'rgba(247,242,234,.1)' }} />
            <Skeleton h={90} r={26} style={{ backgroundColor: 'rgba(247,242,234,.1)' }} />
            <Skeleton h={210} r={26} style={{ backgroundColor: 'rgba(247,242,234,.1)' }} />
          </View>
        ) : (
          <View style={{ margin: 22, marginTop: 60, borderRadius: 26, backgroundColor: P.bone, paddingVertical: 12 }}>
            <Status
              error={ticket.error ?? new Error(tk ? (tk.status === 'cancelled' ? 'Bu bron bekor qilingan' : 'Bu chipta uchun jonli smena yoʻq') : 'Chipta topilmadi')}
              onRetry={ticket.error ? () => ticket.refetch() : undefined}
            />
            {!ticket.error && <Btn label={t('Chiptalarga qaytish')} onPress={() => router.navigate('/ticket')} style={{ marginHorizontal: 16, marginBottom: 8 }} />}
          </View>
        )}
      </View>
    );
  }

  const phase = tk.status === 'used' ? 'after' : phaseOf(w, now);
  const len = (+w.end - +w.start) / 1000;
  const sec = phase === 'after' ? len : Math.max(0, (now - +w.start) / 1000);
  const k = sec / len;
  const left = split(phase === 'before' ? +w.start - now : +w.end - now);
  const money = earned(sec, d.amount, len);
  const n = d.plan.filter((_, i) => done.includes(i)).length;
  const allDone = n === d.plan.length;
  const cur = d.plan.findIndex((_, i) => !done.includes(i));
  const toWage = () => router.push(tk.bookingId ? `/wage/${tk.bookingId}` : `/jticket/${tk.id}`);
  const dur = (x: ReturnType<typeof split>) =>
    [x.d ? t('{n} kun', { n: x.d }) : '', x.h ? t('{n} s', { n: x.h }) : '', !x.d ? t('{n} d', { n: x.m }) : ''].filter(Boolean).join(' ');

  return (
    <View style={{ flex: 1 }}>
      <StatusBar style="light" />
      <Fill color={P.mocha3} />
      <View style={{ paddingTop: ins.top + 8, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <IconBtn icon="chevron-down" tone="glass" onPress={goBack} label={t('Yopish')} />
        <View style={{ flexShrink: 1, height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: 'rgba(247,242,234,.1)', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pulse on={phase === 'live'} />
          <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: TF.bodyBold, fontSize: 12, letterSpacing: 0.2, color: P.onDark }}>
            {phase === 'live' ? t('JONLI SMENA') : phase === 'before' ? t('SMENA KUTILMOQDA') : t('SMENA TUGADI')}
          </Text>
        </View>
        <Tap onPress={() => router.push('/chat')} label={t('Kotibiyatdan yordam')} style={{ height: 44, paddingHorizontal: 13, borderRadius: 22, borderWidth: 1.5, borderColor: 'rgba(231,203,169,.45)', flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <Icon name="life-buoy" size={16} color={P.latte} />
          <Text style={{ fontFamily: TF.bodyBold, fontSize: 13, color: P.latte }}>SOS</Text>
        </Tap>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 18, paddingBottom: 28 + ins.bottom, gap: 14 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header" style={{ fontFamily: TF.display, fontSize: 26, lineHeight: 32, letterSpacing: -0.9, color: P.onDark }}>
              {bigWord(d)} <Text style={{ fontFamily: TF.displayMed, fontSize: 21.5, letterSpacing: 0, color: P.latte }}>· {cityName(d.city)}</Text>
            </Text>
            <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 13, color: P.onDark3 }}>{t('{m} yonida', { m: d.master })}</Text>
          </View>
          <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: P.onDark2, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 14, overflow: 'hidden', backgroundColor: 'rgba(247,242,234,.1)' }}>{d.startTime}–{d.endTime}</Text>
        </View>

        <View style={{ alignItems: 'center', gap: 12 }}>
          <ShiftRing k={k}>
            <Text style={{ fontFamily: TF.bodyBold, fontSize: 11, letterSpacing: 0.2, color: P.onDark3 }}>
              {phase === 'before' ? t('BOSHLANISHIGACHA') : `${t('SMENA')} · ${Math.floor(k * 100)}%`}
            </Text>
            <Text style={{ fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: phase === 'before' && left.d ? 24 : 34, lineHeight: 44, letterSpacing: -1, color: P.onDark }}>
              {phase === 'before' ? (left.d ? dur(left) : clock((+w.start - now) / 1000)) : clock(sec)}
            </Text>
            <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.latte, textAlign: 'center' }}>
              {phase === 'live' ? t('{time} qoldi', { time: dur(left) }) : phase === 'before' ? dayText(tk.dateLabel || d.dateLabel, t) : t('kun yakunlandi')}
            </Text>
            {phase !== 'after' && (
              <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.onDark3 }}>{phase === 'live' ? t('{time} gacha', { time: d.endTime }) : t('{time} da', { time: tk.time || d.startTime })}</Text>
            )}
          </ShiftRing>
          <View style={{ alignItems: 'center', gap: 2 }}>
            <Text style={{ fontFamily: TF.display, fontSize: 30, lineHeight: 36, letterSpacing: -1, color: P.latte }}>+{fmt(money)} {t('soʻm')}</Text>
            <Text style={{ fontFamily: TF.body, fontSize: 13, color: P.onDark3 }}>
              {phase === 'after' ? t('smena haqi · bonus va 5% keyin hisoblanadi') : t('hozircha · {n} dan', { n: fmt(d.amount) })}
            </Text>
          </View>
        </View>

        {allDone || phase === 'after' ? (
          <Animated.View key="end" entering={FadeInDown.duration(260)}>
            <Tap onPress={toWage} label={t('Maoshni koʻrish')} style={{ borderRadius: 26, backgroundColor: P.latte, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ fontFamily: TF.display, fontSize: 19, letterSpacing: -0.5, color: P.ink }}>{allDone ? t('Hammasi bajarildi') : t('Smena vaqti tugadi')}</Text>
                <Text style={{ fontFamily: TF.body, fontSize: 13, lineHeight: 18, color: P.walnut }}>{tk.status === 'used' ? t('Usta tasdiqladi — maoshni koʻring') : t('Usta tasdiqlagach, maosh kartaga tushadi')}</Text>
              </View>
              <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: P.ink, alignItems: 'center', justifyContent: 'center' }}><Icon name="arrow-right" size={20} color={P.latte} /></View>
            </Tap>
          </Animated.View>
        ) : cur >= 0 && (
          <Animated.View key={cur} entering={FadeInDown.duration(260)} style={{ borderRadius: 26, backgroundColor: P.bone, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ fontFamily: TF.bodyBold, fontSize: 11, letterSpacing: 0.2, color: P.coffee }}>{phase === 'before' ? t('BIRINCHI VAZIFA · {time} DAN', { time: d.plan[cur].t }) : t('HOZIRGI VAZIFA · {time} DAN', { time: d.plan[cur].t })}</Text>
              <Text style={{ fontFamily: TF.display, fontSize: 19, lineHeight: 24, letterSpacing: -0.5, color: P.ink }}>{d.plan[cur].n}</Text>
            </View>
            {phase === 'live' && (
              <Tap onPress={() => toggle(id, cur)} label={t('Bajarildi: {n}', { n: d.plan[cur].n })} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: P.ink, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="check" size={20} color={P.latte} />
              </Tap>
            )}
          </Animated.View>
        )}

        <View style={{ borderRadius: 26, backgroundColor: 'rgba(247,242,234,.07)', paddingHorizontal: 18, paddingTop: 16, paddingBottom: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <Text style={{ fontFamily: TF.bodyBold, fontSize: 11, letterSpacing: 0.2, color: P.onDark3 }}>{t('SMENA VAZIFALARI')}</Text>
            <Text style={{ fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: 12, color: P.latte }}>{n} / {d.plan.length}</Text>
          </View>
          {d.plan.map((p, i) => {
            const ok = done.includes(i);
            const isCur = i === cur && phase === 'live';
            const row = (
              <View style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(247,242,234,.09)', paddingVertical: 8 }}>
                <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: ok ? P.latte : 'transparent', borderWidth: ok ? 0 : 1.5, borderColor: isCur ? P.latte : 'rgba(247,242,234,.3)' }}>
                  {ok && <Icon name="check" size={13} color={P.ink} strokeWidth={2.6} />}
                </View>
                <Text style={{ flex: 1, fontFamily: isCur ? TF.bodySemi : TF.body, fontSize: 14, lineHeight: 19, color: ok ? P.onDark3 : P.onDark, textDecorationLine: ok ? 'line-through' : 'none' }}>{p.n}</Text>
                {isCur && <Text style={{ fontFamily: TF.bodyBold, fontSize: 11, color: P.ink, backgroundColor: P.latte, borderRadius: 10, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 3 }}>{t('hozir')}</Text>}
                <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: P.onDark3 }}>{p.t}</Text>
              </View>
            );
            return phase === 'live'
              ? <Tap key={i} onPress={() => toggle(id, i)} role="checkbox" selected={ok} label={p.n} scale={0.99}>{row}</Tap>
              : <View key={i}>{row}</View>;
          })}
        </View>
        <Text style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 17, textAlign: 'center', color: P.onDark3 }}>
          {phase === 'before' ? t('Belgilash smena boshlangach ochiladi.') : t('Belgilar faqat shu telefonda saqlanadi — ishni usta tasdiqlaydi.')}
        </Text>
      </ScrollView>
    </View>
  );
}

function Pulse({ on }: { on: boolean }) {
  const reduce = useStill();
  const o = useSharedValue(1);
  useEffect(() => { o.set(on && !reduce ? withRepeat(withTiming(0.25, { duration: 900 }), -1, true) : 1); }, [on, reduce, o]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: on ? '#E59A63' : P.onDark3 }, st]} />;
}
