import { useFonts } from 'expo-font';
import {
  CormorantGaramond_400Regular, CormorantGaramond_400Regular_Italic,
  CormorantGaramond_500Medium, CormorantGaramond_600SemiBold,
} from '@expo-google-fonts/cormorant-garamond';
import { DMSans_400Regular, DMSans_500Medium, DMSans_700Bold } from '@expo-google-fonts/dm-sans';
import { CourierPrime_400Regular, CourierPrime_700Bold } from '@expo-google-fonts/courier-prime';
import { Cinzel_400Regular, Cinzel_600SemiBold } from '@expo-google-fonts/cinzel';
import { BigShouldersDisplay_700Bold, BigShouldersDisplay_900Black } from '@expo-google-fonts/big-shoulders-display';
import { IMFellEnglish_400Regular, IMFellEnglish_400Regular_Italic } from '@expo-google-fonts/im-fell-english';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { F } from './index';
import { TF } from './v3';

export function useAppFonts() {
  return useFonts({
    [F.serif]: CormorantGaramond_400Regular,
    [F.serifItalic]: CormorantGaramond_400Regular_Italic,
    [F.serifMedium]: CormorantGaramond_500Medium,
    [F.serifSemi]: CormorantGaramond_600SemiBold,
    [F.sans]: DMSans_400Regular,
    [F.sansMedium]: DMSans_500Medium,
    [F.sansBold]: DMSans_700Bold,
    [F.mono]: CourierPrime_400Regular,
    [F.monoBold]: CourierPrime_700Bold,
    [F.roman]: Cinzel_400Regular,
    [F.romanSemi]: Cinzel_600SemiBold,
    [F.block]: BigShouldersDisplay_900Black,
    [F.blockBold]: BigShouldersDisplay_700Bold,
    [F.fell]: IMFellEnglish_400Regular,
    [F.fellItalic]: IMFellEnglish_400Regular_Italic,
    // v3 design: Latin + Cyrillic + Uzbek ʻ in one file each (see scripts/build-fonts.py)
    [TF.displayMed]: require('../../assets/fonts/BirKunDisplay-500.ttf'),
    [TF.displaySemi]: require('../../assets/fonts/BirKunDisplay-600.ttf'),
    [TF.display]: require('../../assets/fonts/BirKunDisplay-700.ttf'),
    [TF.displayX]: require('../../assets/fonts/BirKunDisplay-800.ttf'),
    [TF.accent]: require('../../assets/fonts/BirKunAccent-Italic.ttf'),
    [TF.accentRoman]: require('../../assets/fonts/BirKunAccent-Regular.ttf'),
    [TF.body]: Inter_400Regular,
    [TF.bodyMed]: Inter_500Medium,
    [TF.bodySemi]: Inter_600SemiBold,
    [TF.bodyBold]: Inter_700Bold,
    [TF.mono]: require('../../assets/fonts/BirKunMono-400.ttf'),
    [TF.monoMed]: require('../../assets/fonts/BirKunMono-500.ttf'),
  });
}
