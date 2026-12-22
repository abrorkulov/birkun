import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInDown, FadeOutDown, ZoomIn } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G as SvgG, Path, Text as SvgText } from 'react-native-svg';
import { Icon } from '@/components/Icon';
import { IconBtn, Segmented, Status, Tap } from '@/components/v3';
import { Count, Grad, Heart, PAD, Ring, doorWords, pricePin, priceShort } from '@/components/v3/discover/parts';
import { useDiscover, useFilterTotal } from '@/components/v3/discover/store';
import { VB, isLocal, pins, zoneOf } from '@/components/v3/discover/geo';
import { useT } from '@/i18n';
import { useFrame } from '@/lib/frame';
import type { Door } from '@/lib/types';
import { P, TF } from '@/theme/v3';

/** Xarita — the filtered doors on a drawn map of Tashkent; doors in other cities wait in a chip. */
export default function MapScreen() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { width: W, height: H } = useFrame();
  const { doors, list, days } = useDiscover();
  const nFilters = useFilterTotal();
  const [sel, setSel] = useState<string | null>(null);

  const ps = useMemo(() => pins(list), [list]);
  const away = useMemo(() => list.filter((d) => !isLocal(d)), [list]);
  const week = useMemo(() => {
    const last = days[days.length - 1].iso;
    return list.filter((d) => d.dates.some((x) => x.iso >= days[0].iso && x.iso <= last)).length;
  }, [list, days]);
  const picked = list.find((d) => d.id === sel);

  // the drawing is 390 × 844; cover the screen and keep pins on the same scale
  const s = Math.max(W / VB.w, H / VB.h);
  const ox = (W - VB.w * s) / 2;
  const oy = (H - VB.h * s) / 2;
  const awayNames = [...new Set(away.map((d) => zoneOf(d)))];
  const nextAway = () => {
    const i = away.findIndex((d) => d.id === sel);
    setSel(away[(i + 1) % away.length].id);
  };

  return (
    <View style={{ flex: 1, backgroundColor: P.linen }}>
      <Pressable onPress={() => setSel(null)} style={{ position: 'absolute', left: 0, top: 0, width: W, height: H }} accessible={false}>
        <Svg width={W} height={H} viewBox={`0 0 ${VB.w} ${VB.h}`} preserveAspectRatio="xMidYMid slice">
          <Town />
        </Svg>
      </Pressable>

      {ps.map((p) => {
        const on = p.d.id === sel;
        const dark = p.d.type === 'premium';
        return (
          <Animated.View key={p.d.id} entering={ZoomIn.duration(220)} style={{ position: 'absolute', left: ox + p.x * s, top: oy + p.y * s, transform: [{ translateX: '-50%' }, { translateY: '-100%' }], zIndex: on ? 3 : 1 }}>
            <Tap onPress={() => setSel(on ? null : p.d.id)} label={`${p.d.prof}, ${p.zone}, ${priceShort(p.d, t)}`} selected={on} scale={0.92} style={{ alignItems: 'center' }}>
              <View style={{ height: on ? 38 : 32, paddingHorizontal: on ? 14 : 11, borderRadius: 19, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: on ? P.terra : dark ? P.ink : P.latte, borderWidth: 2, borderColor: P.white, boxShadow: '0 6px 14px rgba(46,33,26,.22)' }}>
                {on && <Icon name={dark ? 'sparkles' : 'banknote'} size={13} color={P.white} />}
                <Text style={{ fontFamily: TF.bodyBold, fontSize: on ? 13.5 : 12, color: dark || on ? P.white : P.ink }}>{pricePin(p.d, t)}</Text>
              </View>
              <View style={{ width: 2, height: 7, backgroundColor: P.white }} />
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: on ? P.terra : dark ? P.ink : P.coffee, borderWidth: 1.5, borderColor: P.white, marginTop: -1 }} />
            </Tap>
          </Animated.View>
        );
      })}

      {/* top controls */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: ins.top + 8, paddingHorizontal: PAD, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <IconBtn icon="arrow-left" label={t('Orqaga')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/catalog'))} />
          <Tap onPress={() => router.push('/results')} label={t('Qidiruv')} scale={0.98}
            style={{ flex: 1, height: 52, borderRadius: 26, backgroundColor: P.white, boxShadow: '0 8px 20px rgba(46,33,26,.12)', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 }}>
            <Icon name="search" size={17} color={P.ink} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 14.5, color: P.ink }}>{t('Toshkent')}</Text>
              <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 11.5, color: P.meta }}>
                {doors.data ? t('{n} eshik · {m} tasi shu hafta', { n: ps.length, m: week }) : t('Yuklanmoqda…')}
              </Text>
            </View>
          </Tap>
          <View>
            <IconBtn icon="sliders-horizontal" tone="dark" label={t('Filtr')} onPress={() => router.push('/filters')} />
            <Count n={nFilters} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Segmented compact items={[t('Roʻyxat'), t('Xarita')]} value={1} onChange={() => (router.canGoBack() ? router.back() : router.replace('/catalog'))}
            style={{ backgroundColor: P.white }} />
          <View style={{ flexDirection: 'row', gap: 8, height: 34, paddingHorizontal: 10, borderRadius: 17, flexShrink: 1, backgroundColor: 'rgba(255,255,255,.86)', alignItems: 'center' }}>
            <Legend color={P.ink} label={t('Premium')} />
            <Legend color={P.latte} label={t('Ish kunlari')} />
          </View>
        </View>
        {away.length > 0 && (
          <Tap onPress={nextAway} label={t('Boshqa shaharlar')} scale={0.97}
            style={{ alignSelf: 'flex-start', height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: P.ink, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="map-pin" size={13} color={P.latte} />
            <Text style={{ fontFamily: TF.bodySemi, fontSize: 12.5, color: P.onDark }}>
              {awayNames.slice(0, 2).join(', ')}{awayNames.length > 2 ? ` · ${t('yana {n}', { n: awayNames.length - 2 })}` : ''}
            </Text>
            <Text style={{ fontFamily: TF.mono, fontSize: 11, color: P.onDark3 }}>{away.length}</Text>
          </Tap>
        )}
      </View>

      {doors.error && !doors.data && (
        <View style={{ position: 'absolute', left: PAD, right: PAD, top: H / 2 - 60, borderRadius: 24, backgroundColor: P.white }}>
          <Status error={doors.error} onRetry={() => doors.refetch()} />
        </View>
      )}
      {doors.data && !list.length && (
        <Animated.View entering={FadeIn} style={{ position: 'absolute', left: PAD, right: PAD, bottom: ins.bottom + 24, borderRadius: 24, backgroundColor: P.white, padding: 18, gap: 6 }}>
          <Text style={{ fontFamily: TF.display, fontSize: 20, color: P.ink }}>{t('Bu filtrda eshik yoʻq')}</Text>
          <Text style={{ fontFamily: TF.body, fontSize: 13, color: P.ink2 }}>{t('Filtrlarni kengaytirib koʻring')}</Text>
        </Animated.View>
      )}

      {picked && <Picked key={picked.id} d={picked} bottom={ins.bottom + 20} />}
    </View>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color, borderWidth: 1, borderColor: P.white }} />
      <Text style={{ fontFamily: TF.bodyMed, fontSize: 11.5, color: P.ink }}>{label}</Text>
    </View>
  );
}

