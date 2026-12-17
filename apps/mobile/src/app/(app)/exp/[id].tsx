import { Fragment } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linear } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Dashed } from '@/components/Ticket';
import { PhotoSlot, Status, tap } from '@/components/ui';
import { C, F, T } from '@/theme';
import { useT } from '@/i18n';
import { fmt, initials } from '@/lib/format';
import { useDoor, useLetters } from '@/lib/queries';
import { useUI } from '@/store/ui';

/** Screen 40 · Premium door detail — design-ref/screens.html L160 */
export default function ExpDetail() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const ins = useSafeAreaInsets();
  const say = useUI((s) => s.say);
  const door = useDoor(id);
  const letters = useLetters();
  const S = door.data;
  const sent = (letters.data ?? []).find((l) => l.doorId === id);

  if (!S) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top, justifyContent: 'center' }}>
        <Status loading={door.isLoading} error={door.error} onRetry={() => door.refetch()} />
      </View>
    );
  }

  const n = Math.max(1, S.letters);
  const stats = [
    [String(S.letters), t('XAT')],
    ['1', t('OʻRIN')],
    [(100 / n).toFixed(2).replace('.', ',') + '%', t('IMKON')],
  ];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: ins.top + 4, paddingBottom: 96 + ins.bottom + 16 }}
        showsVerticalScrollIndicator={false}
      >
        {/* arched hero */}
        <View style={{
          marginHorizontal: 18, height: 262, borderTopLeftRadius: 170, borderTopRightRadius: 170, overflow: 'hidden',
          backgroundColor: C.wood, boxShadow: 'inset 0 0 0 1px rgba(228,182,115,.5)',
        }}>
          <PhotoSlot uri={S.imageUrl} label={S.photoLabel} inset={7} radius={163} door={S} showLabel />
          <Linear stops={[['rgba(15,11,9,0)', 0.55], ['rgba(15,11,9,.95)', 1]]} />
          <Text style={{ position: 'absolute', top: 26, left: 0, right: 0, textAlign: 'center', fontFamily: F.roman, fontSize: 18, color: C.amberNum }}>{S.roman}</Text>
          <Pressable hitSlop={8} onPress={() => { tap(); router.canGoBack() ? router.back() : router.navigate('/home'); }}
            style={{ position: 'absolute', left: 20, bottom: 18, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(15,11,9,.7)' }}>
            <Icon name="arrow-left" size={18} />
          </Pressable>
          <Pressable hitSlop={8} onPress={() => { tap(); say(t('Saqlanganlarga qoʻshildi')); }}
            style={{ position: 'absolute', right: 20, bottom: 18, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(15,11,9,.7)' }}>
            <Icon name="bookmark" size={17} />
          </Pressable>
        </View>

        {/* title */}
        <View style={{ paddingTop: 18, paddingHorizontal: 22, gap: 8 }}>
          <Text style={[T.kicker, { letterSpacing: 2 }]}>PREMIUM · {S.prof} · {S.city}</Text>
          <Text style={{ fontFamily: F.serif, fontSize: 30, lineHeight: 31.5, color: C.ink }}>{S.title}</Text>
        </View>

        {/* master */}
        <View style={{ marginTop: 14, marginHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 22, overflow: 'hidden', backgroundColor: '#2a2019', boxShadow: `0 0 0 1px ${C.amber}`, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.romanSemi, fontSize: 14, color: C.amber }}>{initials(S.master)}</Text>
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ fontFamily: F.sansMedium, fontSize: 14, color: C.ink }}>{S.master}</Text>
            <Text style={{ fontFamily: F.sans, fontSize: 12, color: C.muted }}>{S.masterSub}</Text>
          </View>
        </View>

        {/* stats */}
        <View style={{ marginTop: 16, marginHorizontal: 22, flexDirection: 'row', backgroundColor: C.cream, borderRadius: 4 }}>
          {stats.map(([v, k], i) => (
            <Fragment key={k}>
              {i > 0 && <Dashed vertical color={C.paperDash} />}
              <View style={{ flex: 1, paddingVertical: 12, alignItems: 'center', gap: 4 }}>
                <Text style={{ fontFamily: F.block, fontSize: 24, lineHeight: 26, color: C.ticketInk }}>{v}</Text>
                <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.08, color: C.paperMuted }}>{k}</Text>
              </View>
            </Fragment>
          ))}
        </View>

        {/* day plan */}
        <View style={{ paddingTop: 20, paddingHorizontal: 22 }}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.muted, paddingBottom: 6 }}>{t('KUN REJASI')}</Text>
          {S.plan.map((p, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 14, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: 'rgba(241,231,216,.06)' }}>
              <Text style={{ width: 44, fontFamily: F.monoBold, fontSize: 12, lineHeight: 19, color: C.amber }}>{p.t}</Text>
              <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 16, lineHeight: 19.2, color: C.ink }}>{p.n}</Text>
            </View>
          ))}
        </View>

        {/* place & dress */}
        <View style={{ paddingTop: 20, paddingHorizontal: 22 }}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.muted, paddingBottom: 6 }}>{t('JOY VA KIYIM')}</Text>
          {[['map-pin', S.place], ['user', S.dress]].map(([ic, v]) => (
            <View key={ic} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: 'rgba(241,231,216,.06)' }}>
              <View style={{ width: 44 }}><Icon name={ic} size={16} color={C.amber} /></View>
              <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 14, lineHeight: 19, color: C.ink }}>{v}</Text>
            </View>
          ))}
        </View>

        {/* master's voice */}
        {!!S.quote && (
          <View style={{ marginTop: 28, marginHorizontal: 22, paddingVertical: 16, paddingHorizontal: 16, gap: 8, boxShadow: 'inset 0 0 0 1px rgba(228,182,115,.4)' }}>
            <Text style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.8, color: C.amber }}>{t('USTA SAVOLI')}</Text>
            <Text style={{ fontFamily: F.fellItalic, fontSize: 20, lineHeight: 27, color: C.ink }}>{S.quote}</Text>
            <Text style={{ fontFamily: F.mono, fontSize: 11, color: '#9c8572' }}>— {S.sign}, {t('USTA')}</Text>
          </View>
        )}
      </ScrollView>

      {/* price + CTA bar */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 96 + ins.bottom, paddingHorizontal: 22, paddingBottom: 14 + ins.bottom, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Linear stops={[['rgba(15,11,9,0)', 0], [C.bg, 0.3], [C.bg, 1]]} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ fontFamily: F.block, fontSize: 22, lineHeight: 24, letterSpacing: 0.44, color: C.ink }}>{fmt(S.amount)} {t('soʻm')}</Text>
          <Text style={{ fontFamily: F.sans, fontSize: 11, color: C.muted }}>{t('siz toʻlaysiz · faqat qabul qilinsangiz')}</Text>
        </View>
        <Pressable
          onPress={() => { tap(); router.push(sent ? `/sealed/${sent.id}` : `/dates/${S.id}`); }}
          style={({ pressed }) => ({ height: 54, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.amber, opacity: pressed ? 0.85 : 1 })}
        >
          <Text style={{ fontFamily: F.sansBold, fontSize: 12, letterSpacing: 2.16, color: C.onAmber }}>
            {sent ? t('XATNI KUZATISH') : t('SINAB KOʻRISH')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
