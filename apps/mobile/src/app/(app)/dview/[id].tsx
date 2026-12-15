import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linear, Radial } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Status, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { fmt } from '@/lib/format';
import { K, useAct, useDispute } from '@/lib/queries';
import type { DisputeStatus } from '@/lib/types';
import { useUI } from '@/store/ui';

/** Status label + colour (dc_script DST). */
const DST: Record<DisputeStatus, [string, string]> = {
  yangi: ['YUBORILDI', '#e4b673'], korib: ['KOʻRILMOQDA', '#9fb4d8'], qaytarildi: ['QAYTARILDI', '#6cc093'],
  qisman: ['QISMAN QAYTARILDI', '#6cc093'], kochirildi: ['KOʻCHIRILDI', '#6cc093'], tolandi: ['TOʻLANDI', '#6cc093'],
  rad: ['RAD ETILDI', '#e07a6e'], bekor: ['BEKOR QILINDI', '#7d6c58'],
};
/** radial-gradient(100% 80% at 80% 0%, X, #0f0b09) tint per outcome */
const tint = (sc: string) => (sc === '#6cc093' ? '#163222' : sc === '#e07a6e' ? '#3d171a' : '#2a1d13');

/** Screen 45 · Soʻrov — design-ref/screens.html L346 */
export default function DView() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const say = useUI((s) => s.say);
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const q = useDispute(id);
  const cancel = useAct(api.disputes.cancel, [K.disputes, K.dispute(id)]);
  const d = q.data;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <View style={{ paddingTop: 10, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Pressable hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace('/disputes'))}>
          <Icon name="arrow-left" size={22} />
        </Pressable>
        <Text style={{ fontFamily: F.serif, fontSize: 24, color: C.ink }}>{t('Soʻrov {id}', { id })}</Text>
      </View>

      {!d ? (
        <Status loading={q.isLoading} error={q.error} onRetry={() => q.refetch()} />
      ) : (() => {
        const [sn, sc] = DST[d.status] ?? DST.yangi;
        const open = d.status === 'yangi' || d.status === 'korib';
        return (
          <ScrollView contentContainerStyle={{ paddingTop: 16, paddingHorizontal: 22, paddingBottom: 40 + ins.bottom, gap: 18 }} showsVerticalScrollIndicator={false}>
            {/* summary card */}
            <View style={{ paddingVertical: 22, paddingHorizontal: 20, gap: 8, borderWidth: 1, borderColor: 'rgba(241,231,216,.08)', overflow: 'hidden' }}>
              <Radial cx={0.8} cy={0} rx={1} ry={0.8} stops={[[tint(sc), 0], [C.bg, 1]]} />
              <Text style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.62, color: C.muted }}>{t(d.kind).toUpperCase()}</Text>
              <Text style={{ fontFamily: F.serif, fontSize: 26, lineHeight: 28.6, color: C.ink, paddingRight: 90 }}>{d.title}</Text>
              <Text style={{ fontFamily: F.monoBold, fontSize: 15, color: C.amber }}>{fmt(d.amount)} {t('soʻm')}</Text>
              <View style={{
                position: 'absolute', top: 22, right: 16, maxWidth: 96, paddingVertical: 5, paddingHorizontal: 8,
                borderWidth: 2, borderColor: sc, transform: [{ rotate: '-8deg' }],
              }}>
                <Text style={{ fontFamily: F.block, fontSize: 16, lineHeight: 16, letterSpacing: 1.6, color: sc, textAlign: 'center' }}>{t(sn)}</Text>
              </View>
            </View>

            {/* log */}
            <View>
              <Text style={{ fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.dim, paddingBottom: 10 }}>{t('JARAYON')}</Text>
              {d.log.map((l, i) => (
                <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ width: 14, alignItems: 'center' }}>
                    <View style={{ width: 9, height: 9, marginTop: 4, borderRadius: 4.5, backgroundColor: i === d.log.length - 1 ? sc : '#4d4237' }} />
                    <View style={{ position: 'absolute', top: 16, bottom: 0, width: 1, backgroundColor: 'rgba(241,231,216,.12)' }} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0, gap: 3, paddingBottom: 16 }}>
                    <Text style={{ fontFamily: F.mono, fontSize: 10, color: C.dim }}>{l.at}</Text>
                    <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 20.3, color: C.ink }}>{l.t}</Text>
                  </View>
                </View>
              ))}
            </View>

            {/* user's own words */}
            <View style={{ paddingVertical: 14, paddingHorizontal: 16, overflow: 'hidden' }}>
              <Linear angle={170} stops={[[C.paper, 0], [C.paper2, 1]]} />
              <Text style={{ fontFamily: F.fellItalic, fontSize: 15, lineHeight: 22.5, color: C.paperInk }}>“{d.text}”</Text>
            </View>

            <View style={{ gap: 10 }}>
              <Pressable onPress={() => { tap(); router.push('/chat'); }}
                style={({ pressed }) => ({ height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: C.amber, opacity: pressed ? 0.8 : 1 })}>
                <Icon name="message-circle" size={15} color={C.amber} />
                <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.76, color: C.amber }}>{t('KOTIBIYATGA YOZISH')}</Text>
              </Pressable>
              {open && (
                <Pressable
                  disabled={cancel.isPending}
                  onPress={() => { tap(); cancel.mutate(d.id, { onSuccess: () => say(t('Soʻrov bekor qilindi')) }); }}
                  style={{ alignSelf: 'center', padding: 8, opacity: cancel.isPending ? 0.5 : 1 }}>
                  <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: C.redPale }}>{t('Soʻrovni bekor qilish')}</Text>
                </Pressable>
              )}
            </View>
          </ScrollView>
        );
      })()}
    </View>
  );
}
