import { useFonts } from 'expo-font';
// one file per weight: the package root would bundle every weight and italic
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { SourceSerif4_500Medium } from '@expo-google-fonts/source-serif-4/500Medium';
import { SourceSerif4_600SemiBold } from '@expo-google-fonts/source-serif-4/600SemiBold';
import { SourceSerif4_700Bold } from '@expo-google-fonts/source-serif-4/700Bold';
import { SourceSerif4_800ExtraBold } from '@expo-google-fonts/source-serif-4/800ExtraBold';
import { TF } from './v3';

export function useAppFonts() {
  return useFonts({
    [TF.displayMed]: SourceSerif4_500Medium,
    [TF.displaySemi]: SourceSerif4_600SemiBold,
    [TF.display]: SourceSerif4_700Bold,
    [TF.displayX]: SourceSerif4_800ExtraBold,
    [TF.body]: Inter_400Regular,
    [TF.bodyMed]: Inter_500Medium,
    [TF.bodySemi]: Inter_600SemiBold,
    [TF.bodyBold]: Inter_700Bold,
  });
}
