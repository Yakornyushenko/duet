import { useLocale } from '@/context/LocaleContext';
import { t, isEnglish } from '@/i18n';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Linking, StyleSheet, Text, View } from 'react-native';

import { AppScreen } from '@/components/AppScreen';
import { appName, quotedAppName } from '@/config/app';
import { useThemeImage } from '@/theme/images';
import { colors, createThemedStyles, radii, shadow, spacing, typography } from '@/theme/tokens';
import { getEmailConfirmationError } from '@/utils/authLink';

export default function EmailConfirmedScreen() {
  useLocale();
  const duetLogo = useThemeImage('birds');
  const [confirmationError, setConfirmationError] = useState<string | null>();

  useEffect(() => {
    void Linking.getInitialURL()
      .then((url) => setConfirmationError(getEmailConfirmationError(url)))
      .catch(() => setConfirmationError(null));
  }, []);

  const checking = confirmationError === undefined;
  const failed = Boolean(confirmationError);
  const title = checking ? t("Проверяем подтверждение") : failed ? t("Почта не подтверждена") : t("Почта подтверждена");

  return (
    <AppScreen scroll={false} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: `${title} — ${appName}` }} />

      <View style={styles.brandRow}>
        <Image source={duetLogo} resizeMode="contain" style={styles.logo} accessible={false} />
        <Text style={styles.brand}>{appName}</Text>
      </View>

      <View style={styles.card}>
        <View style={[styles.statusIcon, failed && styles.failureIcon]}>
          <Text style={styles.statusIconText}>{checking ? '…' : failed ? '!' : '✓'}</Text>
        </View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.body}>
          {checking
            ? t("Пожалуйста, подождите.")
            : confirmationError ?? (isEnglish() ? `You can now return to ${quotedAppName} and sign in with your email and password.` : `Теперь вы можете вернуться в приложение ${quotedAppName} и войти с вашим email и паролем.`)}
        </Text>
        {!checking ? <Text style={styles.hint}>{t("Эту страницу можно закрыть.")}</Text> : null}
      </View>
    </AppScreen>
  );
}

const styles = createThemedStyles({
  content: {
    justifyContent: 'center',
    gap: spacing.xxl,
  },
  brandRow: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  logo: {
    width: 128,
    height: 96,
  },
  brand: {
    ...typography.sectionTitle,
    color: colors.text,
  },
  card: {
    alignItems: 'center',
    gap: spacing.lg,
    padding: spacing.xxxl,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    ...shadow,
  },
  statusIcon: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.round,
    backgroundColor: colors.primary,
  },
  failureIcon: {
    backgroundColor: colors.danger,
  },
  statusIconText: {
    color: colors.white,
    fontSize: 38,
    lineHeight: 44,
    fontWeight: '700',
  },
  title: {
    ...typography.title,
    color: colors.text,
    textAlign: 'center',
  },
  body: {
    ...typography.body,
    color: colors.muted,
    textAlign: 'center',
  },
  hint: {
    ...typography.caption,
    color: colors.muted,
    textAlign: 'center',
  },
});
