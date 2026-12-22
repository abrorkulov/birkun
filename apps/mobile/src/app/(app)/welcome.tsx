import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Skeleton, Status, Tap } from '@/components/v3';
import { Brand, Cta } from '@/components/v3/auth/kit';
import { Confetti, DeckCard } from '@/components/v3/auth/Deck';
import { flushInterests, interestsOf, rankDoors, useInterests } from '@/components/v3/auth/interests';
import { doorWords } from '@/components/v3/auth/words';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { useDoors, useMe } from '@/lib/queries';

/** Welcome after the anketa — artboard Tayyor.dc.html: three real doors picked by interests. */
export default function Welcome() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const me = useMe();
  const doors = useDoors();
  const local = useInterests((s) => s.picks);
  const [picked, setPicked] = useState<string | null>(null);
  const [pulling, setPulling] = useState(false);

  useEffect(() => { flushInterests(); }, []);

  const interests = interestsOf(me.data, local);
  // the best match sits in the middle of the fan
  const [a, b, c] = rankDoors(doors.data ?? [], interests);
  const deck = b && c ? [b, a, c] : [a, b].filter(Boolean);
  const mid = deck.length === 3 ? 1 : 0;
  const cur = deck.find((d) => d.id === picked) ?? deck[mid];
  const words = cur && doorWords(cur, t);
  const no = (me.data?.phone ?? '').replace(/\D/g, '').slice(-4) || '0000';
  const name = me.data?.name;

  const home = () => router.replace('/home');
  const go = () => {
    home(); // back from the door lands on home, not here again
    if (words) router.push(words.href);
  };
  const refresh = async () => { setPulling(true); await Promise.all([doors.refetch(), me.refetch()]); setPulling(false); };

  return (
    <View style={{ flex: 1, backgroundColor: P.bone, overflow: 'hidden' }}>
      <StatusBar style="dark" />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: ins.top + 8, paddingBottom: 12 }} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={refresh} tintColor={P.coffee} colors={[P.coffee]} />}>
        <Confetti />
        <View style={{ minHeight: 44, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Brand size={18} text="BirKun" dot={false} />
          <View style={{ height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: P.linen, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: P.coffee }} />
            <Text style={{ fontFamily: TF.mono, fontSize: 11, color: P.walnut }}>{t('AʼZO № {n}', { n: no })}</Text>
          </View>
        </View>

        <Text accessibilityRole="header" style={{ marginTop: 18, marginHorizontal: 22, fontFamily: TF.display, fontSize: 40, lineHeight: 42, letterSpacing: -1.6, color: P.ink }}>
          {t('Xush kelibsiz')}{name ? ',\n' : ''}
          {!!name && <Text style={{ fontFamily: TF.accent, letterSpacing: 0, color: P.coffee }}>{name}</Text>}
        </Text>
        {(deck.length > 0 || doors.isLoading) && (
          <Text style={{ marginTop: 12, marginHorizontal: 22, fontFamily: TF.body, fontSize: 15, lineHeight: 22, color: P.ink2 }}>
            {interests.length
              ? t('Qiziqishlaringizga qarab uchta eshik tanladik. Birini bosing — u yuqoriga chiqadi.')
              : t('Boshlash uchun uchta eshik tanladik. Birini bosing — u yuqoriga chiqadi.')}
          </Text>
        )}

        <View style={{ height: 350, marginTop: 14 }}>
          {deck.map((d, i) => (
            <DeckCard key={d.id} door={d} words={doorWords(d, t)} slot={i - mid} on={d.id === cur?.id} alt={i !== mid} onPress={() => setPicked(d.id)} />
          ))}
          {!deck.length && (doors.isLoading ? (
            <View style={{ alignItems: 'center', paddingTop: 24 }}><Skeleton w={184} h={290} r={28} /></View>
          ) : doors.isError ? (
            <Status error={doors.error} onRetry={() => doors.refetch()} />
          ) : (
            <Text style={{ marginTop: 100, marginHorizontal: 40, textAlign: 'center', fontFamily: TF.body, fontSize: 15, lineHeight: 22, color: P.meta }}>
              {t('Hozircha ochiq eshik yoʻq. Yangisi ochilsa, bosh sahifada koʻrasiz.')}
            </Text>
          ))}
        </View>

        {interests.length > 0 && (
          <View style={{ marginHorizontal: 22, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{t('Siz tanlagansiz:')}</Text>
            {[...interests.slice(0, 3).map((k) => t(k)), ...(interests.length > 3 ? [`+${interests.length - 3}`] : [])].map((k) => (
              <View key={k} style={{ height: 28, paddingHorizontal: 11, borderRadius: 14, justifyContent: 'center', backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}` }}>
                <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.walnut }}>{k}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <View style={{ paddingHorizontal: 22, paddingTop: 6, paddingBottom: Math.max(ins.bottom, 12) + 8 }}>
        <Cta label={words ? t('Birinchi eshikni tanlang') : t('Bosh sahifaga')} onPress={go} />
        {!!words && (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <Text numberOfLines={1} style={{ flex: 1, fontFamily: TF.body, fontSize: 13, color: P.ink2 }}>
              {t('Hozir tanlangan:')} <Text style={{ fontFamily: TF.bodySemi, color: P.ink }}>{words.big} · {cur?.dateLabel}</Text>
            </Text>
            <Tap role="link" onPress={home} label={t('Bosh sahifaga')} style={{ height: 44, justifyContent: 'center' }}>
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.coffee }}>{t('Bosh sahifaga')}</Text>
            </Tap>
          </View>
        )}
      </View>
    </View>
  );
}
