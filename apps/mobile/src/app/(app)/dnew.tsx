import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linear } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Stamp } from '@/components/Paper';
import { Btn, Status, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { fmt } from '@/lib/format';
import { K, useAct, useDisputes, useMe, useOrders } from '@/lib/queries';
import { useUI } from '@/store/ui';

const REAS = ['Pulni qaytarish', 'Sanani koʻchirish', 'Ish haqi xato', 'Usta / sifat', 'Boshqa'];
const LABEL = { fontFamily: F.monoBold, fontSize: 10, letterSpacing: 1.2, color: C.paperMuted } as const;

/** Paper textarea ruled every 26px (CSS repeating-linear-gradient … #cbb994 25px 26px). */
function Ruled({ value, onChange, rows, placeholder }: { value: string; onChange: (s: string) => void; rows: number; placeholder?: string }) {
  const h = rows * 26 + 12;
  return (
    <View style={{ height: h }}>
      {Array.from({ length: Math.floor(h / 26) }, (_, i) => (
        <View key={i} style={{ position: 'absolute', left: 0, right: 0, top: 25 + i * 26, height: 1, backgroundColor: '#cbb994' }} />
      ))}
      <TextInput
        value={value}
        onChangeText={onChange}
        multiline
        maxLength={1000}
        placeholder={placeholder}
        placeholderTextColor="rgba(43,32,22,.4)"
        textAlignVertical="top"
        style={{ flex: 1, paddingTop: 6, paddingBottom: 6, paddingHorizontal: 0, fontFamily: F.fell, fontSize: 16, lineHeight: 26, color: C.paperInk }}
      />
    </View>
  );
}

/** Screen 44 · Yangi soʻrov (ariza) — design-ref/screens.html L330 */
export default function DNew() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const say = useUI((s) => s.say);
  const p = useLocalSearchParams<{ orderId?: string; kind?: string }>();
  const me = useMe();
  const orders = useOrders();
  const disputes = useDisputes();
  const create = useAct(api.disputes.create, [K.disputes]);

  const list = orders.data ?? [];
  const [picked, setPicked] = useState<string | undefined>(p.orderId);
  const [reason, setReason] = useState(p.kind === 'booking' ? 2 : 0);
  const [text, setText] = useState('');

  const order = list.find((o) => o.id === picked) ?? list.find((o) => o.id === p.orderId) ?? list[0];
  const canSend = !!order && text.trim().length > 3;
  const memberNo = (me.data?.phone ?? '').replace(/\D/g, '').slice(-4).padStart(4, '0');
  const no = String((disputes.data?.length ?? 0) + 1).padStart(2, '0');

  const submit = () => {
    if (!order) return;
    if (!canSend) return say(t('Nima boʻlganini qisqacha yozing'));
    tap();
    create.mutate(
      { orderKind: order.kind, orderId: order.id, kind: REAS[reason], text: text.trim() },
      {
        onSuccess: (d) => {
          say(t('Soʻrov yuborildi — kotibiyat 24 soatda javob beradi'));
          router.replace(`/dview/${d.id}`);
        },
      },
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flex: 1, paddingTop: ins.top }}>
        <View style={{ paddingTop: 10, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Pressable hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace('/disputes'))}>
            <Icon name="arrow-left" size={22} />
          </Pressable>
          <Text style={{ fontFamily: F.serif, fontSize: 24, color: C.ink }}>{t('Yangi soʻrov')}</Text>
        </View>

        <ScrollView
          contentContainerStyle={{ paddingTop: 16, paddingHorizontal: 16, paddingBottom: 120 + ins.bottom }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {orders.isLoading || orders.error ? (
            <Status loading={orders.isLoading} error={orders.error} onRetry={() => orders.refetch()} />
          ) : (
            <View style={{ paddingTop: 22, paddingHorizontal: 18, paddingBottom: 24, gap: 18, boxShadow: '0 20px 30px -14px rgba(0,0,0,.8)' }}>
              <Linear stops={[[C.paper, 0], ['#eadbc0', 1]]} />
              <Stamp text={t('ARIZA')} color={C.red} rotate={6} size={13} style={{ position: 'absolute', top: 16, right: 16 }} />
              <Text style={{ fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.62, color: C.paperMuted }}>
                {t('KOTIBIYATGA · № {n}', { n: `${memberNo}-${no}` })}
              </Text>

              {list.length === 0 ? (
                <View style={{ gap: 14 }}>
                  <Text style={{ fontFamily: F.fell, fontSize: 17, lineHeight: 24, color: C.paperInk, paddingRight: 60 }}>
                    {t('Sizda hali toʻlov yoki smena yoʻq. Ariza faqat aniq buyurtma boʻyicha yoziladi.')}
                  </Text>
                  <Text style={{ fontFamily: F.fellItalic, fontSize: 13, lineHeight: 19.5, color: C.paperMuted }}>
                    {t('Savolingiz boʻlsa — kotibiyatga yozing.')}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Pressable onPress={() => { tap(); router.push('/chat'); }}
                      style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.paperLine }}>
                      <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.54, color: C.paperInk }}>{t('CHAT')}</Text>
                    </Pressable>
                    <Pressable onPress={() => { tap(); router.navigate('/catalog'); }}
                      style={{ flex: 1.4, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: C.paperInk }}>
                      <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.54, color: C.paper }}>{t('KATALOGGA')}</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (<>
                {/* 1 · order */}
                <View style={{ gap: 2 }}>
                  <Text style={[LABEL, { paddingBottom: 4 }]}>{t('1 · QAYSI BUYURTMA')}</Text>
                  {list.map((o) => {
                    const on = o.id === order?.id;
                    return (
                      <Pressable key={o.id} onPress={() => { tap(); setPicked(o.id); setReason(o.kind === 'payment' ? 0 : 2); }}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#d3c19f' }}>
                        <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: on ? 5 : 1.5, borderColor: C.red }} />
                        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                          <Text style={{ fontFamily: F.fell, fontSize: 17, lineHeight: 20.4, color: C.paperInk }}>{o.title}</Text>
                          <Text style={{ fontFamily: F.mono, fontSize: 11, color: C.paperMuted }}>{o.sub} · {fmt(o.amount)} {t('soʻm')}</Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>

                {/* 2 · reason */}
                <View style={{ gap: 8 }}>
                  <Text style={LABEL}>{t('2 · SABAB')}</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {REAS.map((r, i) => {
                      const on = i === reason;
                      return (
                        <Pressable key={r} onPress={() => { tap(); setReason(i); }}
                          style={{ height: 32, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: on ? C.paperInk : 'transparent', borderWidth: 1, borderColor: C.paperLine }}>
                          <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: on ? C.paper : C.paperInk }}>{t(r)}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* 3 · text */}
                <View style={{ gap: 6 }}>
                  <Text style={LABEL}>{t('3 · NIMA BOʻLDI?')}</Text>
                  <Ruled value={text} onChange={setText} rows={4} placeholder={t('Qisqa va aniq yozing: qachon, nima, qancha…')} />
                </View>

                <Text style={{ fontFamily: F.fellItalic, fontSize: 13, lineHeight: 19.5, color: C.paperMuted }}>
                  {t('Pul qaytarilsa, 1–3 bank kunida kartangizga tushadi. Qaror shu yerda va chatda koʻrinadi.')}
                </Text>
              </>)}
            </View>
          )}
        </ScrollView>

        {list.length > 0 && (
          <View style={{ position: 'absolute', left: 22, right: 22, bottom: 36 + ins.bottom / 2 }}>
            <Btn
              label={t('SOʻROVNI YUBORISH')}
              onPress={submit}
              loading={create.isPending}
              textStyle={{ letterSpacing: 2.16, color: canSend ? C.onAmber : C.dim }}
              style={{ backgroundColor: canSend ? C.amber : C.card }}
            />
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
