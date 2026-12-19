import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Empty, IconBtn, Press, Segmented } from '@/components/kit';
import { TicketCard, TicketSkeleton } from '@/components/job/TicketCard';
import { Icon } from '@/components/Icon';
import { Status } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { useTickets } from '@/lib/queries';
import { useUI } from '@/store/ui';

const PAD = 22;

/** Tab · Chiptalar — the user's tickets: active ones first as tear-off tickets, past ones under "Oʻtgan". */
export default function Tickets() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const tickets = useTickets();
  const [tab, setTab] = useState(0);

  const { active, past } = useMemo(() => {
    const all = [...(tickets.data ?? [])];
    const by = (a: { createdAt: string }, b: { createdAt: string }) => +new Date(b.createdAt) - +new Date(a.createdAt);
    return {
      active: all.filter((x) => x.status === 'active').sort(by),
      past: all.filter((x) => x.status !== 'active').sort(by),
    };
  }, [tickets.data]);
  const list = tab === 0 ? active : past;
  const toCatalog = (cat = 0) => { useUI.getState().setCat(cat); router.navigate('/catalog'); };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <View style={{ paddingTop: 8, paddingHorizontal: PAD, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ gap: 4 }}>
          <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2.2, color: C.amber }}>{t('SIZNING KIRISHLARINGIZ')}</Text>
          <Text style={{ fontFamily: F.serif, fontSize: 32, lineHeight: 35, color: C.ink }}>{t('Chiptalar')}</Text>
        </View>
        <IconBtn icon="circle-help" onPress={() => router.push('/how')} label={t('Qanday ishlaydi')} />
      </View>

      <Segmented
        items={[`${t('Faol')}${active.length ? ` · ${active.length}` : ''}`, `${t('Oʻtgan')}${past.length ? ` · ${past.length}` : ''}`]}
        value={tab}
        onChange={setTab}
        style={{ marginTop: 16, marginHorizontal: PAD }}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: PAD, paddingTop: 18, paddingBottom: 30, gap: 14, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={tickets.isRefetching} onRefresh={() => { tickets.refetch(); }} tintColor={C.amber} colors={[C.amber]} />}
      >
        {tickets.isLoading ? (
          <View style={{ gap: 14 }}>{[0, 1, 2].map((i) => <TicketSkeleton key={i} />)}</View>
        ) : tickets.error ? (
          <Status error={tickets.error} onRetry={() => tickets.refetch()} />
        ) : list.length === 0 ? (
          tab === 0 ? (
            <View style={{ flex: 1, justifyContent: 'center', paddingBottom: 30 }}>
              <Empty
                icon="ticket"
                title={t('Hali faol chipta yoʻq')}
                text={t('Premium eshikda usta xatingizni qabul qilsa yoki ish kuniga yozilsangiz — chipta shu yerda paydo boʻladi.')}
                action={t('KATALOGGA')}
                onAction={() => toCatalog(0)}
              />
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                <Shortcut icon="door-open" label={t('Premium eshiklar')} color={C.amber} onPress={() => toCatalog(1)} />
                <Shortcut icon="wheat" label={t('Ish kunlari')} color={C.greenSoft} onPress={() => toCatalog(2)} />
              </View>
            </View>
          ) : (
            <Empty
              icon="ticket-check"
              title={t('Oʻtgan chiptalar yoʻq')}
              text={t('Ishlatilgan va bekor qilingan chiptalar shu yerda saqlanadi.')}
              style={{ flex: 1, justifyContent: 'center' }}
            />
          )
        ) : (<>
          {list.map((tk, i) => (
            <Animated.View key={tk.id} entering={FadeInDown.delay(Math.min(i, 8) * 40).duration(260)}>
              <TicketCard tk={tk} />
            </Animated.View>
          ))}
          <View style={{ flexDirection: 'row', gap: 8, paddingTop: 6, paddingHorizontal: 2 }}>
            <Icon name="info" size={13} color={C.dim} />
            <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 12, lineHeight: 18, color: C.dim }}>
              {tab === 0 ? t('Faol chiptani bosing — darvozada koʻrsatasiz.') : t('Chiptani bosing — tafsilotlar va ish haqi varaqasi.')}
            </Text>
          </View>
        </>)}
      </ScrollView>
    </View>
  );
}

function Shortcut({ icon, label, color, onPress }: { icon: string; label: string; color: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} style={{ flex: 1 }}>
      <View style={{ height: 64, borderRadius: 8, borderWidth: 1, borderColor: C.hair, backgroundColor: 'rgba(23,17,14,.6)', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 }}>
        <Icon name={icon} size={18} color={color} />
        <Text style={{ flex: 1, fontFamily: F.sansMedium, fontSize: 13, color: C.ink }}>{label}</Text>
        <Icon name="chevron-right" size={14} color={C.dim} />
      </View>
    </Press>
  );
}
