import { Fragment, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Linear } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Dashed } from '@/components/Ticket';
import { Btn, PhotoSlot, Status } from '@/components/ui';
import { Avatar, Header, IconBtn, Press, Skeleton } from '@/components/kit';
import { BottomBar, Kick, MasterQuote, useDayMonth, useNow } from '@/components/premium/kit';
import { C, F, T } from '@/theme';
import { useT } from '@/i18n';
import { fmt } from '@/lib/format';
import { openMaps, shareText } from '@/lib/actions';
import { useDoor, useLetters, useSaveToggle } from '@/lib/queries';

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Live "time left to write" strip; hides itself when the door has no deadline. */
function Deadline({ iso }: { iso: string }) {
  const t = useT();
  const dm = useDayMonth();
  const now = useNow(1000);
  const left = new Date(iso).getTime() - now;
  const closed = left <= 0;
  const s = Math.max(0, Math.floor(left / 1000));
  const d = Math.floor(s / 86400);
  const parts: [string, string][] = [[String(d), t('KUN')], [pad2(Math.floor((s % 86400) / 3600)), t('SOAT')], [pad2(Math.floor((s % 3600) / 60)), t('DAQ')], [pad2(s % 60), t('SON')]];
  return (
    <View style={{
      marginTop: 14, marginHorizontal: 22, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 12,
      borderWidth: 1, borderColor: closed ? 'rgba(224,122,110,.4)' : C.amberRing, backgroundColor: 'rgba(228,182,115,.05)',
    }}>
      <Icon name="hourglass" size={18} color={closed ? C.redPale : C.amber} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 1.6, color: closed ? C.redPale : C.amber }}>
          {closed ? t('XAT QABULI YOPILDI') : t('XAT QABULI YOPILADI')}
        </Text>
        <Text style={{ fontFamily: F.mono, fontSize: 11, color: C.muted }}>{dm(iso)}</Text>
      </View>
      {!closed && (
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {parts.map(([v, k], i) => (
            <View key={i} style={{ alignItems: 'center', minWidth: 28 }}>
              <Text style={{ fontFamily: F.block, fontSize: 20, lineHeight: 22, color: C.ink }}>{v}</Text>
              <Text style={{ fontFamily: F.monoBold, fontSize: 7, letterSpacing: 0.8, color: C.dim }}>{k}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function ExpSkeleton() {
  const ins = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top + 4 }}>
      <View style={{ marginHorizontal: 18 }}>
        <Skeleton h={272} r={0} style={{ borderTopLeftRadius: 170, borderTopRightRadius: 170 }} />
      </View>
      <View style={{ padding: 22, gap: 12 }}>
        <Skeleton w="50%" h={10} />
        <Skeleton w="85%" h={28} />
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', marginTop: 6 }}>
          <Skeleton w={44} h={44} r={22} />
          <View style={{ flex: 1, gap: 6 }}><Skeleton w="60%" h={12} /><Skeleton w="40%" h={10} /></View>
        </View>
        <Skeleton h={66} r={4} style={{ marginTop: 6 }} />
        <Skeleton h={14} w="70%" style={{ marginTop: 10 }} />
        <Skeleton h={14} w="80%" />
      </View>
    </View>
  );
}

/** Screen 40 · Premium door detail — design-ref/screens.html L160 */
export default function ExpDetail() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const ins = useSafeAreaInsets();
  const now = useNow(1000);
  const door = useDoor(id);
  const letters = useLetters();
  const [saved, toggleSave] = useSaveToggle(id);
  const [barH, setBarH] = useState(120);
  const S = door.data;
  const sent = (letters.data ?? []).find((l) => l.doorId === id);

  if (!S) {
    if (door.isLoading) return <ExpSkeleton />;
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <Header />
        <Status error={door.error ?? new Error('Eshik topilmadi')} onRetry={() => door.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
      </View>
    );
  }

  const n = Math.max(1, S.letters + (sent ? 0 : 1));
  const stats = [
    [String(S.letters), t('XAT')],
    ['1', t('OʻRIN')],
    [(100 / n).toFixed(2).replace('.', ',') + '%', t('IMKON')],
  ];
  const closed = !!S.deadline && new Date(S.deadline).getTime() < now;
  const back = () => (router.canGoBack() ? router.back() : router.navigate('/home'));
  const share = () => shareText(
    t('BirKun’da bir kun: «{title}» — {master} bilan. {date}. Siz ham xat yozing!', { title: S.title, master: S.master, date: S.dateLabel }),
    t('Matn nusxalandi'),
    S.title,
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: ins.top + 4, paddingBottom: barH + 16 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={door.isRefetching} onRefresh={() => { door.refetch(); letters.refetch(); }} tintColor={C.amber} />}
      >
        {/* arched hero with the door's artwork */}
        <View style={{
          marginHorizontal: 18, height: 272, borderTopLeftRadius: 170, borderTopRightRadius: 170, overflow: 'hidden',
          backgroundColor: C.wood, borderWidth: 1, borderColor: 'rgba(228,182,115,.5)', borderBottomWidth: 0,
        }}>
          <PhotoSlot uri={S.imageUrl} label={S.photoLabel} inset={6} radius={163} door={S} showLabel />
          <Linear stops={[['rgba(15,11,9,0)', 0.6], ['rgba(15,11,9,.92)', 1]]} />
          <Text style={{ position: 'absolute', top: 24, left: 0, right: 0, textAlign: 'center', fontFamily: F.roman, fontSize: 18, color: C.amberNum }}>{S.roman}</Text>
          <IconBtn icon="arrow-left" onPress={back} label={t('Orqaga')} style={{ position: 'absolute', left: 18, bottom: 16 }} />
          <View style={{ position: 'absolute', right: 18, bottom: 16, flexDirection: 'row', gap: 10 }}>
            <IconBtn icon="share" onPress={share} label={t('Ulashish')} />
            <IconBtn icon="bookmark" active={saved} onPress={toggleSave} label={t('Saqlash')} />
          </View>
        </View>

        {/* title */}
        <Animated.View entering={FadeInDown.duration(260)} style={{ paddingTop: 18, paddingHorizontal: 22, gap: 8 }}>
          <Text style={[T.kicker, { letterSpacing: 2 }]}>PREMIUM · {S.prof} · {S.city}</Text>
          <Text style={{ fontFamily: F.serif, fontSize: 31, lineHeight: 34, color: C.ink }}>{S.title}</Text>
        </Animated.View>

        {/* master → profile */}
        <Press onPress={() => router.push(`/master/${S.id}`)} accessibilityLabel={S.master}
          style={{ marginTop: 14, marginHorizontal: 22, padding: 10, paddingRight: 12, borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: C.hair, backgroundColor: 'rgba(29,22,18,.6)' }}>
          <Avatar name={S.master.replace(/^\S+\s/, '')} size={44} />
          <View style={{ flex: 1, gap: 3 }}>
            <Text numberOfLines={1} style={{ fontFamily: F.sansMedium, fontSize: 14, color: C.ink }}>{S.master}</Text>
            <Text numberOfLines={1} style={{ fontFamily: F.sans, fontSize: 12, color: C.muted }}>{S.masterSub}</Text>
          </View>
          <Text style={{ fontFamily: F.sansMedium, fontSize: 12, color: C.amber }}>{t('Profil')}</Text>
          <Icon name="chevron-right" size={16} color={C.amber} />
        </Press>

        {/* stats */}
        <View style={{ marginTop: 14, marginHorizontal: 22, flexDirection: 'row', backgroundColor: C.cream, borderRadius: 4 }}>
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

        {!!S.deadline && <Deadline iso={S.deadline} />}

        {/* day plan as a timeline */}
        <Kick style={{ marginTop: 26, marginHorizontal: 22 }}>{t('KUN REJASI')}</Kick>
        <View style={{ paddingTop: 10, paddingHorizontal: 22 }}>
          {S.plan.map((p, i) => {
            const last = i === S.plan.length - 1;
            return (
              <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
                <Text style={{ width: 44, paddingTop: 1, fontFamily: F.monoBold, fontSize: 12, lineHeight: 19, color: C.amber }}>{p.t}</Text>
                <View style={{ width: 12, alignItems: 'center' }}>
                  <View style={{ marginTop: 5, width: 9, height: 9, borderRadius: 5, borderWidth: 1.5, borderColor: C.amber, backgroundColor: i === 0 ? C.amber : C.bg }} />
                  {!last && <View style={{ flex: 1, width: 1, backgroundColor: 'rgba(228,182,115,.3)', marginVertical: 3 }} />}
                </View>
                <Text style={{ flex: 1, paddingBottom: last ? 0 : 16, fontFamily: F.serif, fontSize: 17, lineHeight: 21, color: C.ink }}>{p.n}</Text>
              </View>
            );
          })}
        </View>

        {/* dates */}
        {S.dates.length > 0 && (<>
          <Kick style={{ marginTop: 26, marginHorizontal: 22 }}>{t('SANALAR')}</Kick>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 12, gap: 8 }}>
            {S.dates.map((d, i) => (
              <View key={d.iso || i} style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 4, borderWidth: 1, borderColor: C.amberRing, alignItems: 'center', minWidth: 64 }}>
                <Text style={{ fontFamily: F.block, fontSize: 22, lineHeight: 24, color: C.ink }}>{d.d}</Text>
                <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1, color: C.muted }}>{d.m} · {d.ws}</Text>
              </View>
            ))}
          </ScrollView>
        </>)}

        {/* place & dress */}
        <Kick style={{ marginTop: 26, marginHorizontal: 22 }}>{t('JOY VA KIYIM')}</Kick>
        <View style={{ paddingTop: 4, paddingHorizontal: 22 }}>
          <Press onPress={() => openMaps(S.place, S.city ? S.city.charAt(0) + S.city.slice(1).toLowerCase() : undefined)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line }}>
            <View style={{ width: 32 }}><Icon name="map-pin" size={16} color={C.amber} /></View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 19, color: C.ink }}>{S.place}</Text>
              <Text style={{ fontFamily: F.mono, fontSize: 11, color: C.dim }}>{S.startTime} — {S.endTime}</Text>
            </View>
            <Text style={{ fontFamily: F.sansMedium, fontSize: 12, color: C.amber }}>{t('Xarita')}</Text>
          </Press>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
            <View style={{ width: 32 }}><Icon name="user" size={16} color={C.amber} /></View>
            <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 14, lineHeight: 19, color: C.ink }}>{S.dress}</Text>
          </View>
        </View>

        {/* master's voice */}
        {!!S.quote && (
          <MasterQuote quote={S.quote} sign={`${S.sign}, ${t('USTA').toLowerCase()}`} label={t('USTA SAVOLI')} style={{ marginTop: 20, marginHorizontal: 22 }} />
        )}
        <View style={{ marginTop: 16, marginHorizontal: 22, flexDirection: 'row', gap: 10 }}>
          <View style={{ marginTop: 2 }}><Icon name="info" size={14} color={C.amber} /></View>
          <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 12, lineHeight: 18, color: C.muted }}>
            {t('Ustaga xat yozasiz. U bitta odamni tanlaydi. Toʻlov faqat sizni tanlasa yechiladi.')}
          </Text>
        </View>
      </ScrollView>

      {/* price + CTA bar */}
      <BottomBar onHeight={setBarH}>
        {sent ? (
          <Btn label={t('XATINGIZNI KOʻRISH')} kind="outline" icon="mail" textStyle={{ letterSpacing: 2 }} onPress={() => router.push(`/sealed/${sent.id}`)} />
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ flex: 1, gap: 3 }}>
              <Text numberOfLines={1} style={{ fontFamily: F.block, fontSize: 22, lineHeight: 24, letterSpacing: 0.44, color: C.ink }}>{fmt(S.amount)} {t('soʻm')}</Text>
              <Text numberOfLines={2} style={{ fontFamily: F.sans, fontSize: 11, lineHeight: 14, color: C.muted }}>{t('siz toʻlaysiz · faqat qabul qilinsangiz')}</Text>
            </View>
            <Btn label={closed ? t('QABUL YOPILDI') : t('SINAB KOʻRISH')} disabled={closed} style={{ flexShrink: 0 }} textStyle={{ letterSpacing: 2 }}
              onPress={() => router.push(`/dates/${S.id}`)} />
          </View>
        )}
      </BottomBar>
    </View>
  );
}
