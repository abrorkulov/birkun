/**
 * Helpers shared by the profile / account / support screens (profile, pedit, chat, disputes, dnew,
 * dview, history, cards, settings, faq, promocode) — previously copy-pasted between them.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, RefreshControl, Text, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linear } from '@/components/Gradients';
import { Icon } from '@/components/Icon';
import { Press } from '@/components/kit';
import { tap } from '@/components/ui';
import { C, F, R } from '@/theme';
import { useT } from '@/i18n';
import type { Card, DisputeStatus } from '@/lib/types';

/** Keyboard behaviour that works on iOS (padding), Android edge-to-edge (height) and web (none). */
export const KB_BEHAVIOR = Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined;

/** "+998901234567" -> "+998 90 123 45 67" */
export const phoneFmt = (p: string) => {
  const d = p.replace(/\D/g, '');
  if (d.length !== 12) return p;
  return `+${d.slice(0, 3)} ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}`;
};

/** Member number shown on the profile and on applications: last 4 phone digits. */
export const memberNo = (phone = '') => phone.replace(/\D/g, '').slice(-4).padStart(4, '0');

/** "•••• 4127" (Click wallets are phone numbers). */
export const cardNum = (c: Pick<Card, 'brand' | 'last4'>) =>
  c.brand === 'Click' ? `+998 ••• •• ${c.last4.slice(-2)}` : `•••• ${c.last4}`;

const MON = ['yan', 'fev', 'mar', 'apr', 'may', 'iyun', 'iyul', 'avg', 'sen', 'okt', 'noy', 'dek'];
/** ISO -> "17-dek" (month through t(), keys live in the premium dict). */
export const dshort = (iso: string, t: (s: string) => string) => {
  const d = new Date(iso);
  return `${d.getDate()}-${t(MON[d.getMonth()])}`;
};

export type Tone = 'amber' | 'blue' | 'green' | 'red' | 'dim';
export const TONE: Record<Tone, string> = { amber: C.amber, blue: C.blueSoft, green: C.greenSoft, red: C.redPale, dim: C.dim };

/** Dispute status → translated label + tone. Literal t() calls keep the i18n test able to see the keys. */
export function disputeStatus(s: DisputeStatus, t: (k: string) => string): { label: string; tone: Tone; open: boolean } {
  switch (s) {
    case 'korib': return { label: t('KOʻRILMOQDA'), tone: 'blue', open: true };
    case 'qaytarildi': return { label: t('QAYTARILDI'), tone: 'green', open: false };
    case 'qisman': return { label: t('QISMAN QAYTARILDI'), tone: 'green', open: false };
    case 'kochirildi': return { label: t('KOʻCHIRILDI'), tone: 'green', open: false };
    case 'tolandi': return { label: t('TOʻLANDI'), tone: 'green', open: false };
    case 'rad': return { label: t('RAD ETILDI'), tone: 'red', open: false };
    case 'bekor': return { label: t('BEKOR QILINDI'), tone: 'dim', open: false };
    default: return { label: t('YUBORILDI'), tone: 'amber', open: true };
  }
}

/** Dispute reasons as the API accepts them (Uzbek source = enum value). */
export const REASONS = ['Pulni qaytarish', 'Sanani koʻchirish', 'Ish haqi xato', 'Usta / sifat', 'Boshqa'] as const;

/** Pull-to-refresh control in the club's amber; refetches every given query. */
export function useRefresh(...refetchers: (() => Promise<unknown>)[]) {
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(refetchers);
  useEffect(() => { latest.current = refetchers; }, [refetchers]);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try { await Promise.all(latest.current.map((f) => f())); } finally { setRefreshing(false); }
  }, []);
  return <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.amber} colors={[C.amber]} progressBackgroundColor={C.surface2} />;
}

/** Small caps label used on paper forms. */
export const PLABEL = { fontFamily: F.monoBold, fontSize: 9, letterSpacing: 1.62, color: C.paperMuted } as const;

/** Parchment sheet (forms, applications). */
export function PaperSheet({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ paddingVertical: 22, paddingHorizontal: 20, gap: 18, borderRadius: R.xs, overflow: 'hidden', boxShadow: '0 20px 30px -14px rgba(0,0,0,.8)' }, style]}>
      <Linear stops={[[C.paper, 0], ['#eadbc0', 1]]} />
      {children}
    </View>
  );
}

/** Ink chip on paper (city, dispute reason). */
export function PaperChip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} accessibilityRole="button" accessibilityState={{ selected: on }}
      style={({ pressed }) => ({
        height: 34, paddingHorizontal: 13, justifyContent: 'center', borderRadius: R.xs,
        backgroundColor: on ? C.paperInk : pressed ? 'rgba(43,32,22,.06)' : 'transparent', borderWidth: 1, borderColor: on ? C.paperInk : C.paperLine,
      })}>
      <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: on ? C.paper : C.paperInk }}>{label}</Text>
    </Pressable>
  );
}

