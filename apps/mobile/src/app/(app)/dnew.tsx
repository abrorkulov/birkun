import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router, useLocalSearchParams } from 'expo-router';
import { Stamp } from '@/components/Paper';
import { Header, Skeleton } from '@/components/kit';
import { Btn, Radio, Status, tap } from '@/components/ui';
import {
  AttachSlot, FADEBAR_SPACE, FadeBar, ImageViewer, KB_BEHAVIOR, PaperChip, PaperSheet, PLABEL, REASONS, Ruled, memberNo,
} from '@/components/profile/shared';
import { C, F, R } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { fmt } from '@/lib/format';
import { pickPhoto } from '@/lib/photo';
import { K, useAct, useDisputes, useMe, useOrders } from '@/lib/queries';
import { useUI } from '@/store/ui';

const MIN_TEXT = 4;

/** Screen 44 · Yangi soʻrov (ariza) — design-ref/screens.html L330 */
export default function DNew() {
  const t = useT();
  const say = useUI((s) => s.say);
  const p = useLocalSearchParams<{ orderId?: string; kind?: string }>();
  const me = useMe();
  const orders = useOrders();
  const disputes = useDisputes();
  const create = useAct(api.disputes.create, [K.disputes]);
  const scroll = useRef<ScrollViewInstance>(null);

  const list = orders.data ?? [];
  const [picked, setPicked] = useState<string | undefined>(p.orderId);
  const [reason, setReason] = useState(p.kind === 'booking' ? 2 : 0);
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [tried, setTried] = useState(false);
  const [view, setView] = useState<string | null>(null);

  const order = list.find((o) => o.id === picked) ?? list[0];
  const textOk = text.trim().length >= MIN_TEXT;
  const canSend = !!order && textOk;
  const no = `${memberNo(me.data?.phone)}-${String((disputes.data?.length ?? 0) + 1).padStart(2, '0')}`;

  const attach = async () => {
    if (picking) return;
    setPicking(true);
    const uri = await pickPhoto().catch(() => null);
    setPicking(false);
    if (uri) setAttachment(uri);
  };

  const submit = () => {
    if (!order || create.isPending) return;
    setTried(true);
    if (!textOk) {
      scroll.current?.scrollToEnd({ animated: true });
      return say(t('Nima boʻlganini qisqacha yozing'));
    }
    create.mutate(
      { orderKind: order.kind, orderId: order.id, kind: REASONS[reason], text: text.trim(), ...(attachment ? { attachment } : {}) },
      {
        onSuccess: (d) => {
          say(t('Soʻrov yuborildi — kotibiyat 24 soatda javob beradi'));
          router.replace(`/dview/${d.id}`);
        },
      },
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={KB_BEHAVIOR}>
        <Header title={t('Yangi soʻrov')} />
        <ScrollView
          ref={scroll}
          contentContainerStyle={{ paddingTop: 18, paddingHorizontal: 16, paddingBottom: (list.length ? FADEBAR_SPACE : 30) + 20 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {orders.isLoading ? (
            <Skeleton h={460} r={R.xs} />
          ) : orders.error && !orders.data ? (
            <Status error={orders.error} onRetry={() => orders.refetch()} />
          ) : (
            <Animated.View entering={FadeInDown.duration(260)}>
              <PaperSheet>
                <Stamp text={t('ARIZA')} color={C.red} rotate={6} size={13} style={{ position: 'absolute', top: 16, right: 16 }} />
                <Text style={PLABEL}>{t('KOTIBIYATGA · № {n}', { n: no })}</Text>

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
                        style={{ flex: 1, height: 46, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.paperLine, borderRadius: R.xs }}>
                        <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.54, color: C.paperInk }}>{t('CHAT')}</Text>
                      </Pressable>
                      <Pressable onPress={() => { tap(); router.navigate('/catalog'); }}
                        style={{ flex: 1.4, height: 46, alignItems: 'center', justifyContent: 'center', backgroundColor: C.paperInk, borderRadius: R.xs }}>
                        <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.54, color: C.paper }}>{t('KATALOGGA')}</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (<>
                  {/* 1 · order */}
                  <View>
                    <Text style={[PLABEL, { paddingBottom: 4 }]}>{t('1 · QAYSI BUYURTMA')}</Text>
                    {list.map((o, i) => {
                      const on = o.id === order?.id;
                      return (
                        <Pressable key={o.id} onPress={() => { tap(); setPicked(o.id); setReason(o.kind === 'payment' ? 0 : 2); }}
                          accessibilityRole="radio" accessibilityState={{ checked: on }}
                          style={({ pressed }) => ({
                            flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11,
                            borderBottomWidth: i < list.length - 1 ? 1 : 0, borderBottomColor: '#d3c19f', opacity: pressed ? 0.7 : 1,
                          })}>
                          <Radio on={on} color={C.red} />
                          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                            <Text numberOfLines={2} style={{ fontFamily: F.fell, fontSize: 17, lineHeight: 21, color: C.paperInk }}>{o.title}</Text>
                            <Text style={{ fontFamily: F.mono, fontSize: 11, color: C.paperMuted }}>
                              {t(o.kind === 'payment' ? 'Premium' : 'Ish kuni')} · {o.sub.split(' · ')[1] ?? ''} · {fmt(o.amount)} {t('soʻm')}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>

                  {/* 2 · reason */}
                  <View style={{ gap: 8 }}>
                    <Text style={PLABEL}>{t('2 · SABAB')}</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      {REASONS.map((r, i) => <PaperChip key={r} label={t(r)} on={i === reason} onPress={() => setReason(i)} />)}
                    </View>
                  </View>

                  {/* 3 · text */}
                  <View style={{ gap: 6 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={PLABEL}>{t('3 · NIMA BOʻLDI?')}</Text>
                      <Text style={{ fontFamily: F.mono, fontSize: 10, color: C.paperMuted }}>{text.length}/1000</Text>
                    </View>
                    <Ruled value={text} onChange={setText} rows={4}
                      onFocus={() => setTimeout(() => scroll.current?.scrollTo({ y: 260, animated: true }), 250)}
                      placeholder={t('Qisqa va aniq yozing: qachon, nima, qancha…')} />
                    {tried && !textOk && (
                      <Text style={{ fontFamily: F.sansMedium, fontSize: 12, color: C.red }}>{t('Kamida 4 ta belgi yozing')}</Text>
                    )}
                  </View>

                  {/* 4 · attachment */}
                  <View style={{ gap: 8 }}>
                    <Text style={PLABEL}>{t('4 · ILOVA (IXTIYORIY)')}</Text>
                    <AttachSlot
                      uri={attachment} busy={picking} label={t('Chek yoki surat')}
                      onPick={attach} onRemove={() => setAttachment(null)} onView={() => setView(attachment)}
                    />
                  </View>

                  <Text style={{ fontFamily: F.fellItalic, fontSize: 13, lineHeight: 19.5, color: C.paperMuted }}>
                    {t('Pul qaytarilsa, 1–3 bank kunida kartangizga tushadi. Qaror shu yerda va chatda koʻrinadi.')}
                  </Text>
                </>)}
              </PaperSheet>
            </Animated.View>
          )}
        </ScrollView>

        {list.length > 0 && (
          <FadeBar>
            <Btn label={t('SOʻROVNI YUBORISH')} icon="send" onPress={submit} loading={create.isPending} disabled={!canSend && tried} />
          </FadeBar>
        )}
      </KeyboardAvoidingView>
      <ImageViewer uri={view} onClose={() => setView(null)} />
    </View>
  );
}
