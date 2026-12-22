import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Icon } from '@/components/Icon';
import { Backdrop } from '@/components/v3/Backdrop';
import { Header, Skeleton, Status, Tap, Toggle } from '@/components/v3';
import { Grad, StepBar } from '@/components/v3/premium/parts';
import { profName, useClock, useDates, usePremium } from '@/components/v3/premium/helpers';
import { P, TF } from '@/theme/v3';
import { useT } from '@/i18n';
import { useUI } from '@/store/ui';
import { useDoor, useLetters } from '@/lib/queries';

export default function Dates() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const t = useT();
  const [qa, qb, qc] = t('Qaysi |kun|?').split('|');
  const D = useDates();
  const door = useDoor(id);
  const letters = useLetters();
  const sel = useUI((s) => s.draftDate[id]);
  const setDraftDate = useUI((s) => s.setDraftDate);
  const flex = usePremium((s) => !!s.flex[id]);
  const toggleFlex = usePremium((s) => s.toggleFlex);
  const S = door.data;
  const now = useClock(60_000);

  const head = (
    <Header right={S ? (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: P.linen }}>
        <Icon name="user" size={13} color={P.coffee} />
        <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 12, color: P.ink }}>{t('1 oʻrin')}</Text>
      </View>
    ) : undefined}>
      {S && (
        <View>
          <Text numberOfLines={1} style={{ fontFamily: TF.bodyBold, fontSize: 11, letterSpacing: 0.2, color: P.coffee }}>{profName(t, S.prof).toUpperCase()}</Text>
          <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 13, color: P.ink2 }}>{t('{m} bilan bir kun', { m: S.master })}</Text>
        </View>
      )}
    </Header>
  );

  if (door.isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: P.bone }}>
        <Backdrop kind="ikat" />
        <StatusBar style="dark" />{head}
        <View style={{ padding: 22, gap: 10 }}>
          <Skeleton w={220} h={36} /><Skeleton w="90%" h={16} />
          {[0, 1, 2].map((i) => <Skeleton key={i} h={96} r={24} />)}
        </View>
      </View>
    );
  }
  if (!S) {
    return (
      <View style={{ flex: 1, backgroundColor: P.bone }}>
        <Backdrop kind="ikat" />
        <StatusBar style="dark" />{head}
        <Status error={door.error ?? new Error('Eshik topilmadi')} onRetry={() => door.refetch()} style={{ marginTop: 40 }} />
      </View>
    );
  }

  const sent = letters.data?.find((l) => l.doorId === S.id);
  const n = S.dates.length;
  const di = Math.min(sel ?? 0, Math.max(0, n - 1));
  // calendar day in Tashkent (UTC+5), as UTC midnight
  const today = Math.floor((now + 5 * 36e5) / 864e5) * 864e5;
  const pick = (i: number) => setDraftDate(id, i);
  const cur = S.dates[di];
  const others = n - 1;

  return (
    <View style={{ flex: 1, backgroundColor: P.bone }}>
      <Backdrop kind="ikat" />
      <StatusBar style="dark" />
      {head}
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 14, paddingBottom: 160 }}
        refreshControl={<RefreshControl refreshing={door.isRefetching} onRefresh={() => { door.refetch(); letters.refetch(); }} tintColor={P.coffee} />}
      >
        <Text style={{ fontFamily: TF.display, fontSize: 36, lineHeight: 40, letterSpacing: -1.3, color: P.ink }}>
          {qa}{qb}{qc}
        </Text>
        <Text style={{ marginTop: 8, fontFamily: TF.body, fontSize: 14, lineHeight: 21, color: P.ink2 }}>{t('Har sanada bitta oʻrin. Bu eshikka jami {n} ta xat keldi.', { n: S.letters })}</Text>

        <View style={{ marginTop: 18, gap: 8 }}>
          {S.dates.map((d, i) => {
            const on = i === di;
            const left = Math.round((+new Date(`${d.iso}T00:00:00Z`) - today) / 864e5);
            return (
              <Tap key={d.iso || i} onPress={() => pick(i)} role="radio" selected={on} label={D.full(d)}
                style={{ borderRadius: 24, padding: 10, flexDirection: 'row', gap: 14, overflow: 'hidden', backgroundColor: on ? P.mocha3 : P.white, boxShadow: on ? '0 22px 34px -20px rgba(46,33,26,.85)' : `0 1px 0 ${P.hairline}` }}>
                {on && <Grad />}
                <View style={{ width: 64, borderRadius: 16, paddingVertical: 10, alignItems: 'center', backgroundColor: on ? 'rgba(247,242,234,.08)' : P.bone }}>
                  <Text style={{ fontFamily: TF.bodyBold, fontSize: 10, letterSpacing: 0.2, color: on ? P.latte : P.coffee }}>{t(d.ws).toUpperCase()}</Text>
                  <Text style={{ fontFamily: TF.display, fontSize: 30, lineHeight: 34, color: on ? P.onDark : P.ink }}>{+d.d}</Text>
                  <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: on ? P.onDark2 : P.ink2 }}>{t(d.m.toLowerCase()).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1, minWidth: 0, paddingVertical: 4, gap: 6 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text numberOfLines={1} style={{ flex: 1, fontFamily: TF.display, fontSize: 16, letterSpacing: -0.5, color: on ? P.onDark : P.ink }}>{D.full(d)}</Text>
                    <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: on ? 7 : 1.5, borderColor: on ? P.latte : '#D9C8B3', backgroundColor: on ? P.ink : P.white }} />
                  </View>
                  <Text numberOfLines={1} style={{ fontFamily: TF.body, fontSize: 12, color: on ? '#D9C8B3' : P.ink2 }}>{S.startTime} – {S.endTime} · {t('1 oʻrin')}</Text>
                  {Number.isFinite(left) && left >= 0 && (
                    <Text style={{ fontFamily: TF.bodyMed, fontVariant: 'tabular-nums', fontSize: 11, color: on ? P.latte : P.coffee }}>
                      {left === 0 ? t('Bugun') : left === 1 ? t('Ertaga') : t('{n} kundan keyin', { n: left })}
                    </Text>
                  )}
                </View>
              </Tap>
            );
          })}
        </View>

        {n > 1 && (
          <View style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 22, backgroundColor: P.linen }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: P.white, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="sunrise" size={17} color={P.coffee} />
            </View>
            <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 13, lineHeight: 19, color: P.ink2 }}>{t('Usta va kun rejasi hamma sanada bir xil. Oʻzingizga qulayini tanlang.')}</Text>
          </View>
        )}

        {others > 0 && !sent && (
          <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingLeft: 14, paddingRight: 8, minHeight: 60, borderRadius: 20, backgroundColor: P.white, boxShadow: `0 1px 0 ${P.hairline}` }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ fontFamily: TF.bodySemi, fontSize: 14, color: P.ink }}>{t('Boshqa sanalarda ham koʻrilsin')}</Text>
              <Text style={{ fontFamily: TF.body, fontSize: 12, lineHeight: 16, color: P.meta }}>
                {flex ? t('Xatingiz oxiriga qolgan {n} sana ham yoziladi', { n: others }) : t('Xatingiz faqat shu sanada koʻriladi')}
              </Text>
            </View>
            <Toggle on={flex} onPress={() => toggleFlex(id)} label={t('Boshqa sanalarda ham koʻrilsin')} />
          </View>
        )}

        <View style={{ marginTop: 14, flexDirection: 'row', gap: 10, paddingHorizontal: 4 }}>
          <Icon name="shield-check" size={15} color={P.meta} />
          <Text style={{ flex: 1, fontFamily: TF.body, fontSize: 12, lineHeight: 17, color: P.meta }}>{t('Toʻlov faqat usta sizni tanlasa yechiladi. Rad etilsangiz — hech narsa toʻlamaysiz.')}</Text>
        </View>
      </ScrollView>

      {sent ? (
        <StepBar title={t('Xat yuborildi')} sub={t('Har bir ustaga faqat bitta xat yoziladi')} label={t('Xatni koʻrish')} onPress={() => router.push(`/sealed/${sent.id}`)} />
      ) : cur ? (
        <StepBar title={D.short(cur)} sub={`${S.startTime} · ${t('1 oʻrin')}${flex && others ? ` · ${t('+{n} sana', { n: others })}` : ''}`} label={t('Xat yozishga')} onPress={() => { pick(di); router.push(`/letter/${S.id}`); }} />
      ) : null}
    </View>
  );
}
