import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { Status, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { fmt } from '@/lib/format';
import { useDisputes } from '@/lib/queries';
import type { DisputeStatus } from '@/lib/types';

/** Status label + colour (dc_script DST). */
const DST: Record<DisputeStatus, [string, string]> = {
  yangi: ['YUBORILDI', '#e4b673'], korib: ['KOʻRILMOQDA', '#9fb4d8'], qaytarildi: ['QAYTARILDI', '#6cc093'],
  qisman: ['QISMAN QAYTARILDI', '#6cc093'], kochirildi: ['KOʻCHIRILDI', '#6cc093'], tolandi: ['TOʻLANDI', '#6cc093'],
  rad: ['RAD ETILDI', '#e07a6e'], bekor: ['BEKOR QILINDI', '#7d6c58'],
};
const STEPS = [['1', 'Ariza yozasiz'], ['2', 'Kotibiyat 24 soatda koʻradi'], ['3', 'Pul 1–3 kunda kartada']];
const MON = ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek'];
const dshort = (iso: string) => { const d = new Date(iso); return `${d.getDate()}-${MON[d.getMonth()]}`; };

/** Screen 43 · Nizo va qaytarish — design-ref/screens.html L319 */
export default function Disputes() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const q = useDisputes();
  const list = q.data ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <View style={{ paddingTop: 10, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Pressable hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}>
          <Icon name="arrow-left" size={22} />
        </Pressable>
        <Text style={{ fontFamily: F.serif, fontSize: 24, color: C.ink }}>{t('Nizo va qaytarish')}</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingTop: 16, paddingHorizontal: 22, paddingBottom: 40 + ins.bottom, gap: 16 }} showsVerticalScrollIndicator={false}>
        <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 22.4, color: C.muted }}>
          {t('Pul, sana yoki smena boʻyicha muammo boʻlsa — ariza yozing. Kotibiyat 24 soat ichida koʻrib chiqadi.')}
        </Text>

        {/* steps */}
        <View style={{ flexDirection: 'row', borderWidth: 1, borderColor: 'rgba(241,231,216,.1)' }}>
          {STEPS.map(([n, s], i) => (
            <View key={n} style={{ flex: 1, padding: 12, gap: 6, borderRightWidth: i < 2 ? 1 : 0, borderRightColor: 'rgba(241,231,216,.08)' }}>
              <Text style={{ fontFamily: F.serif, fontSize: 24, lineHeight: 26, color: C.amber }}>{n}</Text>
              <Text style={{ fontFamily: F.sans, fontSize: 11, lineHeight: 15.4, color: '#cbbba6' }}>{t(s)}</Text>
            </View>
          ))}
        </View>

        <Pressable onPress={() => { tap(); router.push('/dnew'); }}
          style={({ pressed }) => ({ height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: C.amber, opacity: pressed ? 0.85 : 1 })}>
          <Icon name="plus" size={15} color={C.onAmber} />
          <Text style={{ fontFamily: F.sansBold, fontSize: 12, letterSpacing: 2.16, color: C.onAmber }}>{t('YANGI SOʻROV')}</Text>
        </Pressable>

        <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.dim, paddingTop: 6 }}>{t('MENING SOʻROVLARIM')}</Text>

        {q.isLoading || q.error ? (
          <Status loading={q.isLoading} error={q.error} onRetry={() => q.refetch()} />
        ) : list.length === 0 ? (
          <Text style={{ fontFamily: F.serifItalic, fontSize: 17, lineHeight: 24, color: C.muted }}>
            {t('Hozircha soʻrovlar yoʻq. Muammo boʻlsa — yuqoridagi tugma orqali ariza yozing.')}
          </Text>
        ) : list.map((d) => {
          const [sn, sc] = DST[d.status] ?? DST.yangi;
          return (
            <Pressable key={d.id} onPress={() => { tap(); router.push(`/dview/${d.id}`); }}
              style={({ pressed }) => ({
                paddingVertical: 14, paddingHorizontal: 16, gap: 7, backgroundColor: '#15110e',
                borderWidth: 1, borderColor: 'rgba(241,231,216,.08)', opacity: pressed ? 0.8 : 1,
              })}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <Text style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.44, color: C.muted }}>{t(d.kind).toUpperCase()}</Text>
                <View style={{ paddingVertical: 3, paddingHorizontal: 7, borderWidth: 1, borderColor: sc }}>
                  <Text style={{ fontFamily: F.monoBold, fontSize: 9, color: sc }}>{t(sn)}</Text>
                </View>
              </View>
              <Text style={{ fontFamily: F.serif, fontSize: 19, lineHeight: 22, color: C.ink }}>{d.title}</Text>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontFamily: F.mono, fontSize: 11, color: C.dim }}>{d.id} · {dshort(d.createdAt)}</Text>
                <Text style={{ fontFamily: F.monoBold, fontSize: 11, color: C.amber }}>{fmt(d.amount)} {t('soʻm')}</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
