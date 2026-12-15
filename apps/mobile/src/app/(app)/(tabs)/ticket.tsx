import { useMemo } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { Dashed, TicketStock } from '@/components/Ticket';
import { Btn, Status, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { useTickets } from '@/lib/queries';
import type { Ticket } from '@/lib/types';

const PAD = 22;
const STUB = 92;
const NOTCH = 18;
const GREY = '#8a8070';
const ORDER = { active: 0, used: 1, cancelled: 2 } as const;

/** Tab · Chiptalar — list of the user's tickets (no own design screen; ticket look from pticket/jticket). */
export default function Tickets() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const tickets = useTickets();

  const list = useMemo(
    () => [...(tickets.data ?? [])].sort((a, b) => (ORDER[a.status] ?? 3) - (ORDER[b.status] ?? 3) || +new Date(b.createdAt) - +new Date(a.createdAt)),
    [tickets.data],
  );
  const active = list.filter((x) => x.status === 'active').length;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <View style={{ paddingTop: 8, paddingHorizontal: PAD, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={{ fontFamily: F.serif, fontSize: 32, color: C.ink }}>{t('Chiptalar')}</Text>
        {list.length > 0 && <Text style={{ fontFamily: F.mono, fontSize: 12, color: C.dim }}>{t('{n} FAOL', { n: active })}</Text>}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: PAD, paddingTop: 18, paddingBottom: 30, gap: 14, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={tickets.isRefetching} onRefresh={() => { tickets.refetch(); }} tintColor={C.amber} colors={[C.amber]} />}
      >
        {tickets.isLoading || tickets.error ? (
          <Status loading={tickets.isLoading} error={tickets.error} onRetry={() => tickets.refetch()} />
        ) : list.length === 0 ? (
          <View style={{ flex: 1, justifyContent: 'center', gap: 22, paddingBottom: 60 }}>
            <Icon name="ticket" size={34} color={C.amber} strokeWidth={1.25} />
            <Text style={{ fontFamily: F.serifItalic, fontSize: 22, lineHeight: 29, color: C.muted }}>
              {t('Hali chiptangiz yoʻq. Eshikni tanlang — chipta shu yerda paydo boʻladi.')}
            </Text>
            <Btn label={t('KATALOGGA')} iconRight="arrow-right" onPress={() => router.navigate('/catalog')} />
          </View>
        ) : (<>
          {list.map((tk) => <TicketCard key={tk.id} tk={tk} />)}
          <Text style={{ paddingTop: 4, fontFamily: F.serifItalic, fontSize: 15, lineHeight: 22.5, color: C.muted }}>
            {t('Faol chiptani bosing — darvozada koʻrsatasiz.')}
          </Text>
        </>)}
      </ScrollView>
    </View>
  );
}

function TicketCard({ tk }: { tk: Ticket }) {
  const t = useT();
  const prem = tk.kind === 'premium';
  const kc = prem ? C.amber : C.green;
  const ink = prem ? C.onAmber : C.onGreen;
  const on = tk.status === 'active';
  const status = on ? t('FAOL') : tk.status === 'used' ? t('ISHLATILGAN') : t('BEKOR QILINGAN');

  return (
    <Pressable
      onPress={() => { tap(); router.push(prem ? `/pticket/${tk.id}` : `/jticket/${tk.id}`); }}
      style={({ pressed }) => ({ opacity: pressed ? 0.85 : on ? 1 : 0.5 })}
    >
      <TicketStock notchX={STUB - NOTCH / 2} notch={NOTCH} radius={6} style={{ flexDirection: 'row', minHeight: 104, boxShadow: '0 14px 24px -14px rgba(0,0,0,.8)' }}>
        {/* main part */}
        <View style={{ flex: 1, paddingVertical: 14, paddingLeft: 16, paddingRight: 14, gap: 5 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.62, color: prem ? '#a8742f' : C.green }}>
              {t(prem ? 'PREMIUM' : 'ISH KUNI')} · {tk.door.prof}
            </Text>
            <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.26, color: on ? C.green : C.red }}>{status}</Text>
          </View>
          <Text numberOfLines={2} style={{ fontFamily: F.serif, fontSize: 20, lineHeight: 22, color: C.ticketInk }}>{tk.door.title}</Text>
          <Text style={{ marginTop: 'auto', fontFamily: F.mono, fontSize: 11, color: GREY }}>
            {tk.dateLabel} · {tk.time}
          </Text>
        </View>

        <Dashed vertical thickness={1.5} color="#d6ccb8" />

        {/* stub */}
        <View style={{ width: STUB, alignItems: 'center', justifyContent: 'center', gap: 6, borderTopRightRadius: 6, borderBottomRightRadius: 6, backgroundColor: kc }}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.block, fontSize: 30, lineHeight: 30, paddingTop: 2, color: ink }}>{tk.door.code}</Text>
          <Text style={{ fontFamily: F.monoBold, fontSize: 8, letterSpacing: 0.8, color: ink, opacity: 0.8 }}>№ {tk.serial}</Text>
        </View>
      </TicketStock>
    </Pressable>
  );
}
