import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Press, Skeleton } from '@/components/kit';
import { untilLabel } from '@/components/social/bits';
import { Dashed, TicketStock } from '@/components/Ticket';
import { Icon } from '@/components/Icon';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { fmt, mln } from '@/lib/format';
import type { Ticket } from '@/lib/types';

const STUB = 96;
const NOTCH = 18;
const GREY = '#8a8070';

/**
 * Tear-off ticket used on the Chipta tab: paper body + coloured stub (amber Premium, green Job day).
 * Past and cancelled tickets are drawn dimmed with their state.
 */
export function TicketCard({ tk }: { tk: Ticket }) {
  const t = useT();
  const prem = tk.kind === 'premium';
  const on = tk.status === 'active';
  const stub = on ? (prem ? C.amber : C.green) : '#cfc5b2';
  const ink = on ? (prem ? C.onAmber : C.onGreen) : '#5f584d';
  const until = on ? untilLabel(t, tk.dateLabel || tk.door.dateLabel, tk.time || tk.door.startTime) : null;
  const state = on ? (until ?? t('FAOL')) : tk.status === 'used' ? t('ISHLATILGAN') : t('BEKOR QILINGAN');
  const amount = prem ? mln(tk.door.amount) : `+${fmt(tk.door.amount)} soʻm`;

  return (
    <Press
      onPress={() => router.push(prem ? `/pticket/${tk.id}` : `/jticket/${tk.id}`)}
      accessibilityLabel={tk.door.title}
      style={{ opacity: on ? 1 : 0.62 }}
    >
      <TicketStock notchX={STUB - NOTCH / 2} notch={NOTCH} radius={8} style={{ flexDirection: 'row', minHeight: 118, boxShadow: on ? '0 16px 26px -14px rgba(0,0,0,.85)' : undefined }}>
        {/* main part */}
        <View style={{ flex: 1, paddingVertical: 14, paddingLeft: 16, paddingRight: 14, gap: 5 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.5, color: prem ? '#a8742f' : C.green }}>
              {t(prem ? 'PREMIUM' : 'ISH KUNI')} · {tk.door.prof}
            </Text>
            <View style={{ paddingHorizontal: 5, paddingVertical: 2, borderRadius: 3, backgroundColor: on ? (prem ? 'rgba(228,182,115,.22)' : 'rgba(31,122,74,.12)') : 'rgba(142,27,23,.1)' }}>
              <Text style={{ fontFamily: F.monoBold, fontSize: 8, letterSpacing: 0.8, color: on ? (prem ? '#8a5a24' : C.green) : C.red }}>{state.toUpperCase()}</Text>
            </View>
          </View>
          <Text numberOfLines={2} style={{ fontFamily: F.serifMedium, fontSize: 20, lineHeight: 22, color: C.ticketInk, textDecorationLine: tk.status === 'cancelled' ? 'line-through' : 'none' }}>
            {tk.door.title}
          </Text>
          <View style={{ marginTop: 'auto', paddingTop: 4, gap: 2 }}>
            <Text numberOfLines={1} style={{ fontFamily: F.mono, fontSize: 11, color: GREY }}>{tk.dateLabel} · {tk.time}</Text>
            <Text numberOfLines={1} style={{ fontFamily: F.monoBold, fontSize: 12, color: prem ? '#8a5a24' : C.green }}>{amount}</Text>
          </View>
        </View>

        <Dashed vertical thickness={1.5} color="#d6ccb8" />

        {/* stub */}
        <View style={{ width: STUB, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 6, borderTopRightRadius: 8, borderBottomRightRadius: 8, backgroundColor: stub }}>
          <Icon name={tk.door.icon} size={18} color={ink} />
          <Text numberOfLines={1} style={{ fontFamily: F.block, fontSize: tk.door.code.length > 4 ? 22 : 28, lineHeight: 30, color: ink }}>{tk.door.code}</Text>
          <Text numberOfLines={1} style={{ fontFamily: F.monoBold, fontSize: 8, letterSpacing: 0.6, color: ink, opacity: 0.8 }}>№ {tk.serial}</Text>
        </View>
      </TicketStock>
    </Press>
  );
}

/** Ticket-shaped skeleton for first load. */
export function TicketSkeleton() {
  return (
    <View style={{ flexDirection: 'row', height: 118, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: C.hair }}>
      <View style={{ flex: 1, padding: 16, gap: 10 }}>
        <Skeleton w="50%" h={9} />
        <Skeleton w="85%" h={18} />
        <Skeleton w="40%" h={10} style={{ marginTop: 'auto' }} />
      </View>
      <Skeleton w={STUB} h={118} r={0} />
    </View>
  );
}
