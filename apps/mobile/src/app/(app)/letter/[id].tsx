import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Linear, Radial } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Status } from '@/components/ui';
import { Empty, Header, Press, Skeleton } from '@/components/kit';
import { MasterQuote, isConflict } from '@/components/premium/kit';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { K, useDoor, useLetters } from '@/lib/queries';
import { useUI } from '@/store/ui';
import { useFrame } from '@/lib/frame';

const MAX = 1200;
const MIN = 40;
/** Ruled paper geometry: every text line (greeting + body) is LH tall; rules sit on the baseline. */
const LH = 28;
const PAD_TOP = 22;
/** baseline offset inside a 28px line box for IM Fell 17–20px (measured on web + iOS) */
const BASE = 19;
const FOOT = 18;

/** Prototype's sample letter (dc_script LETTER) — shown as the placeholder hint. */
const SAMPLE = 'yigirma yil davomida boshqalar taqdiri haqida qaror qabul qildim. Bolaligimda esa boshqa hayotni orzu qilardim. Sizdan bir narsa soʻrayman: menga bir kun qaror qabul qilish emas, unga ishonishni oʻrgating.';

/** Writing prompts: tapping one adds its opening words to the letter. */
const TIPS: [string, string][] = [
  ['Savolga javob', 'Savolingizga javobim: '],
  ['Bolalik orzusi', 'Bolaligimda men '],
  ['Nega aynan siz', 'Aynan sizga yozyapman, chunki '],
  ['Nimani oʻrganmoqchiman', 'Shu bir kunda oʻrganmoqchi boʻlganim — '],
];

const ASeal = Animated.View;

