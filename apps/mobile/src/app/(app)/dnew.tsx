import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { StatusBar } from 'expo-status-bar';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KB_BEHAVIOR, REASONS, memberNo } from '@/lib/account';
import { Backdrop } from '@/components/v3/Backdrop';
import { BottomBar, Btn, Header, Skeleton, Status, Tap } from '@/components/v3';
import { AttachSlot, BAR_SPACE, Crumb, ImageViewer, PAD, Ring } from '@/components/v3/profile/kit';
import { dayText } from '@/components/v3/auth/words';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { fmt } from '@/lib/format';
import { pickPhoto } from '@/lib/photo';
import { K, useAct, useDisputes, useMe, useOrders } from '@/lib/queries';
import { useUI } from '@/store/ui';

const MIN_TEXT = 4;
const WEB_INPUT = Platform.OS === 'web' ? { outlineStyle: 'none' as never } : null;
const CARD = { marginHorizontal: PAD, borderRadius: 24, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}` } as const;

function Step({ n, title, done, right }: { n: number; title: string; done: boolean; right?: React.ReactNode }) {
  return (
    <View style={{ marginTop: 24, marginBottom: 10, marginHorizontal: PAD, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? P.ink : P.bone, borderWidth: done ? 0 : 1.5, borderColor: P.line }}>
        <Text style={{ fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: 11, color: done ? P.latte : P.meta }}>{n}</Text>
      </View>
      <Text style={{ flex: 1, fontFamily: TF.displaySemi, fontSize: 18, letterSpacing: -0.3, color: P.ink }}>{title}</Text>
      {right}
    </View>
  );
}

/** New dispute request in four steps: which order, what happened, details, proof. */
export default function DNew() {
  const t = useT();
  const ins = useSafeAreaInsets();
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
  const done = [!!order, true, textOk, !!attachment].filter(Boolean).length;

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

  const label = !order ? t('Buyurtmani tanlang') : !textOk ? t('Nima boʻlganini yozing') : t('Soʻrovni yuborish');

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <Backdrop kind="tiles" />
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={KB_BEHAVIOR}>
        <Header right={list.length ? (
          <Ring size={48} stroke={3} value={done / 4} color={P.ink} track={P.line}>
            <Text style={{ fontFamily: TF.bodySemi, fontVariant: 'tabular-nums', fontSize: 12, color: P.ink }}>{`${done}/4`}</Text>
          </Ring>
        ) : undefined}>
          <Crumb top={t('Nizo va qaytarish')} title={t('Yangi soʻrov')} />
        </Header>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: 8, paddingBottom: (list.length ? BAR_SPACE : 40) + ins.bottom }}>
          {orders.isLoading ? (
            <View style={{ padding: PAD, gap: 12 }}>
              <Skeleton h={26} w={200} />
              <Skeleton h={150} r={24} />
              <Skeleton h={90} r={24} />
            </View>
          ) : orders.error && !orders.data ? (
            <Status error={orders.error} onRetry={() => orders.refetch()} />
          ) : list.length === 0 ? (
            <Animated.View entering={FadeInDown.duration(240)} style={[CARD, { marginTop: 18, padding: 20, gap: 12 }]}>
              <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.meta }}>{t('KOTIBIYATGA · № {n}', { n: no })}</Text>
              <Text style={{ fontFamily: TF.displayMed, fontSize: 20, lineHeight: 26, color: P.ink }}>
                {t('Sizda hali toʻlov yoki smena yoʻq. Ariza faqat aniq buyurtma boʻyicha yoziladi.')}
              </Text>
              <Text style={{ fontFamily: TF.displayMed, fontSize: 13, lineHeight: 21, color: P.meta }}>{t('Savolingiz boʻlsa — kotibiyatga yozing.')}</Text>
              <View style={{ marginTop: 4, flexDirection: 'row', gap: 10 }}>
                <Btn kind="outline" label={t('Chat')} icon="message-circle" onPress={() => router.push('/chat')} style={{ flex: 1 }} showArrow={false} height={48} />
                <Btn label={t('Katalogga')} onPress={() => router.navigate('/catalog')} style={{ flex: 1 }} height={48} />
              </View>
            </Animated.View>
          ) : (
            <Animated.View entering={FadeInDown.duration(240)}>
              <Text style={{ marginTop: 10, marginHorizontal: PAD, fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.meta }}>{t('KOTIBIYATGA · № {n}', { n: no })}</Text>

              {/* 1 · order */}
              <Step n={1} title={t('Qaysi kun haqida?')} done={!!order} />
              <View style={CARD}>
                {list.map((o, i) => {
                  const on = o.id === order?.id;
                  return (
                    <Tap key={o.id} onPress={() => { setPicked(o.id); setReason(o.kind === 'payment' ? 0 : 2); }} role="radio" selected={on} label={o.title} scale={0.99}
                      style={{ minHeight: 64, paddingVertical: 10, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderTopColor: P.lineSoft }}>
                      <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: on ? 6 : 1.5, borderColor: on ? P.ink : P.faint }} />
                      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                        <Text numberOfLines={2} style={{ fontFamily: on ? TF.bodySemi : TF.bodyMed, fontSize: 15, lineHeight: 19, color: P.ink }}>{o.title}</Text>
                        <Text numberOfLines={1} style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.meta }}>
                          {[t(o.kind === 'payment' ? 'Premium' : 'Ish kuni'), dayText(o.sub.split(' · ')[1] ?? '', t), `${fmt(o.amount)} ${t('soʻm')}`].filter(Boolean).join(' · ')}
                        </Text>
                      </View>
                    </Tap>
                  );
                })}
              </View>

              {/* 2 · reason */}
              <Step n={2} title={t('Nima boʻldi?')} done />
              <View style={{ marginHorizontal: PAD, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {REASONS.map((r, i) => {
                  const on = i === reason;
                  return (
                    <Tap key={r} onPress={() => setReason(i)} role="radio" selected={on} label={t(r)}
                      style={{ height: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: on ? P.ink : P.white, borderWidth: on ? 0 : 1, borderColor: P.line }}>
                      <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: on ? P.onDark : P.ink }}>{t(r)}</Text>
                    </Tap>
                  );
                })}
              </View>

              {/* 3 · text */}
              <Step n={3} title={t('Batafsil yozing')} done={textOk}
                right={<Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: P.meta }}>{`${text.length}/1000`}</Text>} />
              <View style={[CARD, { padding: 16, borderWidth: tried && !textOk ? 1.5 : 0, borderColor: P.terra }]}>
                <TextInput value={text} onChangeText={setText} multiline maxLength={1000} textAlignVertical="top"
                  placeholder={t('Qisqa va aniq yozing: qachon, nima, qancha…')} placeholderTextColor={P.faint}
                  accessibilityLabel={t('Batafsil yozing')}
                  onFocus={() => setTimeout(() => scroll.current?.scrollTo({ y: 360, animated: true }), 250)}
                  style={{ minHeight: 110, padding: 0, fontFamily: TF.body, fontSize: 15, lineHeight: 22, color: P.ink, ...WEB_INPUT }} />
              </View>
              {tried && !textOk && (
                <Text style={{ marginTop: 8, marginHorizontal: PAD + 4, fontFamily: TF.bodyMed, fontSize: 12, color: P.terra }}>{t('Kamida 4 ta belgi yozing')}</Text>
              )}

              {/* 4 · proof */}
              <Step n={4} title={t('Isbot')} done={!!attachment}
                right={<Text style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{t('ixtiyoriy')}</Text>} />
              <View style={{ marginHorizontal: PAD }}>
                <AttachSlot uri={attachment} busy={picking} label={t('Chek yoki surat')}
                  onPick={attach} onRemove={() => setAttachment(null)} onView={() => setView(attachment)} />
              </View>

              <Text style={{ marginTop: 18, marginHorizontal: PAD + 4, fontFamily: TF.displayMed, fontSize: 14, lineHeight: 20, color: P.meta }}>
                {t('Pul qaytarilsa, 1–3 bank kunida kartangizga tushadi. Qaror shu yerda va chatda koʻrinadi.')}
              </Text>
            </Animated.View>
          )}
        </ScrollView>
        {list.length > 0 && (
          <BottomBar>
            <Btn label={label} icon="send" onPress={submit} loading={create.isPending} disabled={!canSend && tried} showArrow={false} />
          </BottomBar>
        )}
      </KeyboardAvoidingView>
      <ImageViewer uri={view} onClose={() => setView(null)} />
    </View>
  );
}
