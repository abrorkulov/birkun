/**
 * Home ("Bugun") building blocks below the five-door hero:
 * verdict envelope row, active ticket row, "your journey" letter cards,
 * the new-doors carousel and the small stats strip.
 */
import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';
import { Icon, type IconName } from '@/components/Icon';
import { Linear } from '@/components/Gradients';
import { MiniEnvelope, WaxSeal } from '@/components/Paper';
import { Card, Press, Skeleton } from '@/components/kit';
import { PhotoSlot } from '@/components/ui';
import { LOOK, SaveBtn, openDoor, priceOf } from '@/components/catalog/DoorCard';
import { C, F, R } from '@/theme';
import { useT } from '@/i18n';
import { isDecided } from '@/lib/queries';
import type { Door, Letter, Ticket } from '@/lib/types';

const PAD = 22;

const WD = {
  0: ['YAKSHANBA', 'DUSHANBA', 'SESHANBA', 'CHORSHANBA', 'PAYSHANBA', 'JUMA', 'SHANBA'],
  1: ['ВОСКРЕСЕНЬЕ', 'ПОНЕДЕЛЬНИК', 'ВТОРНИК', 'СРЕДА', 'ЧЕТВЕРГ', 'ПЯТНИЦА', 'СУББОТА'],
  2: ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'],
} as const;
const MO = {
  0: ['YANVAR', 'FEVRAL', 'MART', 'APREL', 'MAY', 'IYUN', 'IYUL', 'AVGUST', 'SENTABR', 'OKTABR', 'NOYABR', 'DEKABR'],
  1: ['ЯНВАРЯ', 'ФЕВРАЛЯ', 'МАРТА', 'АПРЕЛЯ', 'МАЯ', 'ИЮНЯ', 'ИЮЛЯ', 'АВГУСТА', 'СЕНТЯБРЯ', 'ОКТЯБРЯ', 'НОЯБРЯ', 'ДЕКАБРЯ'],
  2: ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'],
} as const;

/** "PAYSHANBA · 17-DEKABR" / "ЧЕТВЕРГ · 17 ДЕКАБРЯ" / "THURSDAY · 17 DECEMBER" */
export function dayKicker(lang: number, d = new Date()) {
  const l = (lang === 1 || lang === 2 ? lang : 0) as 0 | 1 | 2;
  return `${WD[l][d.getDay()]} · ${d.getDate()}${l === 0 ? '-' : ' '}${MO[l][d.getMonth()]}`;
}

/* ───────── envelope + ticket rows ───────── */

export function EnvelopeRow({ letter }: { letter: Letter }) {
  const t = useT();
  return (
    <Press onPress={() => router.push(`/reply/${letter.id}`)} scale={0.98} accessibilityLabel={t('{m}dan javob', { m: letter.door.masterShort })}
      style={{
        marginHorizontal: PAD, height: 68, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14,
        borderRadius: R.sm, overflow: 'hidden', boxShadow: '0 14px 26px -14px rgba(0,0,0,.9)',
      }}>
      <Linear angle={170} stops={[[C.paper, 0], [C.paper2, 1]]} />
      <MiniEnvelope />
      <View style={{ flex: 1, gap: 4 }}>
        <Text numberOfLines={1} style={{ fontFamily: F.fellItalic, fontSize: 17, color: C.paperInk }}>{t('{m}dan javob', { m: letter.door.masterShort })}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: C.wax }} />
          <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.1, color: C.red }}>{t('YANGI · OCHILMAGAN')}</Text>
        </View>
      </View>
      <Icon name="chevron-right" size={18} color={C.paperInk} />
    </Press>
  );
}

