import { useReducedMotion } from 'react-native-reanimated';
import { usePrefs } from '@/store/session';

/** True when nothing should move: the phone asks for reduced motion, or the member turned animations off in settings. */
export function useStill() {
  const system = useReducedMotion();
  const calm = usePrefs((s) => s.calm);
  return system || calm;
}
