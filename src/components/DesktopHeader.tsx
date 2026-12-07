import { useLocale } from '@/context/LocaleContext';
import { router, usePathname } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { appName } from '@/config/app';
import { t, isEnglish, translatePair } from '@/i18n';
import { colors, createThemedStyles, radii, spacing, typography } from '@/theme/tokens';

type DesktopSection = 'home' | 'calendar' | 'more';

const navigation: { label: string; section: DesktopSection; href: '/(tabs)' | '/(tabs)/calendar' | '/(tabs)/more' }[] = [
  { label: 'Главная', section: 'home', href: '/(tabs)' },
  { label: 'Календарь', section: 'calendar', href: '/(tabs)/calendar' },
  { label: 'Ещё', section: 'more', href: '/(tabs)/more' },
];

function getActiveSection(pathname: string): DesktopSection {
  if (pathname === '/') return 'home';
  if (pathname === '/calendar' || pathname === '/date' || pathname === '/date-form' || pathname === '/event-reminders') return 'calendar';
  return 'more';
}

export function DesktopHeader() {
  useLocale();
  const pathname = usePathname();
  const activeSection = getActiveSection(pathname);
  const { horizontalPadding, wideContentMaxWidth } = useResponsiveLayout();

  return (
    <View style={styles.header}>
      <View style={[styles.content, { maxWidth: wideContentMaxWidth, paddingHorizontal: horizontalPadding }]}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`${appName} — ${translatePair("на главную", "go to home")}`}
          onPress={() => router.replace('/(tabs)')}
          style={({ pressed }) => [styles.brand, pressed && styles.pressed]}
        >
          <Text style={styles.brandMark}>D</Text>
          <Text style={styles.brandText}>{appName}</Text>
        </Pressable>

        <View accessibilityRole="tablist" style={styles.navigation}>
          {navigation.map((item) => {
            const selected = activeSection === item.section;
            return (
              <Pressable
                key={item.section}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => router.replace(item.href)}
                style={({ pressed }) => [styles.item, selected && styles.selectedItem, pressed && styles.pressed]}
              >
                <Text style={[styles.itemText, selected && styles.selectedItemText]}>{t(item.label)}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = createThemedStyles({
  header: {
    minHeight: 72,
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  content: {
    width: '100%',
    minHeight: 72,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xl,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
  },
  brandMark: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: colors.primary,
    color: colors.onPrimary,
    fontSize: 18,
    lineHeight: 36,
    fontWeight: '700',
    textAlign: 'center',
  },
  brandText: {
    ...typography.sectionTitle,
    color: colors.text,
  },
  navigation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: radii.round,
    backgroundColor: colors.softAccent,
  },
  item: {
    minHeight: 42,
    minWidth: 96,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radii.round,
  },
  selectedItem: {
    backgroundColor: colors.surface,
  },
  itemText: {
    ...typography.label,
    color: colors.muted,
  },
  selectedItemText: {
    color: colors.primary,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.68,
  },
});
