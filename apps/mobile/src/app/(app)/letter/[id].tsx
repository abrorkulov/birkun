import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { BottomBar, Btn, Empty, Header, Skeleton, Status, Tap } from '@/components/v3';
import { Meter, Quote } from '@/components/v3/premium/parts';
import { checkLetter, flexLine, useDates, usePremium } from '@/components/v3/premium/helpers';
import { discOf } from '@/components/v3/disc/art';
import { FLY_MS, SEALED_AT, SealScene } from '@/components/v3/disc/scenes';
import { useFrame } from '@/lib/frame';
import { isConflict } from '@/lib/premium';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { K, useDoor, useLetters } from '@/lib/queries';
import { useUI } from '@/store/ui';

const MAX = 1200;
const MIN = 40;
/** The design's sample letter, shown as the placeholder hint. */
const SAMPLE = 'yigirma yil davomida boshqalar taqdiri haqida qaror qabul qildim. Bolaligimda esa boshqa hayotni orzu qilardim. Sizdan bir narsa soʻrayman: menga bir kun qaror qabul qilish emas, unga ishonishni oʻrgating.';
/** Writing prompts: tapping one adds its opening words to the letter. */
const TIPS: [string, string][] = [
  ['Savolga javob', 'Savolingizga javobim: '],
  ['Bolalik orzusi', 'Bolaligimda men '],
  ['Nega aynan siz', 'Aynan sizga yozyapman, chunki '],
  ['Nimani oʻrganmoqchiman', 'Shu bir kunda oʻrganmoqchi boʻlganim — '],
];

function Check({ ok, label }: { ok: boolean; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }} accessible accessibilityLabel={label} accessibilityState={{ checked: ok }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: ok ? P.coffee : 'transparent', borderWidth: ok ? 0 : 1.5, borderColor: P.line }}>
        {ok && <Icon name="check" size={13} color={P.onDark} />}
      </View>
      <Text style={{ flex: 1, fontFamily: ok ? TF.bodySemi : TF.body, fontSize: 13, color: ok ? P.ink : P.meta }}>{label}</Text>
    </View>
  );
}

