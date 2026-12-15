import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Device from 'expo-device';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Linear } from '@/components/Gradients';
import { Icon, type IconName } from '@/components/Icon';
import { Status, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { LANGS, useT } from '@/i18n';
import { api } from '@/lib/api';
import { K, useAct, useMe } from '@/lib/queries';
import type { Notif, Priv, User } from '@/lib/types';
import { usePrefs, useSession } from '@/store/session';
import { useUI } from '@/store/ui';

const LABEL = { fontFamily: F.sansBold, fontSize: 10, letterSpacing: 2, color: C.dim } as const;
const ROW_LINE = { borderBottomWidth: 1, borderBottomColor: 'rgba(241,231,216,.07)' } as const;

const NOTIF: [keyof Notif, string, string][] = [
  ['reply', 'Usta javobi va xatlar', 'Konvert kelganda darhol'],
  ['shift', 'Smena eslatmasi', 'Bir kun oldin va 2 soat oldin'],
  ['fresh', 'Yangi eshiklar', 'Siz qiziqqan yoʻnalishlarda'],
  ['sms', 'SMS orqali ham', 'Internet boʻlmasa ham yetib boradi'],
];
const PRIV: [keyof Priv, string, string][] = [
  ['hide', 'Ismimni xatda yashirish', 'Usta tanlamaguncha'],
  ['show', 'Profilim ustalarga koʻrinsin', 'Faqat ism va “oʻzim haqimda”'],
  ['face', 'Face ID bilan kirish', 'Toʻlovlarni ham tasdiqlaydi'],
];

/** 42×24 switch exactly as in the settings design. */
function Switch({ on }: { on: boolean }) {
  return (
    <View style={{ width: 42, height: 24, borderRadius: 12, backgroundColor: on ? C.amber : C.card }}>
      <View style={{ position: 'absolute', top: 2, left: on ? 20 : 2, width: 20, height: 20, borderRadius: 10, backgroundColor: on ? C.onAmber : C.dim }} />
    </View>
  );
}

function LinkRow({ icon, n, color = C.ink, iconColor = C.amber, chevron = true, last, onPress }: {
  icon: IconName; n: string; color?: string; iconColor?: string; chevron?: boolean; last?: boolean; onPress: () => void;
}) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }}
      style={({ pressed }) => [{ height: 50, flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? 0.7 : 1 }, !last && ROW_LINE]}>
      <Icon name={icon} size={18} color={iconColor} />
      <Text style={{ flex: 1, fontFamily: F.sansMedium, fontSize: 15, color }}>{n}</Text>
      {chevron && <Icon name="chevron-right" size={16} color="#4d4237" />}
    </Pressable>
  );
}