/** Screen 42 · Letter to the master — design-ref/screens.html L187 */
export default function LetterScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const ins = useSafeAreaInsets();
  const { height: H } = useFrame();
  const qc = useQueryClient();
  const door = useDoor(id);
  const letters = useLetters();
  const body = useUI((s) => s.draftLetter[id] ?? '');
  const dateIdx = useUI((s) => s.draftDate[id] ?? 0);
  const setDraftLetter = useUI((s) => s.setDraftLetter);
  const say = useUI((s) => s.say);
  const [contentRows, setContentRows] = useState(0);
  const sealS = useSharedValue(1);
  const sealR = useSharedValue(0);
  const sealStyle = useAnimatedStyle(() => ({ transform: [{ scale: sealS.value }, { rotate: `${sealR.value}deg` }] }));

  const send = useMutation({
    mutationFn: api.letters.send,
    onSuccess: (l) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      qc.invalidateQueries({ queryKey: K.letters });
      setDraftLetter(id, '');
      router.replace(`/sealed/${l.id}`);
    },
    onError: async (e) => {
      sealS.value = withSpring(1);
      if (isConflict(e)) {
        // already wrote to this master: show that letter instead of a duplicate
        const all = await qc.fetchQuery({ queryKey: K.letters, queryFn: api.letters.list }).catch(() => []);
        const ex = all.find((l) => l.doorId === id);
        say(t('Bu ustaga xatingiz allaqachon yuborilgan'));
        if (ex) router.replace(`/sealed/${ex.id}`);
        return;
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      say(t(e instanceof Error ? e.message : 'Xatolik yuz berdi'));
    },
  });

  const S = door.data;
  const sent = (letters.data ?? []).find((l) => l.doorId === id);

  if (!S || sent) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <Header kicker={t('2-QADAM · XAT')} />
        {sent ? (
          <Empty icon="mail" title={t('Bu ustaga xatingiz allaqachon yuborilgan')} text={t('Har bir ustaga faqat bitta xat yoziladi. Xatingiz holatini kuzating.')}
            action={t('XATINGIZNI KOʻRISH')} onAction={() => router.replace(`/sealed/${sent.id}`)} style={{ flex: 1, justifyContent: 'center' }} />
        ) : door.isLoading ? (
          <View style={{ padding: 22, gap: 14 }}>
            <Skeleton h={90} r={2} />
            <Skeleton h={360} r={2} />
          </View>
        ) : (
          <Status error={door.error ?? new Error('Eshik topilmadi')} onRetry={() => door.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
        )}
      </View>
    );
  }

  const len = body.trim().length;
  const minRows = Math.max(7, Math.min(14, Math.floor((H - ins.top - ins.bottom - 520) / LH)));
  const rows = Math.max(minRows, contentRows);
  const paperH = PAD_TOP + (rows + 1) * LH + FOOT;
  const short = len < MIN;
  const near = body.length > MAX - 100;

  const addTip = (s: string) => {
    const cur = body.replace(/\s+$/, '');
    const next = (cur ? `${cur}${/[.!?:]$/.test(cur) ? ' ' : '. '}` : '') + t(s);
    setDraftLetter(id, next.slice(0, MAX));
  };

  const seal = () => {
    if (send.isPending) return;
    if (short) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      sealR.value = withSequence(withTiming(-8, { duration: 60 }), withTiming(8, { duration: 80 }), withTiming(0, { duration: 60 }));
      say(t('Xat kamida 40 belgidan iborat boʻlsin'));
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    // press the wax: squash, stamp, settle — then send
    sealS.value = withSequence(
      withTiming(0.7, { duration: 120, easing: Easing.out(Easing.quad) }),
      withTiming(1.25, { duration: 160 }),
      withSpring(1, { damping: 8 }),
    );
    sealR.value = withSequence(withTiming(-25, { duration: 120 }), withTiming(0, { duration: 260 }));
    setTimeout(() => send.mutate({ doorId: S.id, dateIdx, body: body.trim() }), 280);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Header kicker={t('2-QADAM · XAT')} right={
          <View style={{ height: 40, justifyContent: 'center' }}>
            <Text style={{ fontFamily: F.mono, fontSize: 11, color: C.dim }}>{S.dates[dateIdx] ? `${S.dates[dateIdx].ws}, ${+S.dates[dateIdx].d}-${S.dates[dateIdx].m.toLowerCase()}` : ''}</Text>
          </View>
        } />
        <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 22, marginTop: 14 }}>
          <View style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: C.amber }} />
          <View style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: C.amber }} />
        </View>

        {/* master's question */}
        {!!S.quote && <MasterQuote quote={S.quote} label={t('USTA SAVOLI')} sign={S.sign} style={{ marginTop: 16, marginHorizontal: 22 }} />}

        {/* writing prompts */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 14, gap: 8 }}>
          {TIPS.map(([label, start]) => (
            <Press key={label} onPress={() => addTip(start)} scale={0.95}
              style={{ height: 32, paddingHorizontal: 12, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: C.amberRing }}>
              <Icon name="plus" size={12} color={C.amber} />
              <Text style={{ fontFamily: F.sansMedium, fontSize: 12, color: C.amberSoft }}>{t(label)}</Text>
            </Press>
          ))}
        </ScrollView>

        {/* lined letter paper — rules computed from the same line height as the text */}
        <View style={{ marginTop: 14, marginHorizontal: 14, height: paperH, paddingTop: PAD_TOP, paddingRight: 20, paddingLeft: 36, boxShadow: '0 20px 30px -14px rgba(0,0,0,.8)' }}>
          <Linear stops={[[C.paper, 0], ['#eadbc0', 1]]} />
          {Array.from({ length: rows + 1 }, (_, i) => (
            <View key={i} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: PAD_TOP + i * LH + BASE, height: 1, backgroundColor: 'rgba(120,90,50,.2)' }} />
          ))}
          <View pointerEvents="none" style={{ position: 'absolute', left: 26, top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(142,27,23,.35)' }} />
          <Text numberOfLines={1} style={{ height: LH, fontFamily: F.fellItalic, fontSize: 20, lineHeight: LH, color: C.paperInk }}>
            {t('Hurmatli {m},', { m: S.master })}
          </Text>
          <TextInput
            value={body}
            onChangeText={(v) => setDraftLetter(S.id, v)}
            onContentSizeChange={(e) => setContentRows(Math.ceil((e.nativeEvent.contentSize.height - 2) / LH))}
            multiline
            scrollEnabled={false}
            maxLength={MAX}
            placeholder={t(SAMPLE)}
            placeholderTextColor="rgba(43,32,22,.3)"
            textAlignVertical="top"
            selectionColor={C.red}
            cursorColor={C.red}
            accessibilityLabel={t('Xat matni')}
            style={{
              height: rows * LH, margin: 0, padding: 0, paddingTop: 0, paddingBottom: 0, borderWidth: 0,
              fontFamily: F.fell, fontSize: 17, lineHeight: LH, color: C.paperInk,
              ...(Platform.OS === 'web' ? { outlineStyle: 'none' as never, resize: 'none' as never } : null),
            }}
          />
        </View>

        <View style={{ marginTop: 14, marginHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="eye-off" size={14} color={C.amber} />
          <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 12, color: C.muted }}>{t('Usta tanlamaguncha ismingiz yashirin')}</Text>
        </View>
        <View style={{ marginTop: 8, marginHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="pencil" size={14} color={C.amber} />
          <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 12, color: C.muted }}>{t('Qoralama saqlanadi — keyinroq davom ettirishingiz mumkin')}</Text>
        </View>
      </ScrollView>

      {/* seal CTA */}
      <View style={{ paddingHorizontal: 22, paddingTop: 10, paddingBottom: Math.max(ins.bottom, 14) + 12, backgroundColor: C.bg }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -30, height: 30 }}>
          <Linear stops={[['rgba(15,11,9,0)', 0], [C.bg, 1]]} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <View style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: C.line16, overflow: 'hidden' }}>
            <View style={{ width: `${Math.min(100, (len / MIN) * 100)}%`, height: 3, backgroundColor: short ? C.amber : C.greenSoft }} />
          </View>
          <Text style={{ fontFamily: F.sans, fontSize: 11, color: short ? C.amber : C.greenSoft }}>
            {short ? t('Yana {n} belgi', { n: MIN - len }) : t('Muhrlashga tayyor')}
          </Text>
          <Text style={{ fontFamily: F.mono, fontSize: 11, color: near ? C.redPale : C.dim }}>{body.length}/{MAX}</Text>
        </View>
        <Pressable onPress={seal} accessibilityRole="button" accessibilityState={{ disabled: short, busy: send.isPending }}
          style={({ pressed }) => ({
            height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, borderRadius: 2, overflow: 'hidden',
            opacity: pressed ? 0.9 : short ? 0.55 : 1,
          })}>
          <Linear stops={[['#a3231e', 0], ['#7d1713', 1]]} />
          {send.isPending ? <ActivityIndicator color="#f3d6b0" /> : (<>
            <ASeal style={[{ width: 26, height: 26, borderRadius: 13, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 2px rgba(243,214,176,.35), 0 2px 4px rgba(0,0,0,.4)' }, sealStyle]}>
              <Radial cx={0.35} cy={0.3} rx={0.95} ry={0.95} stops={[['#e0574a', 0], [C.waxDark, 1]]} />
              <Text style={{ fontFamily: F.romanSemi, fontSize: 8, color: '#f3d6b0' }}>BK</Text>
            </ASeal>
            <Text style={{ fontFamily: F.sansBold, fontSize: 12, letterSpacing: 2.4, color: '#f3d6b0' }}>{t('MUHRLASH VA YUBORISH')}</Text>
          </>)}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
