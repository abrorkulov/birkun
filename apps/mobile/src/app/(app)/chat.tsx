import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Radial } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { IconBtn, Press, Skeleton } from '@/components/kit';
import { Status, tap } from '@/components/ui';
import { ImageViewer, KB_BEHAVIOR } from '@/components/profile/shared';
import { C, F, R } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { callPhone } from '@/lib/actions';
import { hm } from '@/lib/format';
import { pickPhoto } from '@/lib/photo';
import { K, useChat, useMe } from '@/lib/queries';
import type { ChatMessage } from '@/lib/types';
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
    <Press onPress={() => src && onOpen(src)} scale={0.97} style={{ width: 220, aspectRatio: src ? ar : 4 / 3, borderRadius: 10, overflow: 'hidden', backgroundColor: '#2a211b' }}>
      {src ? <Image
          source={{ uri: src }}
          style={{ width: 220, aspectRatio: ar }}
          contentFit="cover"
          transition={160}
          onLoad={(e) => { const { width, height } = e.source; if (width && height) setAr(Math.min(1.6, Math.max(0.65, width / height))); }}
        /> : <ActivityIndicator style={{ flex: 1 }} color={C.amber} />}
    </Press>
  );
}

/** Screen 42 · Kotibiyat chat — design-ref/screens.html L309 */
export default function Chat() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const me = useMe();
  const chat = useChat();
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
    tap();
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
    tap();
    setPicking(true);
    const uri = await pickPhoto().catch(() => null);
    setPicking(false);
    if (uri) setAttach(uri);
  };

  const canSend = !!input.trim() || !!attach;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={KB_BEHAVIOR}>
        {/* header */}
        <View style={{
          paddingTop: ins.top + 8, paddingHorizontal: 16, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12,
          borderBottomWidth: 1, borderBottomColor: C.line, backgroundColor: 'rgba(15,11,9,.96)',
        }}>
          <IconBtn icon="arrow-left" label={t('Orqaga')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} />
          <View style={{ width: 40, height: 40, borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            <Radial cx={0.35} cy={0.3} rx={0.8} ry={0.8} stops={[[C.wax, 0], [C.waxDark, 0.6], [C.waxDeep, 1]]} />
            <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 20, borderWidth: 3, borderColor: 'rgba(0,0,0,.15)' }} />
            <Text style={{ fontFamily: F.romanSemi, fontSize: 12, color: '#f3d6b0' }}>BK</Text>
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
            <Text style={{ fontFamily: F.serifSemi, fontSize: 20, lineHeight: 22, color: C.ink }}>{t('Kotibiyat')}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: C.greenSoft }} />
              <Text numberOfLines={1} style={{ fontFamily: F.sans, fontSize: 11, color: C.greenSoft }}>{t('Onlayn · odatda 5 daqiqada')}</Text>
            </View>
          </View>
          <IconBtn icon="phone" color={C.amber} label={t('Qoʻngʻiroq qilish')} onPress={() => callPhone(PHONE)} />
        </View>

        {/* messages */}
        <ScrollView
          ref={scroll}
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', paddingTop: 14, paddingHorizontal: 14, paddingBottom: 10, gap: 10 }}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          showsVerticalScrollIndicator={false}
        >
          {chat.isLoading ? (
            <View style={{ gap: 14 }}>
              <Skeleton w="62%" h={64} r={14} />
              <Skeleton w="48%" h={44} r={14} style={{ alignSelf: 'flex-end' }} />
              <Skeleton w="70%" h={56} r={14} />
            </View>
          ) : chat.error && !chat.data ? (
            <Status error={chat.error} onRetry={() => chat.refetch()} />
          ) : bubbles.map((m, i) => {
            const prev = bubbles[i - 1];
            const sep = !prev || dayKey(prev.at) !== dayKey(m.at);
            const mine = m.from === 'user';
            const grouped = !sep && prev && prev.from === m.from && m.at.getTime() - prev.at.getTime() < 5 * 60e3;
            return (
              <Animated.View key={m.id} entering={i > bubbles.length - 4 ? FadeInUp.duration(220) : undefined} style={{ gap: 10, marginTop: grouped ? -6 : 0 }}>
                {sep && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 }}>
                    <View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
                    <Text style={{ fontFamily: F.mono, fontSize: 10, letterSpacing: 1.4, color: C.dim }}>{dayLabel(m.at)}</Text>
                    <View style={{ flex: 1, height: 1, backgroundColor: C.line }} />
                  </View>
                )}
                {m.from === 'system' ? (
                  <View style={{ alignSelf: 'center', maxWidth: '88%', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: C.line, gap: 3 }}>
                    <Text style={{ fontFamily: F.serifItalic, fontSize: 15, lineHeight: 20, color: C.muted, textAlign: 'center' }}>{t(m.text)}</Text>
                    <Text style={{ fontFamily: F.mono, fontSize: 9, color: C.dim, textAlign: 'center' }}>{hm(m.at)} · {t('avtomatik javob')}</Text>
                  </View>
                ) : (
                  <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '84%', alignItems: mine ? 'flex-end' : 'flex-start', gap: 4 }}>
                    <View style={[{
                      borderRadius: 16, overflow: 'hidden', gap: 6,
                      padding: m.hasImage || m.image ? 4 : 0, paddingBottom: (m.hasImage || m.image) && m.text ? 0 : (m.hasImage || m.image) ? 4 : 0,
                    }, mine
                      ? { backgroundColor: 'rgba(228,182,115,.16)', borderWidth: 1, borderColor: 'rgba(228,182,115,.28)', borderBottomRightRadius: grouped ? 16 : 4 }
                      : { backgroundColor: C.paper, borderBottomLeftRadius: grouped ? 16 : 4 },
                    m.state === 'failed' && { borderColor: C.redPale }]}>
                      {(!!m.image || m.hasImage) && <ChatImage id={m.id} uri={m.image} onOpen={setView} />}
                      {(!!m.text || (!m.image && !m.hasImage)) && (
                        <View style={{ paddingTop: m.image || m.hasImage ? 2 : 10, paddingBottom: 8, paddingHorizontal: 13, gap: 3 }}>
                          {!!m.text && <Text style={{ fontFamily: F.sans, fontSize: 14.5, lineHeight: 21, color: mine ? C.ink : C.paperInk }}>{m.text}</Text>}
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-end' }}>
                            <Text style={{ fontFamily: F.mono, fontSize: 9.5, color: mine ? C.dim : C.paperMuted }}>{hm(m.at)}</Text>
                            {mine && (m.state === 'sending'
                              ? <Icon name="hourglass" size={10} color={C.dim} />
                              : m.state !== 'failed' && <Icon name="check" size={11} color={C.amber} />)}
                          </View>
                        </View>
                      )}
                    </View>
                    {m.state === 'failed' && (
                      <View style={{ flexDirection: 'row', gap: 14 }}>
                        <Pressable hitSlop={8} onPress={() => retry(m.id)}>
                          <Text style={{ fontFamily: F.sansBold, fontSize: 11, color: C.redPale }}>{t('Yuborilmadi · qayta urinish')}</Text>
                        </Pressable>
                        <Pressable hitSlop={8} onPress={() => drop(m.id)}>
                          <Icon name="x" size={14} color={C.dim} />
                        </Pressable>
                      </View>
                    )}
                  </View>
                )}
              </Animated.View>
            );
          })}
        </ScrollView>

        {/* quick replies */}
        {!attach && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
            style={{ flexGrow: 0 }} contentContainerStyle={{ paddingTop: 6, paddingHorizontal: 14, gap: 6 }}>
            {[t('Xatim qayerda?'), t('Pulni qaytarish'), t('Sanani koʻchirish'), t('Ish haqi kelmadi')].map((q) => (
              <Press key={q} onPress={() => doSend(q, null)} scale={0.95}
                style={{ height: 32, paddingHorizontal: 13, justifyContent: 'center', borderRadius: 16, borderWidth: 1, borderColor: 'rgba(228,182,115,.35)', backgroundColor: 'rgba(228,182,115,.05)' }}>
                <Text style={{ fontFamily: F.sansMedium, fontSize: 12, color: C.amber }}>{q}</Text>
              </Press>
            ))}
          </ScrollView>
        )}

        {/* attachment preview */}
        {!!attach && (
          <Animated.View entering={FadeInDown.duration(200)} style={{ marginHorizontal: 14, marginTop: 6, padding: 8, gap: 10, flexDirection: 'row', alignItems: 'center', borderRadius: R.md, backgroundColor: C.surface2, borderWidth: 1, borderColor: C.hair }}>
            <Press onPress={() => setView(attach)} style={{ width: 52, height: 52, borderRadius: 8, overflow: 'hidden' }}>
              <Image source={{ uri: attach }} style={{ width: 52, height: 52 }} contentFit="cover" />
            </Press>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: C.ink }}>{t('Rasm biriktirildi')}</Text>
              <Text style={{ fontFamily: F.sans, fontSize: 11, color: C.dim }}>{t('Izoh yozing yoki shunchaki yuboring')}</Text>
            </View>
            <IconBtn icon="x" size={32} label={t('Olib tashlash')} onPress={() => setAttach(null)} />
          </Animated.View>
        )}

        {/* composer */}
        <View style={{ paddingTop: 10, paddingHorizontal: 12, paddingBottom: Math.max(ins.bottom, 12) + 4, flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
          <IconBtn icon="paperclip" size={44} color={attach ? C.amber : C.muted} active={!!attach} label={t('Surat yoki chek biriktirish')} onPress={attachPhoto} />
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={t('Xabar yozing…')}
            placeholderTextColor={C.dim}
            multiline
            submitBehavior={Platform.OS === 'web' ? 'submit' : 'newline'}
            onSubmitEditing={Platform.OS === 'web' ? () => doSend(input) : undefined}
            maxLength={1000}
            {...(Platform.OS === 'web' ? ({ rows: 1 } as object) : null)}
            style={{
              flex: 1, minWidth: 0, minHeight: 44, maxHeight: 120, paddingTop: 12, paddingBottom: 12, paddingHorizontal: 16, borderRadius: 22,
              backgroundColor: C.surface2, borderWidth: 1, borderColor: C.hair, color: C.ink, fontFamily: F.sans, fontSize: 14, lineHeight: 19,
              ...(Platform.OS === 'web' ? { outlineStyle: 'none' as never } : null),
            }}
          />
          <Press onPress={() => doSend(input)} disabled={!canSend} scale={0.9} accessibilityLabel={t('Yuborish')}
            style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: canSend ? C.amber : C.card }}>
            <Icon name="arrow-up" size={19} color={canSend ? C.onAmber : C.dim} />
          </Press>
        </View>
      </KeyboardAvoidingView>
      <ImageViewer uri={view} onClose={() => setView(null)} />
    </View>
  );
}