export function TicketRow({ ticket }: { ticket: Ticket }) {
  const t = useT();
  const prem = ticket.kind === 'premium';
  const tone = prem ? '#a26a24' : C.green;
  return (
    <Press onPress={() => router.push(prem ? `/pticket/${ticket.id}` : `/jticket/${ticket.id}`)} scale={0.98} accessibilityLabel={t('Chipta')}
      style={{ marginHorizontal: PAD, height: 68, flexDirection: 'row', alignItems: 'center', borderRadius: R.sm, backgroundColor: C.ticket, boxShadow: '0 14px 26px -14px rgba(0,0,0,.9)' }}>
      <View style={{ width: 56, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', borderRightWidth: 1.5, borderRightColor: C.paperDash, borderStyle: 'dashed' }}>
        <Icon name="ticket" size={22} color={tone} />
      </View>
      <View style={{ flex: 1, gap: 4, paddingHorizontal: 14 }}>
        <Text numberOfLines={1} style={{ fontFamily: F.sansBold, fontSize: 14, color: C.ticketInk }}>{ticket.door.title}</Text>
        <Text numberOfLines={1} style={{ fontFamily: F.monoBold, fontSize: 9.5, letterSpacing: 1.1, color: tone }}>
          {ticket.dateLabel.toUpperCase()} · {ticket.time}
        </Text>
      </View>
      <View style={{ paddingRight: 14 }}><Icon name="chevron-right" size={18} color={C.ticketInk} /></View>
      {/* ticket notches */}
      <View style={{ position: 'absolute', left: 47, top: -7, width: 14, height: 14, borderRadius: 7, backgroundColor: C.bg }} />
      <View style={{ position: 'absolute', left: 47, bottom: -7, width: 14, height: 14, borderRadius: 7, backgroundColor: C.bg }} />
    </Press>
  );
}

/* ───────── your journey ───────── */

const STEPS = ['Muhrlandi', 'Ustaga yetkazildi', 'Usta oʻqiydi', 'Javob'] as const;

/** Letters that still need the user's attention or are in progress (newest first). */
export function journeyLetters(ls: Letter[] = []) {
  return ls
    .filter((l) => !isDecided(l) || !l.openedAt || (l.status === 'accepted' && !l.paid))
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}

/** Index of the current step (0..3) and whether the journey is finished. */
export function stepOf(l: Letter, now = Date.now()) {
  if (isDecided(l)) return 3;
  if (l.status === 'reading') return 2;
  return now - +new Date(l.createdAt) < 60_000 ? 1 : 2;
}

export function JourneyCard({ letter, index }: { letter: Letter; index: number }) {
  const t = useT();
  const step = stepOf(letter);
  const decided = isDecided(letter);
  const fresh = decided && !letter.openedAt;
  const ok = letter.status === 'accepted';
  const go = () => router.push(fresh ? `/reply/${letter.id}` : decided ? `/verdict/${letter.id}` : `/sealed/${letter.id}`);
  const tone = decided ? (ok ? C.greenSoft : C.redPale) : C.amber;
  const status = fresh
    ? t('Javob keldi — oching')
    : decided
      ? (ok ? t('Qabul qilindi · toʻlov kutilmoqda') : t('Rad etildi'))
      : t(STEPS[step]);
  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 40).duration(260)} style={{ marginHorizontal: PAD }}>
      <Card onPress={go} accent={fresh ? 'red' : decided && ok ? 'green' : undefined} pad={14}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}>
            <WaxSeal size={40} label={letter.door.roman} />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text numberOfLines={1} style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.6, color: C.amber }}>
              {letter.door.prof} · {t('{m}ga', { m: letter.door.masterShort })}
            </Text>
            <Text numberOfLines={1} style={{ fontFamily: F.serif, fontSize: 19, lineHeight: 22, color: C.ink }}>{letter.door.title}</Text>
          </View>
          <Icon name="chevron-right" size={16} color={C.dim} />
        </View>
        {/* step progress */}
        <View style={{ marginTop: 14, flexDirection: 'row', gap: 4 }}>
          {STEPS.map((s, i) => (
            <View key={s} style={{
              flex: 1, height: 3, borderRadius: 2,
              backgroundColor: i < step || (decided && i === step) ? tone : i === step ? 'rgba(228,182,115,.55)' : 'rgba(241,231,216,.1)',
            }} />
          ))}
        </View>
        <View style={{ marginTop: 9, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
            {!decided && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: C.amber, boxShadow: '0 0 8px rgba(228,182,115,.9)' }} />}
            <Text numberOfLines={1} style={{ flex: 1, fontFamily: F.sansMedium, fontSize: 12, color: tone }}>{status}</Text>
          </View>
          <Text style={{ fontFamily: F.mono, fontSize: 11, color: C.dim }}>{step + 1}/4</Text>
        </View>
      </Card>
    </Animated.View>
  );
}

