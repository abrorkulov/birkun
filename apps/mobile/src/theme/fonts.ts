import { useFonts } from 'expo-font';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { TF } from './v3';

export function useAppFonts() {
  return useFonts({
    // Latin + Cyrillic + Uzbek ʻ in one file each (see scripts/build-fonts.py)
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
