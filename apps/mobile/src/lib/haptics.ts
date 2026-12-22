import * as Haptics from 'expo-haptics';

/** Light tick for every tap. */
export const tap = () => Haptics.selectionAsync().catch(() => {});
