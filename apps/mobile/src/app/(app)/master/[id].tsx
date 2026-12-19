import { Fragment } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Header, IconBtn, Pill, Section, Skeleton } from '@/components/kit';
import { Icon } from '@/components/Icon';
import { PaperBg, WaxSeal } from '@/components/Paper';
import { BAR_SPACE, BottomBar, Glow, MasterDisc, TONE, toneOf } from '@/components/social/bits';
import { Btn, Status } from '@/components/ui';
import { C, F, R } from '@/theme';
import { useT } from '@/i18n';
import { shareText } from '@/lib/actions';
import { fmt, mln } from '@/lib/format';
import { useDoor } from '@/lib/queries';

/** Usta sahifasi — the master behind door `id`: who they are, their word, what you'll do together. */
export default function Master() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const door = useDoor(id);
  const d = door.data;

  if (!d) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <Header />
        {door.isLoading ? (
          <View style={{ alignItems: 'center', paddingTop: 30, gap: 14 }}>
            <Skeleton w={120} h={120} r={60} />
            <Skeleton w="60%" h={26} />
            <Skeleton w="40%" h={12} />
            <View style={{ alignSelf: 'stretch', paddingHorizontal: 22, paddingTop: 20 }}><Skeleton h={140} r={4} /></View>
          </View>
        ) : (
          <Status error={door.error ?? new Error('Topilmadi')} onRetry={() => door.refetch()} style={{ marginTop: 60 }} />
        )}
      </View>
    );
  }

  const prem = d.type === 'premium';
  const tone = toneOf(d.type);
  const k = TONE[tone];
  const doorRoute = prem ? `/exp/${d.id}` : `/job/${d.id}`;
  const stats: [string, string][] = prem
    ? [[fmt(d.letters), t('XAT KELDI')], [String(d.dates.length || 1), t('SANA')], ['1', t('KISHI QABUL QILINADI')]]
    : [[`${d.free}/${d.total}`, t('BOʻSH OʻRIN')], [t('{n} soat', { n: d.hours }), t('SMENA')], ['+' + Math.round(d.amount / 1000) + 'K', t('SIZGA')]];

  const share = () => shareText(
    t('BirKun · {m} — {title}', { m: d.master, title: d.title }),
    t('Havola nusxalandi'), d.master,
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: BAR_SPACE + ins.bottom }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={door.isRefetching} onRefresh={() => { door.refetch(); }} tintColor={C.amber} colors={[C.amber]} />}
      >
        <Glow tone={tone} top={0} size={420} />
        <Header kicker={prem ? t('PREMIUM USTASI') : t('ISH KUNI USTASI')} kickerColor={k.main} right={<IconBtn icon="share" onPress={share} label={t('Ulashish')} />} />

        {/* identity */}
        <View style={{ alignItems: 'center', paddingTop: 18, paddingHorizontal: 28, gap: 10 }}>
          <Animated.View entering={ZoomIn.duration(320)}>
            <MasterDisc name={d.master} size={124} tone={tone} />
            <View style={{ position: 'absolute', right: -2, bottom: 4, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg, borderWidth: 1, borderColor: k.ring }}>
              <Icon name={d.icon} size={16} color={k.main} />
            </View>
          </Animated.View>
          <Text style={{ marginTop: 6, fontFamily: F.serif, fontSize: 32, lineHeight: 35, color: C.ink, textAlign: 'center' }}>{d.master}</Text>
          <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 20, color: C.muted, textAlign: 'center' }}>{d.masterSub}</Text>
          <Pill label={`${d.prof} · ${d.city}`} color={k.main} style={{ alignSelf: 'center', marginTop: 4 }} />
        </View>

        {/* signature */}
        {!!d.sign && (
          <View style={{ alignItems: 'center', marginTop: 22, gap: 2 }}>
            <Text style={{ fontFamily: F.fellItalic, fontSize: 28, lineHeight: 34, color: k.soft, transform: [{ rotate: '-3deg' }] }}>{d.sign}</Text>
            <View style={{ width: 150, height: 1, backgroundColor: k.ring }} />
            {!!d.signSub && <Text style={{ marginTop: 4, fontFamily: F.mono, fontSize: 10, letterSpacing: 1.4, color: C.dim }}>{d.signSub}</Text>}
          </View>
        )}

        {/* stats */}
        <View style={{ marginTop: 24, marginHorizontal: 22, flexDirection: 'row', borderRadius: R.md, borderWidth: 1, borderColor: C.hair, backgroundColor: 'rgba(23,17,14,.7)' }}>
          {stats.map(([v, label], i) => (
            <Fragment key={label}>
              {i > 0 && <View style={{ width: 1, marginVertical: 12, backgroundColor: C.line }} />}
              <View style={{ flex: 1, alignItems: 'center', paddingVertical: 14, paddingHorizontal: 4, gap: 5 }}>
                <Text numberOfLines={1} style={{ fontFamily: F.block, fontSize: 24, lineHeight: 26, color: k.main }}>{v}</Text>
                <Text numberOfLines={2} style={{ fontFamily: F.monoBold, fontSize: 8.5, letterSpacing: 0.9, color: C.dim, textAlign: 'center' }}>{label}</Text>
              </View>
            </Fragment>
          ))}
        </View>

        {/* their word, on paper */}
        {!!d.quote && (
          <Animated.View entering={FadeInDown.delay(80).duration(320)} style={{ marginTop: 26, marginHorizontal: 22 }}>
            <View style={{ paddingTop: 22, paddingBottom: 26, paddingHorizontal: 22, gap: 12, overflow: 'hidden', boxShadow: '0 20px 30px -16px rgba(0,0,0,.8)', transform: [{ rotate: '-0.6deg' }] }}>
              <PaperBg />
              <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.8, color: C.paperMuted }}>
                {prem ? t('USTANING SAVOLI') : t('USTANING SOʻZI')}
              </Text>
              <Text style={{ fontFamily: F.fellItalic, fontSize: 21, lineHeight: 29, color: C.paperInk }}>{d.quote}</Text>
              <Text style={{ fontFamily: F.mono, fontSize: 11, color: C.paperMuted }}>— {d.sign || d.masterShort}</Text>
              {prem && (
                <Text style={{ paddingRight: 50, fontFamily: F.sans, fontSize: 12, lineHeight: 18, color: C.paperMuted }}>
                  {t('Xatingizda shu savolga javob bering — usta aynan shuni oʻqiydi.')}
                </Text>
              )}
              <WaxSeal size={40} label={(d.sign || d.masterShort).replace(/[^A-Za-zА-Яа-я]/g, '').slice(0, 2).toUpperCase() || 'BK'} style={{ position: 'absolute', right: 16, bottom: 14 }} />
            </View>
          </Animated.View>
        )}

        {/* what you'll do together */}
        {d.plan.length > 0 && (<>
          <Section title={t('BIRGALIKDA NIMA QILASIZ')} style={{ marginTop: 30 }} />
          <View style={{ paddingHorizontal: 22, paddingTop: 14 }}>
            {d.plan.map((p, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 14, minHeight: 46 }}>
                <View style={{ width: 28, alignItems: 'center' }}>
                  <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: k.ring, backgroundColor: k.faint }}>
                    <Text style={{ fontFamily: prem ? F.roman : F.monoBold, fontSize: 11, color: k.main }}>{prem ? ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][i] ?? i + 1 : i + 1}</Text>
                  </View>
                  {i < d.plan.length - 1 && <View style={{ flex: 1, width: 1, backgroundColor: k.ring, opacity: 0.6 }} />}
                </View>
                <View style={{ flex: 1, paddingBottom: 14, gap: 2 }}>
                  <Text style={{ fontFamily: F.monoBold, fontSize: 11, color: k.main }}>{p.t}</Text>
                  <Text style={{ fontFamily: F.serif, fontSize: 18, lineHeight: 22, color: C.ink }}>{p.n}</Text>
                </View>
              </View>
            ))}
          </View>
        </>)}

        {/* where & when */}
        <Section title={t('QAYERDA VA QACHON')} style={{ marginTop: 18 }} />
        <View style={{ marginTop: 12, marginHorizontal: 22, gap: 10 }}>
          <Line icon="map-pin" color={k.main} text={d.place} />
          <Line icon="calendar-plus" color={k.main} text={prem && d.dates.length > 1 ? t('{d} va yana {n} sana', { d: d.dateFull, n: d.dates.length - 1 }) : d.dateFull} />
          <Line icon="hourglass" color={k.main} text={`${d.startTime} — ${d.endTime}`} />
        </View>
      </ScrollView>

      <BottomBar>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text numberOfLines={1} style={{ fontFamily: F.block, fontSize: 22, lineHeight: 25, color: k.main }}>
              {prem ? mln(d.amount) : `+${fmt(d.amount)} soʻm`}
            </Text>
            <Text numberOfLines={1} style={{ fontFamily: F.sans, fontSize: 11, color: C.muted }}>{prem ? t('qabul qilinsangiz') : t('sizga · kun oxirida kartaga')}</Text>
          </View>
          <Btn kind={prem ? 'gold' : 'green'} label={t('ESHIKKA OʻTISH')} iconRight="arrow-right" onPress={() => router.push(doorRoute as never)} style={{ minWidth: 160 }} textStyle={{ letterSpacing: 1.4 }} />
        </View>
      </BottomBar>
    </View>
  );
}

function Line({ icon, text, color }: { icon: string; text: string; color: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(241,231,216,.05)' }}>
        <Icon name={icon} size={15} color={color} />
      </View>
      <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 14, lineHeight: 19, color: C.ink }}>{text}</Text>
    </View>
  );
}
