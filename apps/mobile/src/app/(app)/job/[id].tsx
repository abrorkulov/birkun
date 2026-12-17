import { Fragment, useMemo } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linear } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Dashed } from '@/components/Ticket';
import { PhotoSlot, Status, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { fmt } from '@/lib/format';
import { K, useAct, useDoor, useTickets } from '@/lib/queries';
import { useUI } from '@/store/ui';

const BAR_H = 96;

/** Screen · Ish kuni eshigi — design-ref/screens.html L122 */
export default function Job() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const say = useUI((s) => s.say);
  const door = useDoor(id);
  const tickets = useTickets();
  const book = useAct(api.bookings.book, [K.tickets, K.doors(), K.orders, K.door(id)]);

  const d = door.data;
  const mine = useMemo(
    () => (tickets.data ?? []).find((x) => x.doorId === id && x.kind === 'job' && x.status === 'active'),
    [tickets.data, id],
  );

  if (!d) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
        <Pressable hitSlop={12} onPress={() => router.back()} style={{ margin: 22 }}><Icon name="arrow-left" size={22} /></Pressable>
        <Status loading={door.isLoading} error={door.error} onRetry={() => door.refetch()} />
      </View>
    );
  }

  const full = d.free <= 0;
  const stats: [string, string, string][] = [
    ['+' + Math.round(d.amount / 1000) + 'K', t('SIZGA'), C.green],
    [`${d.free} / ${d.total}`, t('BOʻSH OʻRIN'), C.ticketInk],
    [t('{n} soat', { n: d.hours }), t('SMENA'), C.ticketInk],
  ];
  const fields: [string, string][] = [
    [t('SANA'), d.dateFull], [t('YIGʻILISH'), d.startTime], [t('JOY'), d.place],
    [t('USTA'), d.masterShort], [t('KIYIM'), d.dress], [t('SMENA'), `${d.startTime} — ${d.endTime}`],
  ];

  const onBook = () => {
    if (mine) { router.push(`/jticket/${mine.id}`); return; }
    if (full || book.isPending) return;
    book.mutate(d.id, {
      onSuccess: (r) => {
        say(t('Oʻrin band qilindi — chipta tayyor'));
        router.replace(`/jticket/${r.ticket.id}`);
      },
    });
  };
  const ctaOff = !mine && full;
  const ctaLabel = mine ? t('CHIPTANI OCHISH') : full ? t('Oʻrin qolmadi') : t('YOZILISH');

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <ScrollView contentContainerStyle={{ paddingBottom: BAR_H + ins.bottom + 16 }} showsVerticalScrollIndicator={false}>
        {/* photo header */}
        <View style={{ marginTop: 4, marginHorizontal: 18, height: 250, borderRadius: 4, overflow: 'hidden', backgroundColor: '#1a1f1b', boxShadow: 'inset 0 0 0 1px rgba(108,192,147,.5)' }}>
          <PhotoSlot uri={d.imageUrl} label={d.photoLabel} radius={2} inset={6} door={d} showLabel />
          <Linear stops={[['rgba(15,11,9,0)', 0.55], ['rgba(15,11,9,.95)', 1]]} />
          <View pointerEvents="none" style={{ position: 'absolute', top: 18, left: 18, paddingVertical: 4, paddingHorizontal: 8, backgroundColor: C.green }}>
            <Text style={{ fontFamily: F.monoBold, fontSize: 10, letterSpacing: 1.4, color: C.onGreen }}>{t('ISH KUNI')}</Text>
          </View>
          <Pressable onPress={() => { tap(); router.back(); }}
            style={{ position: 'absolute', left: 18, bottom: 16, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(15,11,9,.7)' }}>
            <Icon name="arrow-left" size={18} />
          </Pressable>
          <Pressable onPress={() => { tap(); say(t('Saqlanganlarga qoʻshildi')); }}
            style={{ position: 'absolute', right: 18, bottom: 16, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(15,11,9,.7)' }}>
            <Icon name="bookmark" size={17} />
          </Pressable>
        </View>

        {/* title */}
        <View style={{ paddingTop: 18, paddingHorizontal: 22, gap: 8 }}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.greenSoft }}>{d.prof} · {d.city}</Text>
          <Text style={{ fontFamily: F.serif, fontSize: 30, lineHeight: 31.5, color: C.ink }}>{d.title}</Text>
        </View>

        {/* master */}
        <View style={{ marginTop: 14, marginHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 22, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#1a1f1b', boxShadow: `0 0 0 1px ${C.greenSoft}` }}>
            <Icon name="user" size={18} color="rgba(241,231,216,.45)" />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ fontFamily: F.sansMedium, fontSize: 14, color: C.ink }}>{d.master}</Text>
            <Text style={{ fontFamily: F.sans, fontSize: 12, color: C.muted }}>{d.masterSub}</Text>
          </View>
        </View>

        {/* stats2 */}
        <View style={{ marginTop: 16, marginHorizontal: 22, flexDirection: 'row', backgroundColor: C.cream, borderRadius: 4 }}>
          {stats.map(([v, k, c], i) => (
            <Fragment key={k}>
              {i > 0 && <Dashed vertical color={C.paperDash} />}
              <View style={{ flex: 1, paddingVertical: 12, alignItems: 'center', gap: 4 }}>
                <Text style={{ fontFamily: F.block, fontSize: 24, lineHeight: 24, color: c }}>{v}</Text>
                <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.08, color: C.paperMuted }}>{k}</Text>
              </View>
            </Fragment>
          ))}
        </View>

        <View style={{ marginTop: 12, marginHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="zap" size={13} color={C.greenSoft} />
          <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 12, color: C.muted }}>{t('Xat shart emas — birinchi yozilgan oladi')}</Text>
        </View>

        {/* day plan */}
        <View style={{ paddingTop: 14, paddingHorizontal: 22 }}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.muted, paddingBottom: 4 }}>{t('SMENA REJASI')}</Text>
          {d.plan.map((p, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 14, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(241,231,216,.06)' }}>
              <Text style={{ width: 44, fontFamily: F.monoBold, fontSize: 12, color: C.greenSoft }}>{p.t}</Text>
              <Text style={{ flex: 1, fontFamily: F.serif, fontSize: 16, lineHeight: 19.2, color: C.ink }}>{p.n}</Text>
            </View>
          ))}
        </View>

        {/* details (jfields) */}
        <View style={{ paddingTop: 22, paddingHorizontal: 22 }}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.muted, paddingBottom: 12 }}>{t('TAFSILOTLAR')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12, columnGap: 16 }}>
            {fields.map(([k, v]) => (
              <View key={k} style={{ width: '47%', gap: 4 }}>
                <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: C.dim }}>{k}</Text>
                <Text style={{ fontFamily: F.sansBold, fontSize: 14, lineHeight: 17.5, color: C.ink }}>{v}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* master quote */}
        {!!d.quote && (
          <View style={{ marginTop: 26, marginHorizontal: 28, gap: 6 }}>
            <Text style={{ fontFamily: F.fellItalic, fontSize: 20, lineHeight: 27, color: C.ink }}>{d.quote}</Text>
            <Text style={{ fontFamily: F.mono, fontSize: 11, color: '#8fa596' }}>{t('— {s}, USTA', { s: d.sign || d.masterShort })}</Text>
          </View>
        )}
      </ScrollView>

      {/* bottom bar */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: BAR_H + ins.bottom, paddingHorizontal: 22, paddingBottom: 14 + ins.bottom, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Linear stops={[['rgba(15,11,9,0)', 0], [C.bg, 0.3]]} />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ fontFamily: F.block, fontSize: 22, lineHeight: 22, color: C.greenSoft }}>+{fmt(d.amount)} soʻm</Text>
          <Text style={{ fontFamily: F.sans, fontSize: 11, color: C.muted }}>{t('sizga · kun oxirida kartaga')}</Text>
        </View>
        <Pressable onPress={() => { if (ctaOff) return; tap(); onBook(); }}
          style={({ pressed }) => ({ height: 54, paddingHorizontal: 26, minWidth: 140, alignItems: 'center', justifyContent: 'center', backgroundColor: ctaOff ? C.card : C.green, opacity: pressed && !ctaOff ? 0.85 : 1 })}>
          {book.isPending ? <ActivityIndicator color={C.onGreen} /> : (
            <Text style={{ fontFamily: F.sansBold, fontSize: 12, letterSpacing: 2.16, color: ctaOff ? C.dim : C.onGreen }}>{ctaLabel}</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}
