import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Radial } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Status, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { hm } from '@/lib/format';
import { K, useAct, useChat, useMe } from '@/lib/queries';
import type { ChatMessage } from '@/lib/types';
import { useUI } from '@/store/ui';

const QUICK = ['Xatim qayerda?', 'Pulni qaytarish', 'Sanani koʻchirish', 'Ish haqi kelmadi'];
const PHONE = '+998712000412';
const MF = ['YANVAR', 'FEVRAL', 'MART', 'APREL', 'MAY', 'IYUN', 'IYUL', 'AVGUST', 'SENTABR', 'OKTABR', 'NOYABR', 'DEKABR'];
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

type Bubble = { id: string; mine: boolean; text: string; at: Date };

/** Screen 42 · Kotibiyat chat — design-ref/screens.html L309 */
export default function Chat() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const me = useMe();
  const chat = useChat();
  const send = useAct(api.chat.send, [K.chat]);
  const [input, setInput] = useState('');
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
      id: 'greet', mine: false, at: greetAt,
      text: t('Assalomu alaykum, {name}! Bu — BirKun kotibiyati. Xat, toʻlov, smena yoki boshqa savol boʻlsa, shu yerga yozing.', { name: me.data?.name ?? '' }),
    },
    ...msgs.map((m) => ({ id: m.id, mine: m.from === 'user', text: m.text, at: new Date(m.createdAt) })),
  ];

  const today = dayKey(new Date());
  const dayLabel = (d: Date) => {
    const base = `${d.getDate()}-${t(MF[d.getMonth()])}`;
    return dayKey(d) === today ? `${t('BUGUN')} · ${base}` : base;
  };

  const doSend = (raw: string) => {
    const text = raw.trim();
    if (!text || send.isPending) return;
    tap();
    setInput('');
    const tmp: ChatMessage = { id: `tmp-${Date.now()}`, userId: '', from: 'user', text, createdAt: new Date().toISOString() };
    qc.setQueryData<ChatMessage[]>(K.chat, (old = []) => [...old, tmp]);
    send.mutate(text, {
      onError: () => {
        qc.setQueryData<ChatMessage[]>(K.chat, (old = []) => old.filter((m) => m.id !== tmp.id));
        setInput(text);
      },
    });
  };

  const call = () => {
    tap();
    Linking.openURL(`tel:${PHONE}`).catch(() => say(t('Kotibiyat: +998 71 200 04 12')));
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flex: 1, paddingTop: ins.top }}>
        {/* header */}
        <View style={{
          paddingTop: 8, paddingHorizontal: 18, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12,
          borderBottomWidth: 1, borderBottomColor: C.line,
        }}>
          <Pressable hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}>
            <Icon name="arrow-left" size={22} />
          </Pressable>
          <View style={{ width: 38, height: 38, borderRadius: 19, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            <Radial cx={0.35} cy={0.3} rx={0.8} ry={0.8} stops={[[C.wax, 0], [C.waxDark, 0.6], [C.waxDeep, 1]]} />
            <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 19, borderWidth: 3, borderColor: 'rgba(0,0,0,.15)' }} />
            <Text style={{ fontFamily: F.romanSemi, fontSize: 12, color: '#f3d6b0' }}>BK</Text>
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ fontFamily: F.sansBold, fontSize: 15, color: C.ink }}>{t('Kotibiyat')}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: C.greenSoft }} />
              <Text style={{ fontFamily: F.sans, fontSize: 11, color: C.greenSoft }}>{t('Onlayn · odatda 5 daqiqada')}</Text>
            </View>
          </View>
          <Pressable hitSlop={12} onPress={call}>
            <Icon name="phone" size={19} color={C.amber} />
          </Pressable>
        </View>

        {/* messages */}
        <ScrollView
          ref={scroll}
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', paddingTop: 14, paddingHorizontal: 16, paddingBottom: 8, gap: 12 }}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {chat.isLoading || chat.error
            ? <Status loading={chat.isLoading} error={chat.error} onRetry={() => chat.refetch()} />
            : bubbles.map((m, i) => {
              const prev = bubbles[i - 1];
              const sep = !prev || dayKey(prev.at) !== dayKey(m.at);
              const al = m.mine ? 'flex-end' : 'flex-start';
              return (
                <View key={m.id} style={{ gap: 12 }}>
                  {sep && (
                    <Text style={{ alignSelf: 'center', fontFamily: F.mono, fontSize: 10, letterSpacing: 1.4, color: C.dim }}>{dayLabel(m.at)}</Text>
                  )}
                  <View style={{ alignSelf: al, maxWidth: '82%', gap: 4 }}>
                    <View style={m.mine
                      ? { paddingVertical: 10, paddingHorizontal: 13, backgroundColor: 'rgba(228,182,115,.18)', borderRadius: 14, borderBottomRightRadius: 4 }
                      : { paddingVertical: 10, paddingHorizontal: 13, backgroundColor: C.paper, borderRadius: 14, borderBottomLeftRadius: 4 }}>
                      <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 21, color: m.mine ? C.ink : C.paperInk }}>{m.text}</Text>
                    </View>
                    <Text style={{ alignSelf: al, fontFamily: F.mono, fontSize: 10, color: C.dim }}>
                      {hm(m.at)} · {m.mine ? t('siz') : t('kotibiyat')}
                    </Text>
                  </View>
                </View>
              );
            })}
        </ScrollView>

        {/* quick replies */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
          style={{ flexGrow: 0 }} contentContainerStyle={{ paddingTop: 6, paddingHorizontal: 16, gap: 6 }}>
          {QUICK.map((q) => (
            <Pressable key={q} onPress={() => doSend(t(q))}
              style={{ height: 30, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 15, borderWidth: 1, borderColor: 'rgba(228,182,115,.35)' }}>
              <Text style={{ fontFamily: F.sansMedium, fontSize: 12, color: C.amber }}>{t(q)}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* composer */}
        <View style={{ paddingTop: 10, paddingHorizontal: 14, paddingBottom: Math.max(ins.bottom, 16), flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable hitSlop={8} onPress={() => { tap(); say(t('Surat yoki chek biriktirish')); }}>
            <Icon name="paperclip" size={19} color={C.muted} />
          </Pressable>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={t('Xabar yozing…')}
            placeholderTextColor={C.dim}
            returnKeyType="send"
            onSubmitEditing={() => doSend(input)}
            submitBehavior="submit"
            maxLength={1000}
            style={{ flex: 1, minWidth: 0, height: 44, paddingVertical: 0, paddingHorizontal: 16, borderRadius: 22, backgroundColor: C.surface2, color: C.ink, fontFamily: F.sans, fontSize: 14 }}
          />
          <Pressable onPress={() => doSend(input)}
            style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: C.amber, opacity: pressed ? 0.85 : 1 })}>
            <Icon name="arrow-up" size={18} color={C.onAmber} />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
