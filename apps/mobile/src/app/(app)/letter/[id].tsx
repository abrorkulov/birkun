import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Linear, Radial } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Status, TopBar, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { K, useAct, useDoor } from '@/lib/queries';
import { useUI } from '@/store/ui';
import { useFrame } from '@/lib/frame';

const MAX = 600;
const MIN = 40;
/** Prototype's sample letter (dc_script LETTER) — shown as the placeholder hint. */
const SAMPLE = 'yigirma yil davomida boshqalar taqdiri haqida qaror qabul qildim. Bolaligimda esa boshqa hayotni orzu qilardim. Sizdan bir narsa soʻrayman: menga bir kun qaror qabul qilish emas, unga ishonishni oʻrgating.';

/** Screen 42 · Letter to the master — design-ref/screens.html L187 */
export default function LetterScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const ins = useSafeAreaInsets();
  const { height: H } = useFrame();
  const door = useDoor(id);
  const body = useUI((s) => s.draftLetter[id] ?? '');
  const dateIdx = useUI((s) => s.draftDate[id] ?? 0);
  const setDraftLetter = useUI((s) => s.setDraftLetter);
  const say = useUI((s) => s.say);
  const send = useAct(api.letters.send, [K.letters]);
  const S = door.data;

  if (!S) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
        <TopBar style={{ paddingHorizontal: 22 }} />
        <Status loading={door.isLoading} error={door.error} onRetry={() => door.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
      </View>
    );
  }

  const len = body.trim().length;
  const paperH = Math.max(280, Math.min(420, H - ins.top - ins.bottom - 310));
  const lines = Math.max(0, Math.floor((paperH - 58 - 27) / 28) + 1);

  const seal = () => {
    if (send.isPending) return;
    if (len < MIN) { say(t('Xat kamida 40 belgidan iborat boʻlsin')); return; }
    tap();
    send.mutate({ doorId: S.id, dateIdx, body: body.trim() }, {
      onSuccess: (l) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        setDraftLetter(S.id, '');
        router.replace(`/sealed/${l.id}`);
      },
    });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={{ flex: 1, paddingTop: ins.top }}>
        <TopBar style={{ paddingHorizontal: 22 }} right={<Text style={{ fontFamily: F.mono, fontSize: 12, color: C.dim }}>2 / 2</Text>} />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 20 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* master's question */}
          {!!S.quote && (
            <View style={{ marginTop: 16, marginHorizontal: 22, paddingVertical: 14, paddingHorizontal: 16, gap: 6, boxShadow: 'inset 0 0 0 1px rgba(228,182,115,.4)' }}>
              <Text style={{ fontFamily: F.sansBold, fontSize: 9, letterSpacing: 1.8, color: C.amber }}>{t('USTA SAVOLI')}</Text>
              <Text style={{ fontFamily: F.serifItalic, fontSize: 18, lineHeight: 23.4, color: C.ink }}>{S.quote}</Text>
            </View>
          )}

          {/* lined letter paper */}
          <View style={{
            marginTop: 16, marginHorizontal: 14, height: paperH, paddingTop: 22, paddingRight: 20, paddingLeft: 34,
            boxShadow: '0 20px 30px -14px rgba(0,0,0,.8)',
          }}>
            <Linear stops={[[C.paper, 0], ['#eadbc0', 1]]} />
            {Array.from({ length: lines }, (_, i) => (
              <View key={i} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 58 + 27 + i * 28, height: 1, backgroundColor: 'rgba(120,90,50,.22)' }} />
            ))}
            <View pointerEvents="none" style={{ position: 'absolute', left: 24, top: 0, bottom: 0, width: 1, backgroundColor: 'rgba(142,27,23,.35)' }} />
            <Text style={{ fontFamily: F.fellItalic, fontSize: 20, lineHeight: 28, color: C.paperInk }} numberOfLines={1}>
              {t('Hurmatli {m},', { m: S.master })}
            </Text>
            <TextInput
              value={body}
              onChangeText={(v) => setDraftLetter(S.id, v)}
              multiline
              maxLength={MAX}
              placeholder={t(SAMPLE)}
              placeholderTextColor="rgba(43,32,22,.32)"
              textAlignVertical="top"
              selectionColor={C.red}
              cursorColor={C.red}
              style={{
                flex: 1, marginTop: 8, marginBottom: 34, padding: 0, paddingTop: 0, paddingBottom: 0,
                fontFamily: F.fell, fontSize: 17, lineHeight: 28, color: C.paperInk,
              }}
            />
            <Text style={{ position: 'absolute', right: 16, bottom: 14, fontFamily: F.mono, fontSize: 11, color: len > 0 && len < MIN ? C.red : C.paperMuted }}>
              {body.length} / {MAX}
            </Text>
          </View>

          <View style={{ marginTop: 14, marginHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="eye-off" size={14} color={C.amber} />
            <Text style={{ flex: 1, fontFamily: F.sans, fontSize: 12, color: C.muted }}>{t('Usta tanlamaguncha ismingiz yashirin')}</Text>
          </View>
        </ScrollView>

        {/* seal CTA */}
        <Pressable
          onPress={seal}
          style={({ pressed }) => ({
            marginHorizontal: 22, marginTop: 10, marginBottom: Math.max(ins.bottom, 16) + 24, height: 54,
            flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
            backgroundColor: C.red, opacity: pressed ? 0.85 : len < MIN ? 0.6 : 1,
          })}
        >
          {send.isPending ? <ActivityIndicator color="#f3d6b0" /> : (<>
            <View style={{ width: 18, height: 18, borderRadius: 9, overflow: 'hidden', boxShadow: '0 0 0 2px rgba(243,214,176,.4)' }}>
              <Radial cx={0.35} cy={0.3} rx={0.95} ry={0.95} stops={[['#e0574a', 0], [C.waxDark, 1]]} />
            </View>
            <Text style={{ fontFamily: F.sansBold, fontSize: 12, letterSpacing: 2.4, color: '#f3d6b0' }}>{t('MUHRLASH')}</Text>
          </>)}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