/** Screen 48 · Sozlamalar — design-ref/screens.html L378 */
export default function Settings() {
  const t = useT();
  const ins = useSafeAreaInsets();
  const qc = useQueryClient();
  const say = useUI((s) => s.say);
  const lang = usePrefs((s) => s.lang);
  const setLang = usePrefs((s) => s.setLang);
  const me = useMe();
  const update = useAct(api.me.update, [K.me]);
  const del = useAct(api.me.remove);
  const [delAsk, setDelAsk] = useState(false);
  const u = me.data;

  /** Optimistic PATCH /me: cache first, rollback on failure. */
  const patch = (p: Parameters<typeof api.me.update>[0]) => {
    const prev = qc.getQueryData<User>(K.me);
    if (prev) qc.setQueryData<User>(K.me, { ...prev, ...p });
    update.mutate(p, { onError: () => { if (prev) qc.setQueryData<User>(K.me, prev); } });
  };

  const leave = (toast: string) => {
    useSession.getState().signOut();
    qc.clear();
    router.replace('/reg');
    say(toast);
  };

  const device = `${Device.modelName ?? Device.osName ?? 'Telefon'} · ${t(u?.city || 'Toshkent')}`;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top }}>
      <View style={{ paddingTop: 10, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Pressable hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}>
          <Icon name="arrow-left" size={22} />
        </Pressable>
        <Text style={{ fontFamily: F.serif, fontSize: 24, color: C.ink }}>{t('Sozlamalar')}</Text>
      </View>

      {!u ? (
        <Status loading={me.isLoading} error={me.error} onRetry={() => me.refetch()} />
      ) : (
        <ScrollView contentContainerStyle={{ paddingTop: 16, paddingHorizontal: 22, paddingBottom: 40 + ins.bottom, gap: 22 }} showsVerticalScrollIndicator={false}>
          {/* language */}
          <View style={{ gap: 10 }}>
            <Text style={LABEL}>{t('TIL')}</Text>
            <View style={{ flexDirection: 'row', borderWidth: 1, borderColor: C.amberRing }}>
              {LANGS.map((n, i) => {
                const on = i === lang;
                return (
                  <Pressable key={n} onPress={() => { tap(); setLang(i); if (u.lang !== i) patch({ lang: i }); }}
                    style={{ flex: 1, height: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.amber : 'transparent' }}>
                    <Text style={{ fontFamily: F.sansMedium, fontSize: 13, color: on ? C.onAmber : C.muted }}>{n}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* toggles */}
          {([
            ['BILDIRISHNOMALAR', NOTIF.map(([k, n, s]) => ({ k, n, s, on: !!u.notif?.[k], go: () => patch({ notif: { ...u.notif, [k]: !u.notif?.[k] } }) }))],
            ['MAXFIYLIK VA XAVFSIZLIK', PRIV.map(([k, n, s]) => ({ k, n, s, on: !!u.priv?.[k], go: () => patch({ priv: { ...u.priv, [k]: !u.priv?.[k] } }) }))],
          ] as const).map(([k, items]) => (
            <View key={k}>
              <Text style={[LABEL, { paddingBottom: 4 }]}>{t(k)}</Text>
              {items.map((it) => (
                <Pressable key={it.k} onPress={() => { tap(); it.go(); }}
                  style={[{ paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 14 }, ROW_LINE]}>
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={{ fontFamily: F.sansMedium, fontSize: 15, color: C.ink }}>{t(it.n)}</Text>
                    <Text style={{ fontFamily: F.sans, fontSize: 11, color: C.dim }}>{t(it.s)}</Text>
                  </View>
                  <Switch on={it.on} />
                </Pressable>
              ))}
            </View>
          ))}

          {/* devices */}
          <View>
            <Text style={[LABEL, { paddingBottom: 4 }]}>{t('QURILMALAR')}</Text>
            <Pressable onPress={() => { tap(); say(t('Boshqa qurilmalarda faol kirish yoʻq')); }}
              style={[{ paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 14 }, ROW_LINE]}>
              <Icon name="smartphone" size={18} color={C.amber} />
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ fontFamily: F.sansMedium, fontSize: 15, color: C.ink }}>{device}</Text>
                <Text style={{ fontFamily: F.sans, fontSize: 11, color: C.greenSoft }}>{t('Shu qurilma · hozir')}</Text>
              </View>
            </Pressable>
          </View>

          {/* links & account */}
          <View>
            <LinkRow icon="circle-help" n={t('Savol-javob')} onPress={() => router.push('/faq')} />
            <LinkRow icon="file-text" n={t('Foydalanish shartlari')} onPress={() => say(t('Shartlar sahifasi tez orada'))} />
            <LinkRow icon="log-out" n={t('Hisobdan chiqish')} iconColor={C.muted} chevron={false} onPress={() => leave(t('Hisobdan chiqdingiz'))} />
            <LinkRow icon="trash-2" n={t('Akkauntni oʻchirish')} color={C.redPale} iconColor={C.redPale} chevron={false} last onPress={() => setDelAsk(true)} />
          </View>
        </ScrollView>
      )}

      {/* delete confirmation sheet */}
      {delAsk && (<>
        <Pressable onPress={() => setDelAsk(false)} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, zIndex: 3, backgroundColor: 'rgba(5,4,3,.7)' }} />
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 4, paddingTop: 26, paddingHorizontal: 22, paddingBottom: 36 + ins.bottom / 2, gap: 12 }}>
          <Linear stops={[[C.paper, 0], ['#eadbc0', 1]]} />
          <Text style={{ fontFamily: F.fell, fontSize: 26, lineHeight: 28.6, color: C.paperInk }}>{t('Akkauntni oʻchirasizmi?')}</Text>
          <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 21.7, color: '#5c4a36' }}>
            {t('Xatlar, chiptalar va tarix oʻchadi. Toʻlangan kunlar boʻlsa, avval kotibiyat bilan hal qiling.')}
          </Text>
          <View style={{ flexDirection: 'row', gap: 10, paddingTop: 8 }}>
            <Pressable onPress={() => { tap(); setDelAsk(false); }}
              style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.paperLine }}>
              <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.54, color: C.paperInk }}>{t('BEKOR')}</Text>
            </Pressable>
            <Pressable disabled={del.isPending}
              onPress={() => { tap(); del.mutate(undefined, { onSuccess: () => leave(t('Akkaunt oʻchirildi')) }); }}
              style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: C.red, opacity: del.isPending ? 0.6 : 1 }}>
              <Text style={{ fontFamily: F.sansBold, fontSize: 11, letterSpacing: 1.54, color: C.paper }}>{t('OʻCHIRISH')}</Text>
            </Pressable>
          </View>
        </View>
      </>)}
    </View>
  );
}
