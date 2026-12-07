import { t } from '@/i18n';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { reloadAppAsync } from 'expo';
import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import { applyThemeAppIcon } from '@/services/appIcon';
import {
  colors,
  setActiveTheme,
  type AppColors,
  type ThemeName,
} from '@/theme/tokens';

const THEME_STORAGE_KEY = 'duet:theme';

type ThemeContextValue = {
  theme: ThemeName;
  colors: AppColors;
  themeTransitioning: boolean;
  iconSyncFailed: boolean;
  setTheme: (theme: ThemeName) => Promise<void>;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: PropsWithChildren) {
  const [theme, setThemeState] = useState<ThemeName>('rose');
  const [themeTransitioning, setThemeTransitioning] = useState(false);
  const [iconSyncFailed, setIconSyncFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const themeRef = useRef<ThemeName>('rose');

  useEffect(() => {
    let cancelled = false;

    void AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((storedTheme) => {
        if (cancelled) return;
        const nextTheme: ThemeName =
          storedTheme === 'emerald' ||
          storedTheme === 'honey' ||
          storedTheme === 'sapphire' ||
          storedTheme === 'terracotta' ||
          storedTheme === 'graphite'
            ? storedTheme
            : 'rose';
        themeRef.current = nextTheme;
        setActiveTheme(nextTheme);
        setThemeState(nextTheme);
        void applyThemeAppIcon(nextTheme).then((applied) => {
          if (!cancelled) setIconSyncFailed(!applied);
        });
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const setTheme = useCallback(async (nextTheme: ThemeName) => {
    if (nextTheme === themeRef.current) return;

    setThemeTransitioning(true);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, nextTheme);

      themeRef.current = nextTheme;
      setActiveTheme(nextTheme);
      setThemeState(nextTheme);
      setIconSyncFailed(!(await applyThemeAppIcon(nextTheme)));
      await new Promise((resolve) => setTimeout(resolve, 1000));
      await reloadAppAsync(t("Тема приложения изменена"));
    } catch {
      throw new Error(t("Не удалось сохранить тему. Попробуйте ещё раз."));
    } finally {
      setThemeTransitioning(false);
    }
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, colors, themeTransitioning, iconSyncFailed, setTheme }),
    [setTheme, theme, themeTransitioning, iconSyncFailed],
  );

  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.background }} />;

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}