/** Paper textarea ruled every 26px (CSS repeating-linear-gradient … #cbb994 25px 26px). */
export function Ruled({ value, onChange, rows, placeholder, maxLength = 1000, onFocus }: {
  value: string; onChange: (s: string) => void; rows: number; placeholder?: string; maxLength?: number; onFocus?: () => void;
}) {
  const h = rows * 26 + 12;
  return (
    <View style={{ height: h }}>
      {Array.from({ length: Math.floor(h / 26) }, (_, i) => (
        <View key={i} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 25 + i * 26, height: 1, backgroundColor: '#cbb994' }} />
      ))}
      <TextInput
        value={value}
        onChangeText={onChange}
        onFocus={onFocus}
        multiline
        maxLength={maxLength}
        placeholder={placeholder}
        placeholderTextColor="rgba(43,32,22,.4)"
        textAlignVertical="top"
        style={{
          flex: 1, paddingTop: 6, paddingBottom: 6, paddingHorizontal: 0, fontFamily: F.fell, fontSize: 16, lineHeight: 26, color: C.paperInk,
          ...(Platform.OS === 'web' ? { outlineStyle: 'none' as never } : null),
        }}
      />
    </View>
  );
}

/** Bottom action bar: fades in from transparent, then solid, so it never covers content. */
export function FadeBar({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const ins = useSafeAreaInsets();
  return (
    <View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 22, paddingTop: 30, paddingBottom: Math.max(ins.bottom, 14) + 12 }, style]}>
      <Linear stops={[['rgba(15,11,9,0)', 0], [C.bg, 0.45], [C.bg, 1]]} />
      {children}
    </View>
  );
}
/** Height to leave under scroll content when a FadeBar is shown. */
export const FADEBAR_SPACE = 116;

/** Full-screen photo viewer (mount at the screen root). Tap anywhere or ✕ to close. */
export function ImageViewer({ uri, onClose }: { uri: string | null; onClose: () => void }) {
  const ins = useSafeAreaInsets();
  const t = useT();
  if (!uri) return null;
  return (
    <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(150)}
      style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 30, backgroundColor: 'rgba(5,4,3,.96)' }}>
      <Pressable style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 12 }} onPress={onClose} accessibilityLabel={t('Yopish')}>
        <Animated.View entering={ZoomIn.duration(220)} style={{ width: '100%', height: '80%' }}>
          <Image source={{ uri }} style={{ width: '100%', height: '100%' }} contentFit="contain" />
        </Animated.View>
      </Pressable>
      <Press onPress={onClose} accessibilityLabel={t('Yopish')} style={{
        position: 'absolute', top: ins.top + 10, right: 18, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
        backgroundColor: 'rgba(23,17,14,.8)', borderWidth: 1, borderColor: C.hair,
      }}>
        <Icon name="x" size={18} color={C.ink} />
      </Press>
    </Animated.View>
  );
}

/** Photo attachment on paper: dashed slot when empty, thumbnail with remove when set. */
export function AttachSlot({ uri, label, busy, onPick, onRemove, onView }: {
  uri: string | null; label: string; busy?: boolean; onPick: () => void; onRemove: () => void; onView: () => void;
}) {
  const t = useT();
  if (uri) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Press onPress={onView} accessibilityLabel={t('Rasmni koʻrish')} style={{ width: 86, height: 86, borderRadius: R.sm, overflow: 'hidden', borderWidth: 1, borderColor: C.paperLine }}>
          <Image source={{ uri }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
        </Press>
        <View style={{ flex: 1, gap: 8 }}>
          <Text style={{ fontFamily: F.fellItalic, fontSize: 14, lineHeight: 19, color: C.paperMuted }}>{t('Rasm biriktirildi')}</Text>
          <View style={{ flexDirection: 'row', gap: 14 }}>
            <Pressable hitSlop={8} onPress={() => { tap(); onPick(); }}>
              <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.2, color: C.paperInk }}>{t('ALMASHTIRISH')}</Text>
            </Pressable>
            <Pressable hitSlop={8} onPress={() => { tap(); onRemove(); }}>
              <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.2, color: C.red }}>{t('OLIB TASHLASH')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }
  return (
    <Press onPress={onPick} disabled={busy} scale={0.98} style={{
      height: 92, borderRadius: R.xs, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#b8a78a',
      alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: 'rgba(43,32,22,.03)', opacity: busy ? 0.6 : 1,
    }}>
      <Icon name="image" size={22} color={C.paperMuted} />
      <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: C.paperMuted }}>{busy ? t('Yuklanmoqda…') : label}</Text>
    </Press>
  );
}