/** Letter to the master: date, prompts, sincerity meter, seal and send. */
export default function LetterScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const D = useDates();
  const qc = useQueryClient();
  const door = useDoor(id);
  const letters = useLetters();
  const body = useUI((s) => s.draftLetter[id] ?? '');
  const dateIdx = useUI((s) => s.draftDate[id] ?? 0);
  const setDraftLetter = useUI((s) => s.setDraftLetter);
  const setDraftDate = useUI((s) => s.setDraftDate);
  const say = useUI((s) => s.say);
  const flex = usePremium((s) => !!s.flex[id]);
  const toggleFlex = usePremium((s) => s.toggleFlex);
  const sealS = useSharedValue(1);
  const sealX = useSharedValue(0);
  const still = useReducedMotion();
  const { width: W, height: H } = useFrame();
  const [scene, setScene] = useState<'off' | 'seal' | 'away'>('off');
  const began = useRef(0);
  const sealStyle = useAnimatedStyle(() => ({ transform: [{ scale: sealS.value }, { translateX: sealX.value }] }));

  const send = useMutation({
    mutationFn: api.letters.send,
    onSuccess: (l) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      qc.invalidateQueries({ queryKey: K.letters });
      const go = () => { setDraftLetter(id, ''); router.replace(`/sealed/${l.id}`); };
      if (still) { go(); return; }
      // let the seal land before the envelope leaves, however fast the server was
      setTimeout(() => { setScene('away'); setTimeout(go, FLY_MS); }, Math.max(0, SEALED_AT - (Date.now() - began.current)));
    },
    onError: async (e) => {
      sealS.set(withSpring(1));
      setScene('off');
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
  const sent = scene === 'off' ? (letters.data ?? []).find((l) => l.doorId === id) : undefined; // our own new letter shows up while the scene plays
  if (!S || sent) {
    return (
      <View style={{ flex: 1, backgroundColor: P.bone }}>
        <StatusBar style="dark" />
        <Header />
        {sent ? (
          <Empty title={t('Bu ustaga xatingiz allaqachon yuborilgan')} text={t('Har bir ustaga faqat bitta xat yoziladi. Xatingiz holatini kuzating.')}
            action={t('Xatni koʻrish')} onAction={() => router.replace(`/sealed/${sent.id}`)} style={{ flex: 1, justifyContent: 'center' }} />
        ) : door.isLoading ? (
          <View style={{ padding: 22, gap: 14 }}>
            <Skeleton h={40} r={20} />
            <Skeleton h={110} r={24} />
            <Skeleton h={320} r={28} />
          </View>
        ) : (
          <Status error={door.error ?? new Error('Eshik topilmadi')} onRetry={() => door.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
        )}
      </View>
    );
  }

  const di = Math.min(dateIdx, Math.max(0, S.dates.length - 1));
  const date = S.dates[di];
  const c = checkLetter(body, S.quote);
  const short = c.len < MIN;
  const ps = flex ? flexLine(S, di) : '';
  const addTip = (s: string) => {
    const cur = body.replace(/\s+$/, '');
    const next = (cur ? `${cur}${/[.!?:]$/.test(cur) ? ' ' : '. '}` : '') + t(s);
    setDraftLetter(id, next.slice(0, MAX));
  };
  const seal = () => {
    if (send.isPending || scene !== 'off') return;
    if (short) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
      sealX.set(withSequence(withTiming(-8, { duration: 60 }), withTiming(8, { duration: 80 }), withTiming(0, { duration: 60 })));
      say(t('Xat kamida 40 belgidan iborat boʻlsin'));
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    sealS.set(withSequence(withTiming(0.94, { duration: 120, easing: Easing.out(Easing.quad) }), withSpring(1, { damping: 8 })));
    const text = body.trim();
    const full = ps && text.length + ps.length + 2 <= MAX ? `${text}\n\n${ps}` : text;
    Keyboard.dismiss();
    began.current = Date.now();
    if (!still) setScene('seal');
    send.mutate({ doorId: S.id, dateIdx: di, body: full });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: P.bone }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="dark" />
      <Header right={
        <Meter value={c.score / 100} size={52} stroke={5}>
          <Text style={{ fontFamily: TF.display, fontSize: 15, color: P.ink }} accessibilityLabel={t('Samimiylik: {n} ball', { n: c.score })}>{c.score}</Text>
        </Meter>
      }>
        <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: P.meta }}>{t('{m}ga', { m: S.masterShort || S.master })}</Text>
        <Text numberOfLines={1} style={{ fontFamily: TF.bodySemi, fontSize: 16, color: P.ink }}>{t('Xat')}{date ? ` · ${D.short(date)}` : ''}</Text>
      </Header>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: 14, paddingBottom: 150 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {S.dates.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 22, gap: 8 }}>
            {S.dates.map((d, i) => {
              const on = i === di;
              return (
                <Tap key={d.iso || i} onPress={() => setDraftDate(id, i)} role="radio" selected={on} label={D.full(d)}
                  style={{ height: 38, paddingHorizontal: 14, borderRadius: 19, justifyContent: 'center', backgroundColor: on ? P.ink : P.white, boxShadow: on ? undefined : `0 1px 0 ${P.hairline}` }}>
                  <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: on ? P.onDark : P.ink }}>{D.short(d)}</Text>
                </Tap>
              );
            })}
          </ScrollView>
        )}

        {!!S.quote && <Quote label={t('Usta savoli')} quote={S.quote} style={{ marginTop: 14, marginHorizontal: 22 }} />}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 22, gap: 8, paddingTop: 12 }}>
          {TIPS.map(([label, stem]) => (
            <Tap key={label} onPress={() => addTip(stem)} label={t(label)} style={{ height: 34, paddingHorizontal: 12, borderRadius: 17, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: P.linen }}>
              <Icon name="plus" size={13} color={P.coffee} />
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 13, color: P.ink }}>{t(label)}</Text>
            </Tap>
          ))}
        </ScrollView>

        <View style={{ marginTop: 12, marginHorizontal: 22, borderRadius: 28, backgroundColor: P.white, padding: 18, boxShadow: `0 1px 0 ${P.hairline}` }}>
          <Text style={{ fontFamily: TF.displayMed, fontSize: 20.5, lineHeight: 28, color: P.ink }}>{t('Hurmatli {m},', { m: S.master })}</Text>
          <TextInput
            value={body}
            onChangeText={(v) => setDraftLetter(id, v)}
            multiline
            maxLength={MAX}
            placeholder={t(SAMPLE)}
            placeholderTextColor={P.faint}
            accessibilityLabel={t('Xat matni')}
            textAlignVertical="top"
            style={[{ marginTop: 8, minHeight: 236, fontFamily: TF.body, fontSize: 15, lineHeight: 23, color: P.ink, padding: 0 }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]}
          />
          {!!ps && (
            <Tap onPress={() => toggleFlex(id)} label={t('P.S. qatorini olib tashlash')} style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 14, backgroundColor: P.bone }}>
              <Text style={{ flex: 1, fontFamily: TF.displayMed, fontSize: 14, lineHeight: 20, color: P.ink2 }}>{ps}</Text>
              <Icon name="x" size={14} color={P.meta} />
            </Tap>
          )}
          <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: P.lineSoft, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="eye-off" size={14} color={P.meta} />
            <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 12, color: P.meta }}>{t('Ismingiz usta tanlaguncha yashirin')}</Text>
            <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: body.length > MAX - 100 ? P.terra : P.meta }}>{body.length}/{MAX}</Text>
          </View>
        </View>

        <View style={{ marginTop: 16, marginHorizontal: 22, gap: 10 }}>
          <Check ok={c.answered} label={t('Usta savoliga javob berdingiz')} />
          <Check ok={c.why} label={t('Nega aynan siz — sabab bor')} />
          <Check ok={!short} label={short ? t('Kamida 40 belgi · yana {n}', { n: MIN - c.len }) : t('Kamida 40 belgi')} />
        </View>
        <Text style={{ marginTop: 14, marginHorizontal: 22, fontFamily: TF.body, fontSize: 12, lineHeight: 17, color: P.meta }}>{t('Qoralama saqlanadi — keyinroq davom ettirishingiz mumkin')}</Text>
      </ScrollView>

      <BottomBar>
        <Animated.View style={sealStyle}>
          <Btn label={send.isPending ? t('Muhrlanmoqda…') : t('Muhrlab yuborish')} icon="send" showArrow={false} loading={send.isPending}
            onPress={seal} style={short ? { backgroundColor: P.faint } : undefined} />
        </Animated.View>
      </BottomBar>
      {scene !== 'off' && <SealScene kind={discOf(S.icon)} width={W} height={H} away={scene === 'away'} />}
    </KeyboardAvoidingView>
  );
}
