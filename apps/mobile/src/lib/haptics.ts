import * as Haptics from 'expo-haptics';
import { usePrefs } from '@/store/session';

const on = () => usePrefs.getState().ticks;

/** Light tick for every tap. */
export const tap = () => { if (on()) Haptics.selectionAsync().catch(() => {}); };

/** Firmer knock for something landing: a seal, a wheel that stops. */
export const knock = (style: keyof typeof Haptics.ImpactFeedbackStyle = 'Medium') => { if (on()) Haptics.impactAsync(Haptics.ImpactFeedbackStyle[style]).catch(() => {}); };

/** Result of an action: 'Success' | 'Warning' | 'Error'. */
export const buzz = (kind: keyof typeof Haptics.NotificationFeedbackType) => { if (on()) Haptics.notificationAsync(Haptics.NotificationFeedbackType[kind]).catch(() => {}); };