/** Shown in the journey section when the user has nothing in progress. */
export function JourneyTip({ door }: { door?: Door }) {
  const t = useT();
  return (
    <View style={{ marginHorizontal: PAD }}>
      <Card accent="amber" pad={16} onPress={() => (door ? openDoor(door) : router.navigate('/catalog'))}>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(228,182,115,.1)', borderWidth: 1, borderColor: C.amberRing }}>
            <Icon name="pencil" size={18} color={C.amber} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ fontFamily: F.serif, fontSize: 19, lineHeight: 22, color: C.ink }}>{t('Birinchi xatingizni yozing')}</Text>
            <Text style={{ fontFamily: F.sans, fontSize: 12.5, lineHeight: 18, color: C.muted }}>
              {t('Premium eshikni tanlang va ustaga nega aynan siz ekaningizni ayting.')}
            </Text>
          </View>
          <Icon name="arrow-right" size={16} color={C.amber} />
        </View>
      </Card>
    </View>
  );
}

/* ───────── new doors carousel ───────── */

const CW = 156;

function MiniDoor({ d, index }: { d: Door; index: number }) {
  const t = useT();
  const prem = d.type === 'premium';
  const e = LOOK[d.type];
  return (
    <Animated.View entering={FadeInRight.delay(Math.min(index, 8) * 50).duration(280)} style={{ width: CW }}>
      <Press onPress={() => openDoor(d)} scale={0.97} accessibilityLabel={d.title} style={{ width: CW, gap: 6 }}>
        <View style={{
          height: 132, overflow: 'hidden', backgroundColor: C.wood,
          borderTopLeftRadius: prem ? 60 : 4, borderTopRightRadius: prem ? 60 : 4, borderBottomLeftRadius: 2, borderBottomRightRadius: 2,
          boxShadow: `inset 0 0 0 1px ${e.frame}`,
        }}>
          <PhotoSlot uri={d.imageUrl} label={d.photoLabel} radius={prem ? 56 : 2} inset={4} door={d} />
          <View pointerEvents="none" style={{ position: 'absolute', left: 9, bottom: 9, paddingVertical: 2, paddingHorizontal: 6, borderRadius: 2, backgroundColor: e.bbg }}>
            <Text style={{ fontFamily: F.monoBold, fontSize: 8.5, letterSpacing: 0.8, color: e.bc }}>{t(e.badge)}</Text>
          </View>
        </View>
        <Text numberOfLines={1} style={{ marginTop: 2, fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.5, color: e.pc }}>{d.prof}</Text>
        <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 17, lineHeight: 19, minHeight: 38, color: C.ink }}>{d.title}</Text>
        <Text numberOfLines={1} style={{ fontFamily: F.monoBold, fontSize: 12, color: e.pc }}>{priceOf(d)}</Text>
      </Press>
      <SaveBtn doorId={d.id} size={28} style={{ position: 'absolute', top: prem ? 22 : 8, right: prem ? 14 : 8 }} />
    </Animated.View>
  );
}

export function NewDoors({ doors, loading }: { doors: Door[]; loading?: boolean }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: PAD, gap: 14 }}>
      {loading
        ? [0, 1, 2].map((i) => (
          <View key={i} style={{ width: CW, gap: 8 }}>
            <Skeleton w={CW} h={132} r={4} style={{ borderTopLeftRadius: i % 2 ? 4 : 60, borderTopRightRadius: i % 2 ? 4 : 60 }} />
            <Skeleton w="50%" h={8} />
            <Skeleton w="90%" h={15} />
          </View>
        ))
        : doors.map((d, i) => <MiniDoor key={d.id} d={d} index={i} />)}
    </ScrollView>
  );
}

/* ───────── stats strip ───────── */

export function Stats({ items }: { items: { icon: IconName; n: number; label: string; tone?: 'amber' | 'green'; onPress: () => void }[] }) {
  return (
    <View style={{ marginHorizontal: PAD, flexDirection: 'row', gap: 10 }}>
      {items.map((s) => {
        const c = s.tone === 'green' ? C.greenSoft : C.amber;
        return (
          <Press key={s.label} onPress={s.onPress} scale={0.95} accessibilityLabel={s.label}
            style={{ flex: 1, paddingVertical: 14, paddingHorizontal: 12, gap: 6, borderRadius: R.md, borderWidth: 1, borderColor: C.hair, overflow: 'hidden' }}>
            <Linear stops={[['#1d1612', 0], ['#140f0c', 1]]} />
            <Icon name={s.icon} size={15} color={c} />
            <Text style={{ fontFamily: F.block, fontSize: 28, lineHeight: 30, color: C.ink }}>{s.n}</Text>
            <Text numberOfLines={1} style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.4, color: C.dim }}>{s.label}</Text>
          </Press>
        );
      })}
    </View>
  );
}