function Picked({ d, bottom }: { d: Door; bottom: number }) {
  const t = useT();
  const w = doorWords(d, t);
  const dark = d.type === 'premium';
  return (
    <Animated.View entering={FadeInDown.duration(240)} exiting={FadeOutDown.duration(160)} style={{ position: 'absolute', left: PAD, right: PAD, bottom }}>
      <Tap onPress={() => router.push(w.href)} label={`${w.big} ${w.small}`} scale={0.985}
        style={{ borderRadius: 28, backgroundColor: P.white, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12, boxShadow: '0 18px 36px -12px rgba(46,33,26,.35)' }}>
        <Grad dark={dark} style={{ width: 78, height: 88, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}>
          <Ring d={d} size={44} stroke={4.5} />
        </Grad>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ fontFamily: TF.bodyBold, fontSize: 10, letterSpacing: 0.8, color: P.meta }}>{zoneOf(d).toUpperCase()}</Text>
          <Text numberOfLines={1}>
            <Text style={{ fontFamily: TF.displaySemi, fontSize: 18, color: P.ink }}>{w.big}</Text>
            <Text style={{ fontFamily: TF.accent, fontSize: 15, color: P.coffee }}>{' '}{w.small}</Text>
          </Text>
          <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.ink2 }}>{d.dateLabel} · {d.startTime}–{d.endTime}</Text>
          <Text style={{ fontFamily: TF.displaySemi, fontSize: 16, color: P.ink, marginTop: 2 }}>{priceShort(d, t)}</Text>
        </View>
        <View style={{ alignItems: 'center', gap: 10 }}>
          <View style={{ width: 36, height: 36 }} />
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: P.ink, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="arrow-up-right" size={17} color={P.onDark} />
          </View>
        </View>
      </Tap>
      <Heart doorId={d.id} size={36} style={{ position: 'absolute', right: 14, top: 13 }} />
    </Animated.View>
  );
}

