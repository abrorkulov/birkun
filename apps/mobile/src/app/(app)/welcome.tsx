import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '@/components/v3/Backdrop';
import { Skeleton, Status, Tap } from '@/components/v3';
import { Brand, Cta } from '@/components/v3/auth/kit';
import { Strip } from '@/components/v3/disc/Disc';
import { useFrame } from '@/lib/frame';
import { flushInterests, interestsOf, rankDoors, useInterests } from '@/components/v3/auth/interests';
import { dayText, doorWords } from '@/components/v3/auth/words';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { useDoors, useMe } from '@/lib/queries';

/** Welcome after the anketa — artboard Tayyor.dc.html: three real doors picked by interests. */
export default function Welcome() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { width: W } = useFrame();
  const me = useMe();
  const doors = useDoors();
  const local = useInterests((s) => s.picks);
  const [picked, setPicked] = useState<string | null>(null);
  const [pulling, setPulling] = useState(false);

  useEffect(() => { flushInterests(); }, []);

  const interests = interestsOf(me.data, local);
  // best match first
  const [a, b, c] = rankDoors(doors.data ?? [], interests);
  const deck = [a, b, c].filter(Boolean);
  const cur = deck.find((d) => d.id === picked) ?? deck[0];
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
      <Backdrop kind="suzani" />
      <StatusBar style="dark" />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: ins.top + 8, paddingBottom: 12 }} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={refresh} tintColor={P.coffee} colors={[P.coffee]} />}>
        <View style={{ minHeight: 44, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Brand />
          <Text style={{ fontFamily: TF.bodyMed, fontSize: 14, color: P.ink2 }}>{t('Aʼzo № {n}', { n: no })}</Text>
        </View>

        <Text accessibilityRole="header" style={{ marginTop: 18, marginHorizontal: 22, fontFamily: TF.display, fontSize: 40, lineHeight: 42, letterSpacing: -1.6, color: P.ink }}>
          {t('Xush kelibsiz')}{name ? ',\n' : ''}
          {name}
        </Text>
        {(deck.length > 0 || doors.isLoading) && (
          <Text style={{ marginTop: 12, marginHorizontal: 22, fontFamily: TF.body, fontSize: 15, lineHeight: 22, color: P.ink2 }}>
            {interests.length
              ? t('Qiziqishlaringizga qarab uchta eshik tanladik. Qaysi biridan boshlaysiz?')
              : t('Boshlash uchun uchta eshik tanladik. Qaysi biridan boshlaysiz?')}
          </Text>
        )}

        <View style={{ marginTop: 20, marginHorizontal: 19, gap: 4 }} accessibilityRole="radiogroup">
          {deck.map((d) => (
            <Strip key={d.id} door={d} width={W - 50} role="radio" on={d.id === cur?.id} onPress={() => setPicked(d.id)} />
          ))}
          {!deck.length && (doors.isLoading ? (
            <View style={{ gap: 10 }}><Skeleton h={112} r={24} /><Skeleton h={112} r={24} /><Skeleton h={112} r={24} /></View>
          ) : doors.isError ? (
            <Status error={doors.error} onRetry={() => doors.refetch()} />
          ) : (
            <Text style={{ marginTop: 100, marginHorizontal: 40, textAlign: 'center', fontFamily: TF.body, fontSize: 15, lineHeight: 22, color: P.meta }}>
              {t('Hozircha ochiq eshik yoʻq. Yangisi ochilsa, bosh sahifada koʻrasiz.')}
            </Text>
          ))}
        </View>

      </ScrollView>

      <View style={{ paddingHorizontal: 22, paddingTop: 6, paddingBottom: Math.max(ins.bottom, 12) + 8 }}>
        <Cta label={words ? t('Birinchi eshikni tanlang') : t('Bosh sahifaga')} onPress={go} />
        {!!words && (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <Text numberOfLines={1} style={{ flex: 1, fontFamily: TF.body, fontSize: 13, color: P.ink2 }}>
              {t('Hozir tanlangan:')} <Text style={{ fontFamily: TF.bodySemi, color: P.ink }}>{words.big} · {cur ? dayText(cur.dateLabel, t) : ''}</Text>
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
