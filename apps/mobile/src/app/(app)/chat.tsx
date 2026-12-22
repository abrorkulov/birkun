import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { KB_BEHAVIOR } from '@/lib/account';
import { tap } from '@/lib/haptics';
import { Backdrop } from '@/components/v3/Backdrop';
import { IconBtn, Skeleton, Status, Tap } from '@/components/v3';
import { Fill, ImageViewer, PAD } from '@/components/v3/profile/kit';
import { bigWord, shiftWindow } from '@/components/v3/work/helpers';
import { dayText } from '@/components/v3/auth/words';
import { G, P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { callPhone } from '@/lib/actions';
import { hm } from '@/lib/format';
import { pickPhoto } from '@/lib/photo';
import { K, useChat, useMe, useTickets } from '@/lib/queries';
import type { ChatMessage, Ticket } from '@/lib/types';
import { useUI } from '@/store/ui';

const PHONE = '+998712000412';
const MF = ['YANVAR', 'FEVRAL', 'MART', 'APREL', 'MAY', 'IYUN', 'IYUL', 'AVGUST', 'SENTABR', 'OKTABR', 'NOYABR', 'DEKABR'];
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const currentTime = () => Date.now();

type Bubble = {
  id: string; from: 'user' | 'admin' | 'system'; text: string; image?: string | null; hasImage?: boolean; at: Date;
  state?: 'sending' | 'failed';
};
type Pending = { id: string; text: string; image: string | null; at: Date; state: 'sending' | 'failed' };

/** Chat photo that keeps its own aspect ratio (clamped), tap → full screen. */
function ChatImage({ id, uri, onOpen }: { id: string; uri?: string | null; onOpen: (uri: string) => void }) {
  const t = useT();
  const [ar, setAr] = useState(4 / 3);
  const image = useQuery({
    queryKey: ['chat-image', id],
    queryFn: () => api.chat.image(id),
    enabled: !uri,
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
  });
  const src = uri ?? image.data?.image;
  return (
    <Tap onPress={() => src && onOpen(src)} label={t('Rasmni koʻrish')} style={{ width: 214, aspectRatio: src ? ar : 4 / 3, borderRadius: 17, overflow: 'hidden', backgroundColor: P.linen }}>
      {src ? <Image
          source={{ uri: src }}
          style={{ width: 214, aspectRatio: ar }}
          contentFit="cover"
          transition={160}
          onLoad={(e) => { const { width, height } = e.source; if (width && height) setAr(Math.min(1.6, Math.max(0.65, width / height))); }}
        /> : <ActivityIndicator style={{ flex: 1 }} color={P.coffee} />}
    </Tap>
  );
}

/** Chat with the secretariat: 5s polling, photos, failed-message retry, topic of the nearest day. */
export default function Chat() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const me = useMe();
  const chat = useChat();
  const tickets = useTickets();
  const [input, setInput] = useState('');
  const [attach, setAttach] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [pending, setPending] = useState<Pending[]>([]);
  const [view, setView] = useState<string | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);

  const msgs = chat.data ?? [];
  const lastAdminId = [...msgs].reverse().find((m) => m.from !== 'user')?.id;

  // mark as read on open and whenever a new secretariat message lands
  useEffect(() => {
    api.chat.seen().then(() => qc.invalidateQueries({ queryKey: K.me })).catch(() => {});
  }, [lastAdminId, qc]);

  const greetAt = me.data ? new Date(me.data.createdAt) : msgs[0] ? new Date(msgs[0].createdAt) : new Date();
  const bubbles: Bubble[] = [
    {
      id: 'greet', from: 'admin', at: greetAt,
      text: t('Assalomu alaykum, {name}! Bu — BirKun kotibiyati. Xat, toʻlov, smena yoki boshqa savol boʻlsa, shu yerga yozing.', { name: me.data?.name ?? '' }),
    },
    ...msgs.map((m) => ({ id: m.id, from: m.from, text: m.text, image: m.image, hasImage: m.hasImage, at: new Date(m.createdAt) })),
    ...pending.map((p) => ({ id: p.id, from: 'user' as const, text: p.text, image: p.image, at: p.at, state: p.state })),
  ];

  const today = new Date();
  const yesterday = new Date(today.getTime() - 864e5);
  const dayLabel = (d: Date) => {
    const base = `${d.getDate()}-${t(MF[d.getMonth()])}`;
    if (dayKey(d) === dayKey(today)) return `${t('BUGUN')} · ${base}`;
    if (dayKey(d) === dayKey(yesterday)) return `${t('KECHA')} · ${base}`;
    return d.getFullYear() === today.getFullYear() ? base : `${base} ${d.getFullYear()}`;
  };

  const deliver = (p: Pending) => {
    setPending((list) => list.map((x) => (x.id === p.id ? { ...x, state: 'sending' } : x)));
    api.chat.send(p.text, p.image ?? undefined)
      .then((msg) => {
        qc.setQueryData<ChatMessage[]>(K.chat, (old = []) => (old.some((m) => m.id === msg.id) ? old : [...old, msg]));
        setPending((list) => list.filter((x) => x.id !== p.id));
        qc.invalidateQueries({ queryKey: K.chat });
      })
      .catch((e) => {
        setPending((list) => list.map((x) => (x.id === p.id ? { ...x, state: 'failed' } : x)));
        say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi'));
      });
  };

  const doSend = (raw: string, image: string | null = attach) => {
    const text = raw.trim();
    if (!text && !image) return;
    setInput('');
    setAttach(null);
    const at = new Date(currentTime());
    const p: Pending = { id: `tmp-${at.getTime()}`, text, image, at, state: 'sending' };
    setPending((list) => [...list, p]);
    deliver(p);
  };

  const retry = (id: string) => {
    const p = pending.find((x) => x.id === id);
    if (p) { tap(); deliver(p); }
  };
  const drop = (id: string) => setPending((list) => list.filter((x) => x.id !== id));

  const attachPhoto = async () => {
    if (picking) return;
    setPicking(true);
    const uri = await pickPhoto().catch(() => null);
    setPicking(false);
    if (uri) setAttach(uri);
  };

  // the nearest upcoming day is almost always what the question is about
  const tlist = tickets.data;
  const topic = useMemo(() => {
    const at = (x: Ticket) => +(shiftWindow(x.door, x)?.start ?? new Date(x.createdAt));
    return (tlist ?? []).filter((x) => x.status === 'active').sort((a, b) => at(a) - at(b))[0];
  }, [tlist]);

  const canSend = !!input.trim() || !!attach;

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <Backdrop kind="things" />
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={KB_BEHAVIOR}>
        {/* header */}
        <View style={{ paddingTop: ins.top + 8, paddingHorizontal: PAD, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: P.hairline }}>
          <IconBtn icon="arrow-left" label={t('Orqaga')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} />
          <View style={{ width: 44, height: 44, borderRadius: 22, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            <Fill color={G.premium} />
            <Text style={{ fontFamily: TF.displayMed, fontSize: 19, lineHeight: 26, color: P.latte }}>b.</Text>
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
            <Text accessibilityRole="header" style={{ fontFamily: TF.bodySemi, fontSize: 16, color: P.ink }}>{t('Kotibiyat')}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 3 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: P.coffee, boxShadow: `0 0 0 3px ${P.latte}` }} />
              <Text numberOfLines={1} style={{ flex: 1, fontFamily: TF.body, fontSize: 12, color: P.ink2 }}>{t('Onlayn · odatda 5 daqiqada')}</Text>
            </View>
          </View>
          <IconBtn icon="phone" label={t('Qoʻngʻiroq qilish')} onPress={() => callPhone(PHONE)} />
        </View>

        {/* what the talk is about */}
        {!!topic && (
          <View style={{ marginTop: 10, marginHorizontal: PAD, height: 48, borderRadius: 24, backgroundColor: P.linen, paddingLeft: 14, paddingRight: 8, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Icon name="ticket" size={16} color={P.coffee} />
            <Text numberOfLines={1} style={{ flex: 1, fontFamily: TF.body, fontSize: 13, color: P.ink2 }}>
              <Text style={{ fontFamily: TF.bodySemi, color: P.ink }}>{t('Mavzu:')}</Text>
              {` ${t('Chipta № {n}', { n: topic.serial.replace(/\D/g, '').slice(-4) || topic.serial })} · ${t(bigWord(topic.door))} · ${dayText(topic.dateLabel, t)}`}
            </Text>
            <Tap onPress={() => router.push(`/${topic.kind === 'premium' ? 'pticket' : 'jticket'}/${topic.id}`)} label={t('Ochish')} style={{ height: 32, borderRadius: 16, paddingHorizontal: 13, justifyContent: 'center', backgroundColor: P.white }}>
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.ink }}>{t('Ochish')}</Text>
            </Tap>
          </View>
        )}

        {/* messages */}
        <View style={{ flex: 1 }}>
          <ScrollView
            ref={scroll}
            style={{ flex: 1 }}
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', paddingTop: 22, paddingHorizontal: PAD, paddingBottom: 10, gap: 8 }}
            onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            showsVerticalScrollIndicator={false}
          >
            {chat.isLoading ? (
              <View style={{ gap: 12 }}>
                <Skeleton w="62%" h={64} r={22} />
                <Skeleton w="48%" h={44} r={22} style={{ alignSelf: 'flex-end' }} />
                <Skeleton w="70%" h={56} r={22} />
              </View>
            ) : chat.error && !chat.data ? (
              <Status error={chat.error} onRetry={() => chat.refetch()} />
            ) : bubbles.map((m, i) => {
              const prev = bubbles[i - 1];
              const next = bubbles[i + 1];
              const near = (a: Bubble, b?: Bubble) => !!b && dayKey(a.at) === dayKey(b.at) && a.from === b.from && Math.abs(a.at.getTime() - b.at.getTime()) < 5 * 60e3;
              const sep = !prev || dayKey(prev.at) !== dayKey(m.at);
              const mine = m.from === 'user';
              const last = !near(m, next); // time only under the last bubble of a run
              const pic = !!m.image || !!m.hasImage;
              return (
                <Animated.View key={m.id} entering={i > bubbles.length - 4 ? FadeInUp.duration(220) : undefined} style={{ gap: 8, marginTop: near(m, prev) ? -4 : 0 }}>
                  {sep && (
                    <View style={{ alignSelf: 'center', height: 26, borderRadius: 13, paddingHorizontal: 12, marginVertical: 6, justifyContent: 'center', backgroundColor: P.linen }}>
                      <Text style={{ fontFamily: TF.bodySemi, fontSize: 11, letterSpacing: 0.2, color: P.ink2 }}>{dayLabel(m.at)}</Text>
                    </View>
                  )}
                  {m.from === 'system' ? (
                    <View style={{ marginVertical: 6, marginHorizontal: 24, gap: 3 }}>
                      <Text style={{ fontFamily: TF.displayMed, fontSize: 14, lineHeight: 21, color: P.ink2, textAlign: 'center' }}>{t(m.text)}</Text>
                      <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 10, color: P.meta, textAlign: 'center' }}>{hm(m.at)} · {t('avtomatik javob')}</Text>
                    </View>
                  ) : (
                    <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '82%', alignItems: mine ? 'flex-end' : 'flex-start', gap: 4 }}>
                      <View style={{
                        borderRadius: 22, overflow: 'hidden', padding: pic ? 6 : 0, backgroundColor: mine ? P.ink : P.white,
                        borderBottomRightRadius: mine && last ? 6 : 22, borderBottomLeftRadius: !mine && last ? 6 : 22,
                        borderWidth: m.state === 'failed' ? 1.5 : 0, borderColor: P.danger,
                        boxShadow: mine ? undefined : `0 1px 0 ${P.hairline}`, opacity: m.state === 'sending' ? 0.75 : 1,
                      }}>
                        {pic && <ChatImage id={m.id} uri={m.image} onOpen={setView} />}
                        {!!m.text && (
                          <Text style={{ maxWidth: pic ? 214 : undefined, paddingTop: pic ? 9 : 11, paddingBottom: pic ? 7 : 11, paddingHorizontal: pic ? 9 : 14, fontFamily: TF.body, fontSize: 15, lineHeight: 21, color: mine ? P.onDark : P.ink }}>{m.text}</Text>
                        )}
                      </View>
                      {m.state === 'failed' ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                          <Pressable hitSlop={10} onPress={() => retry(m.id)} accessibilityRole="button">
                            <Text style={{ fontFamily: TF.bodySemi, fontSize: 12, color: P.danger }}>{t('Yuborilmadi · qayta urinish')}</Text>
                          </Pressable>
                          <Pressable hitSlop={10} onPress={() => drop(m.id)} accessibilityRole="button" accessibilityLabel={t('Olib tashlash')}>
                            <Icon name="x" size={14} color={P.meta} />
                          </Pressable>
                        </View>
                      ) : last && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6 }}>
                          <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 10, color: P.meta }}>{mine ? hm(m.at) : `${t('Kotibiyat')} · ${hm(m.at)}`}</Text>
                          {mine && <Icon name={m.state === 'sending' ? 'hourglass' : 'check'} size={11} color={m.state === 'sending' ? P.meta : P.coffee} />}
                        </View>
                      )}
                    </View>
                  )}
                </Animated.View>
              );
            })}
          </ScrollView>
          <LinearGradient pointerEvents="none" colors={[P.bone, 'rgba(247,242,234,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 28 }} />
        </View>

        {/* quick replies */}
        {!attach && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
            style={{ flexGrow: 0 }} contentContainerStyle={{ paddingTop: 6, paddingHorizontal: PAD, gap: 8 }}>
            {[t('Xatim qayerda?'), t('Pulni qaytarish'), t('Sanani koʻchirish'), t('Ish haqi kelmadi')].map((q) => (
              <Tap key={q} onPress={() => doSend(q, null)} label={q} scale={0.95}
                style={{ height: 38, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 19, borderWidth: 1, borderColor: P.line, backgroundColor: P.white }}>
                <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.ink }}>{q}</Text>
              </Tap>
            ))}
          </ScrollView>
        )}

        {/* attachment preview */}
        {!!attach && (
          <Animated.View entering={FadeInDown.duration(200)} style={{ marginHorizontal: PAD, marginTop: 6, padding: 8, gap: 12, flexDirection: 'row', alignItems: 'center', borderRadius: 22, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}` }}>
            <Tap onPress={() => setView(attach)} label={t('Rasmni koʻrish')} style={{ width: 52, height: 52, borderRadius: 16, overflow: 'hidden' }}>
              <Image source={{ uri: attach }} style={{ width: 52, height: 52 }} contentFit="cover" />
            </Tap>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{t('Rasm biriktirildi')}</Text>
              <Text style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{t('Izoh yozing yoki shunchaki yuboring')}</Text>
            </View>
            <IconBtn icon="x" tone="cream" label={t('Olib tashlash')} onPress={() => setAttach(null)} />
          </Animated.View>
        )}

        {/* composer */}
        <View style={{ paddingTop: 10, paddingHorizontal: PAD, paddingBottom: Math.max(ins.bottom, 12) + 8, flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
          <Tap onPress={attachPhoto} label={t('Surat yoki chek biriktirish')} scale={0.92} style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: attach ? P.coffee : P.line, alignItems: 'center', justifyContent: 'center' }}>
            {picking ? <ActivityIndicator color={P.coffee} /> : <Icon name="paperclip" size={19} color={P.ink} />}
          </Tap>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={t('Kotibiyatga yozing…')}
            placeholderTextColor="#9C8775"
            accessibilityLabel={t('Xabar yozing…')}
            multiline
            submitBehavior={Platform.OS === 'web' ? 'submit' : 'newline'}
            onSubmitEditing={Platform.OS === 'web' ? () => doSend(input) : undefined}
            maxLength={1000}
            {...(Platform.OS === 'web' ? ({ rows: 1 } as object) : null)}
            style={{
              flex: 1, minWidth: 0, minHeight: 48, maxHeight: 124, paddingTop: 14, paddingBottom: 14, paddingHorizontal: 18, borderRadius: 24,
              backgroundColor: P.white, color: P.ink, fontFamily: TF.body, fontSize: 15, lineHeight: 20,
              ...(Platform.OS === 'web' ? { outlineStyle: 'none' as never } : null),
            }}
          />
          <Tap onPress={() => doSend(input)} disabled={!canSend} scale={0.9} label={t('Yuborish')}
            style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: canSend ? P.ink : P.onDark3 }}>
            <Icon name="arrow-up" size={20} color={P.onDark} />
          </Tap>
        </View>
      </KeyboardAvoidingView>
      <ImageViewer uri={view} onClose={() => setView(null)} />
    </View>
  );
}
