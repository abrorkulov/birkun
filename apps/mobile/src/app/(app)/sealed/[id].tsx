import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Radial } from '@/components/Gradients';
import { Flap, PaperBg, WaxSeal } from '@/components/Paper';
import { Btn, Status, TopBar, tap } from '@/components/ui';
import { C, F } from '@/theme';
import { useT } from '@/i18n';
import { hm } from '@/lib/format';
import { isDecided, useLetter } from '@/lib/queries';
import { useFrame } from '@/lib/frame';

const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const MON = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
/** "12.XI" */
const dRom = (x: Date) => `${x.getDate()}.${ROM[x.getMonth()]}`;
/** "№ 0412" style number from the letter uuid. */
const letterNo = (id: string) => {
  const n = parseInt(id.replace(/[^0-9a-f]/gi, '').slice(0, 6), 16);
  return String(Number.isNaN(n) ? 0 : n % 10000).padStart(4, '0');
};

type Step = { n: string; t: string; st: 'done' | 'now' | 'todo' };

/** Screen 43 · Letter sealed + tracking — design-ref/screens.html L201 */
export default function Sealed() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const ins = useSafeAreaInsets();
  const { width: W } = useFrame();
  const q = useLetter(id);
  const L = q.data;

  const bg = <Radial cx={0.5} cy={0.3} rx={1.2} ry={0.6} stops={[['#3d171a', 0], ['#140809', 0.75], ['#140809', 1]]} />;

  if (!L) {
    return (
      <View style={{ flex: 1, backgroundColor: '#140809', paddingTop: ins.top }}>
        {bg}
        <TopBar style={{ paddingHorizontal: 22 }} />
        <Status loading={q.isLoading} error={q.error} onRetry={() => q.refetch()} style={{ flex: 1, justifyContent: 'center' }} />
      </View>
    );
  }

  const D = L.door;
  const created = new Date(L.createdAt);
  const delivered = new Date(created.getTime() + 60_000);
  const decided = isDecided(L);
  const deadline = D.deadline ? new Date(D.deadline) : null;
  const replyBy = deadline ? new Date(deadline.getTime() + 86_400_000) : null;

  const track: Step[] = [
    { n: t('Muhrlandi'), t: `${dRom(created)} · ${hm(created)}`, st: 'done' },
    { n: t('Ustaga yetkazildi'), t: `${dRom(delivered)} · ${hm(delivered)}`, st: 'done' },
    decided
      ? { n: t('Usta oʻqidi'), t: t('tanlov yakunlandi'), st: 'done' }
      : { n: t('Usta oʻqiydi'), t: deadline ? t('tanlov {d} gacha', { d: dRom(deadline) }) : t('tanlov davom etmoqda'), st: 'now' },
    decided && L.decidedAt
      ? { n: t('Javob konverti'), t: `${dRom(new Date(L.decidedAt))} · ${hm(L.decidedAt)}`, st: 'done' }
      : { n: t('Javob konverti'), t: replyBy ? t('{d} gacha', { d: dRom(replyBy) }) : t('tez orada'), st: 'todo' },
  ];

  const envW = Math.min(290, W - 60);
  const envH = envW * (186 / 290);
  const flapH = envW * (112 / 290);

  return (
    <View style={{ flex: 1, backgroundColor: '#140809' }}>
      {bg}
      <ScrollView contentContainerStyle={{ paddingTop: ins.top, paddingBottom: 54 + Math.max(ins.bottom, 16) + 24 + 70 }} showsVerticalScrollIndicator={false}>
        <TopBar style={{ paddingHorizontal: 22 }} onBack={() => (router.canGoBack() ? router.back() : router.navigate('/mail'))} />

        {/* sealed envelope */}
        <View style={{
          alignSelf: 'center', marginTop: 6, width: envW, height: envH, transform: [{ rotate: '-3deg' }],
          boxShadow: '0 30px 40px -18px rgba(0,0,0,.85)',
        }}>
          <PaperBg />
          <Flap width={envW} height={flapH} />
          <WaxSeal size={80} style={{
            position: 'absolute', top: flapH - 36, left: envW / 2 - 40,
            boxShadow: '0 5px 10px rgba(0,0,0,.45), inset 0 0 0 6px rgba(0,0,0,.15), 0 0 0 3px rgba(122,20,20,.35)',
          }} />
          <Text style={{ position: 'absolute', left: 18, bottom: 12, fontFamily: F.fellItalic, fontSize: 14, color: '#3a2a1c' }}>
            {t('{m}ga', { m: D.masterShort })}
          </Text>
        </View>

        <View style={{ marginTop: 40, paddingHorizontal: 30, alignItems: 'center', gap: 10 }}>
          <Text style={{ fontFamily: F.monoBold, fontSize: 10, letterSpacing: 2, color: '#c9a17a' }}>
            {t('XAT №')} {letterNo(L.id)} · {dRom(created)}.{created.getFullYear()}
          </Text>
          <Text style={{ fontFamily: F.fell, fontSize: 36, lineHeight: 38, color: C.ink, textAlign: 'center' }}>
            {decided ? t('Javob keldi') : t('Xatingiz muhrlandi')}
          </Text>
          <Text style={{ fontFamily: F.sans, fontSize: 14, lineHeight: 22.4, color: '#c9b29a', textAlign: 'center' }}>
            {decided
              ? t('Usta javob berdi — konvertni oching.')
              : replyBy
                ? t('Javob {d}gacha konvertda keladi.', { d: `${replyBy.getDate()}-${t(MON[replyBy.getMonth()])}` })
                : t('Javob tez orada konvertda keladi.')}
          </Text>
        </View>

        {/* tracking */}
        <View style={{ marginTop: 30, marginHorizontal: 44 }}>
          {track.map((s, i) => {
            const last = i === track.length - 1;
            return (
              <View key={i} style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
                <View style={{ alignItems: 'center' }}>
                  <View style={{
                    width: 14, height: 14, borderRadius: 7,
                    backgroundColor: s.st === 'done' ? C.amber : s.st === 'now' ? '#f3d6b0' : 'rgba(241,231,216,.18)',
                    boxShadow: s.st === 'now' ? '0 0 0 5px rgba(228,182,115,.25)' : undefined,
                  }} />
                  <View style={{ width: 1, height: 26, backgroundColor: last ? 'transparent' : s.st === 'done' ? C.amber : 'rgba(241,231,216,.15)' }} />
                </View>
                <View style={{ gap: 2, marginTop: -2 }}>
                  <Text style={{ fontFamily: F.sansMedium, fontSize: 14, color: s.st === 'todo' ? '#9c8572' : C.ink }}>{s.n}</Text>
                  <Text style={{ fontFamily: F.mono, fontSize: 11, color: '#9c8572' }}>{s.t}</Text>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View style={{ position: 'absolute', left: 22, right: 22, bottom: Math.max(ins.bottom, 16) + 24, gap: 14 }}>
        <Pressable onPress={() => { tap(); router.navigate('/catalog'); }} hitSlop={8}>
          <Text style={{ textAlign: 'center', fontFamily: F.sansMedium, fontSize: 13, color: C.amber }}>{t('Boshqa eshiklarni koʻrish')}</Text>
        </Pressable>
        {decided ? (
          <Btn kind="red" label={t('JAVOBNI OCHISH')} textStyle={{ letterSpacing: 2.4 }}
            onPress={() => router.push(L.openedAt ? `/verdict/${L.id}` : `/reply/${L.id}`)} />
        ) : (
          <Btn kind="outline" label={t('POCHTAGA')} textStyle={{ letterSpacing: 2.4 }} onPress={() => router.navigate('/mail')} />
        )}
      </View>
    </View>
  );
}
