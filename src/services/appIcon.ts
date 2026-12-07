import { t } from '@/i18n';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import type { ThemeName } from '@/theme/tokens';

const iconNames: Record<ThemeName, string | null> = {
  rose: null,
  emerald: 'emerald',
  honey: 'honey',
  sapphire: 'sapphire',
  terracotta: 'terracotta',
  graphite: 'graphite',
};

export async function applyThemeAppIcon(theme: ThemeName): Promise<boolean> {
  if (Platform.OS === 'web' || Constants.expoVersion) return true;

  try {
    const { getAppIconState, getAvailableIcons, setAppIcon, supportsAlternateIcons } = await import('expo-awesome-app-icon');
    const nextIcon = iconNames[theme];

    if (!supportsAlternateIcons() || (nextIcon && !getAvailableIcons().includes(nextIcon))) {
      console.warn('Alternate app icons are missing from this native build.');
      return false;
    }
    const state = getAppIconState();
    if (state.installed === nextIcon && !state.isPending) return true;

    // Android applies a deferred selection only after the app is backgrounded.
    // Theme switching reloads the app, so apply the launcher alias immediately.
    await setAppIcon(nextIcon);
    return true;
  } catch (error) {
    console.warn(t("Не удалось синхронизировать иконку приложения с темой."), error);
    return false;
  }
}