/** A quiet sketch of the city: the canals, the ring road, a few radials, parks and district names. */
function Town() {
  const road = P.white;
  const label = { fontFamily: TF.bodySemi, fontSize: 9.5, letterSpacing: 1.2 } as const;
  return (
    <SvgG>
      <Path d="M0 0H390V844H0Z" fill={P.linen} />
      {/* blocks */}
      {Array.from({ length: 18 }, (_, r) => Array.from({ length: 9 }, (_, c) => (
        <Path key={`${r}-${c}`} d={`M${c * 46 + 6} ${r * 50 + 8}h36v38h-36z`} fill="rgba(255,255,255,.28)" />
      )))}
      {/* parks */}
      <Ellipse cx={150} cy={300} rx={34} ry={22} fill="rgba(167,139,98,.22)" />
      <Ellipse cx={300} cy={420} rx={26} ry={36} fill="rgba(167,139,98,.22)" />
      <Ellipse cx={110} cy={690} rx={40} ry={26} fill="rgba(167,139,98,.22)" />
      {/* canals */}
      <Path d="M-10 180 C 80 230, 120 300, 150 380 S 200 560, 260 640 S 360 760, 400 790" stroke="rgba(120,150,170,.45)" strokeWidth={10} fill="none" strokeLinecap="round" />
      <Path d="M60 -10 C 70 120, 40 240, 90 360 S 60 600, 30 860" stroke="rgba(120,150,170,.32)" strokeWidth={6} fill="none" strokeLinecap="round" />
      {/* ring road and radials */}
      <Ellipse cx={195} cy={440} rx={170} ry={250} stroke={road} strokeWidth={7} fill="none" />
      <Ellipse cx={195} cy={430} rx={86} ry={120} stroke={road} strokeWidth={5} fill="none" />
      {[[195, 0, 195, 844], [0, 440, 390, 440], [20, 150, 370, 740], [370, 150, 20, 740]].map(([a, b, c, e], i) => (
        <Path key={i} d={`M${a} ${b}L${c} ${e}`} stroke={road} strokeWidth={4} />
      ))}
      <Circle cx={195} cy={430} r={9} fill={P.white} stroke="rgba(46,33,26,.18)" strokeWidth={1.5} />
      {/* district names */}
      {[['YUNUSOBOD', 262, 236], ['CHILONZOR', 70, 600], ['SERGELI', 178, 720], ['MIROBOD', 250, 500], ['CHORSU', 60, 394], ['MIRZO ULUGʻBEK', 300, 312], ['MARKAZ', 196, 410]].map(([n, x, y]) => (
        <SvgText key={n as string} x={x as number} y={y as number} textAnchor="middle" fill="rgba(46,33,26,.32)" {...label}>{n as string}</SvgText>
      ))}
    </SvgG>
  );
}
