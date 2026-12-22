/** A link that leads nowhere: the sun stays down, one way home. */
import { Backdrop } from '@/components/v3/Backdrop';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { Empty } from '@/components/v3';
import { useT } from '@/i18n';
import { P } from '@/theme/v3';

export default function NotFound() {
  const t = useT();
  return (
    <View style={{ flex: 1, justifyContent: 'center', backgroundColor: P.bone }}>
      <Backdrop kind="city" />
      <StatusBar style="dark" />
      <Empty low title={t('Bunday sahifa yoʻq')} text={t('Havola eskirgan yoki notoʻgʻri yozilgan.')} action={t('Bosh sahifaga')} onAction={() => router.replace('/')} />
    </View>
  );
}
