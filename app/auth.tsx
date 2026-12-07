import { AppIcon } from '@/components/AppIcon';
import { t, translatePair } from '@/i18n';
import { Href, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { appName } from '@/config/app';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { AppScreen } from '@/components/AppScreen';
import { SegmentedControl } from '@/components/SegmentedControl';
import { useApp } from '@/context/AppContext';
import { useDialog } from '@/context/DialogContext';
import { useLocale } from '@/context/LocaleContext';
import { useThemeImage } from '@/theme/images';
import { colors, createThemedStyles, radii, shadow, spacing, typography } from '@/theme/tokens';
import { isEmailNotConfirmedError } from '@/utils/authErrors';

type AuthMode = 'signin' | 'signup';

export default function AuthScreen() {
  useLocale();
  const duetLogo = useThemeImage('birds');
  const { modalMaxWidth } = useResponsiveLayout();
  const { user, signIn, signUp, resendSignUpConfirmation } = useApp();
  const { showDialog } = useDialog();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [legalAccepted, setLegalAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const [confirmationStatus, setConfirmationStatus] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      router.replace('/');
    }
  }, [user]);

  const resendConfirmation = async () => {
    try {
      setLoading(true);
      setConfirmationStatus(null);

      try {
        await signIn(email, password);
        setConfirmationVisible(false);
        return;
      } catch {
        // Для неподтверждённого адреса вход ожидаемо не пройдёт — тогда запрашиваем новое письмо.
      }

      await resendSignUpConfirmation(email);
      setConfirmationStatus(translatePair('Новое письмо отправлено. Проверьте входящие и папку «Спам».', 'A new email was sent. Check your inbox and spam folder.'));
    } catch (error) {
      setConfirmationStatus(error instanceof Error ? error.message : translatePair('Не получилось отправить письмо. Попробуйте ещё раз.', 'Could not send the email. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const submit = async () => {
    if (mode === 'signup' && !legalAccepted) return;

    if (!email.includes('@') || password.length < 6 || (mode === 'signup' && name.trim().length < 2)) {
      showDialog({
        title: t("Проверьте данные"),
        message: translatePair('Укажите имя, корректную почту и пароль не короче 6 символов.', 'Enter your name, a valid email address and a password of at least 6 characters.'),
        tone: 'warning',
      });
      return;
    }

    try {
      setLoading(true);
      if (mode === 'signin') {
        await signIn(email, password);
      } else {
        const signedIn = await signUp(name, email, password, legalAccepted);
        if (!signedIn) {
          setConfirmationStatus(null);
          setConfirmationVisible(true);
        }
      }
    } catch (error) {
      if (isEmailNotConfirmedError(error)) {
        setConfirmationStatus(translatePair('Почта пока не подтверждена. Запросите новое письмо и откройте в нём самую свежую ссылку.', 'Your email is not verified yet. Request a new message and open the latest link.'));
        setConfirmationVisible(true);
      } else {
        showDialog({
          title: mode === 'signin' ? t("Не получилось войти") : translatePair('Не получилось создать аккаунт', 'Could not create an account'),
          message: error instanceof Error ? error.message : translatePair('Попробуйте ещё раз.', 'Please try again.'),
          tone: 'danger',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppScreen contentContainerStyle={styles.content}>
      <Image source={duetLogo} resizeMode="contain" style={styles.brandLogo} accessible={false} />
      <View style={styles.heading}>
        <Text style={styles.brand}>{appName}</Text>
        <Text style={styles.subtitle}>{translatePair('Место для ваших общих воспоминаний и важных дат', 'A place for your shared memories and special days')}</Text>
      </View>

      <View style={styles.formCard}>
        <SegmentedControl
          value={mode}
          onChange={setMode}
          options={[
            { label: t("Войти"), value: 'signin' },
            { label: t("Создать аккаунт"), value: 'signup' },
          ]}
        />
        {mode === 'signup' ? (
          <AppInput
            label={translatePair('Как вас зовут', 'Your name')}
            placeholder={translatePair('Саша', 'Alex')}
            autoCapitalize="words"
            value={name}
            onChangeText={setName}
            textContentType="name"
          />
        ) : null}
        <AppInput
          label="Email"
          placeholder="name@example.com"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          textContentType="emailAddress"
        />
        <AppInput
          label={t("Пароль")}
          placeholder={translatePair('Минимум 6 символов', 'At least 6 characters')}
          secureTextEntry={!passwordVisible}
          value={password}
          onChangeText={setPassword}
          textContentType={mode === 'signup' ? 'newPassword' : 'password'}
          onSubmitEditing={() => void submit()}
          rightElement={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={passwordVisible ? t("Скрыть пароль") : t("Показать пароль")}
              accessibilityState={{ checked: passwordVisible }}
              hitSlop={8}
              style={styles.passwordVisibilityButton}
              onPress={() => setPasswordVisible((visible) => !visible)}
            >
              <AppIcon
                name={passwordVisible ? 'eye-outline' : 'eye-off-outline'}
                size={24}
                color={colors.muted}
              />
            </Pressable>
          }
        />
        {mode === 'signup' ? (
          <View style={styles.privacyNotice}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel={translatePair('Я принимаю Условия использования и Политику конфиденциальности', 'I accept the Terms of Use and Privacy Policy')}
              accessibilityState={{ checked: legalAccepted }}
              onPress={() => setLegalAccepted((accepted) => !accepted)}
              style={styles.privacyCheckboxTouch}
            >
              <View style={[styles.privacyCheckbox, legalAccepted && styles.privacyCheckboxChecked]}>
                {legalAccepted ? <AppIcon name="checkmark" size={18} color={colors.onPrimary} /> : null}
              </View>
            </Pressable>
            <View style={styles.privacyNoticeText}>
              <Text style={styles.privacy}>{translatePair('Я принимаю', 'I accept the')}</Text>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={translatePair('Открыть Условия использования', 'Open Terms of Use')}
                onPress={() => router.push('/terms' as Href)}
              >
                <Text style={styles.privacyLink}>{translatePair('Условия использования', 'Terms of Use')}</Text>
              </Pressable>
              <Text style={styles.privacy}>{translatePair('и', 'and the')}</Text>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={t("Открыть политику конфиденциальности")}
                onPress={() => router.push('/privacy' as Href)}
              >
                <Text style={styles.privacyLink}>{t("Политику конфиденциальности")}</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
        <AppButton
          label={mode === 'signin' ? t("Войти") : t("Создать аккаунт")}
          onPress={() => void submit()}
          disabled={mode === 'signup' && !legalAccepted}
          loading={loading}
        />
      </View>

      <Modal
        transparent
        animationType="fade"
        visible={confirmationVisible}
        statusBarTranslucent
        onRequestClose={() => setConfirmationVisible(false)}
      >
        <SafeAreaView style={styles.modalBackdrop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={translatePair('Закрыть окно подтверждения', 'Close verification dialog')}
            style={StyleSheet.absoluteFill}
            onPress={() => setConfirmationVisible(false)}
          />
          <View style={[styles.modalCard, { maxWidth: modalMaxWidth }]}>
            <View style={styles.modalIcon}>
              <AppIcon name="mail-open-outline" size={32} color={colors.primary} />
            </View>
            <View style={styles.modalCopy}>
              <Text style={styles.modalTitle}>{translatePair('Подтвердите почту', 'Verify your email')}</Text>
              <Text style={styles.modalText}>
                {translatePair('Мы отправили ссылку на ', 'We sent a link to ')}<Text style={styles.modalEmail}>{email.trim()}</Text>{translatePair('. Подтвердите почту, затем войдите с вашим email и паролем.', '. Verify your email, then sign in with your email address and password.')}
              </Text>
              {confirmationStatus ? <Text style={styles.modalStatus}>{confirmationStatus}</Text> : null}
            </View>
            <View style={styles.modalActions}>
              <AppButton
                label={t("Перейти ко входу")}
                onPress={() => {
                  setConfirmationVisible(false);
                  setMode('signin');
                }}
              />
              <AppButton
                label={translatePair('Отправить ещё раз', 'Resend email')}
                variant="secondary"
                loading={loading}
                onPress={() => void resendConfirmation()}
              />
              <AppButton label={t("Закрыть")} variant="ghost" onPress={() => setConfirmationVisible(false)} />
            </View>
          </View>
        </SafeAreaView>
      </Modal>
    </AppScreen>
  );
}

const styles = createThemedStyles({
  content: {
    justifyContent: 'center',
    gap: spacing.xxl,
    maxWidth: 640,
  },
  brandLogo: {
    alignSelf: 'center',
    width: 148,
    height: 104,
  },
  heading: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  brand: {
    ...typography.title,
    color: colors.text,
  },
  subtitle: {
    ...typography.body,
    color: colors.muted,
    textAlign: 'center',
    maxWidth: 330,
  },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  passwordVisibilityButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
  },
  privacyNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  privacyCheckboxTouch: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyCheckbox: {
    width: 24,
    height: 24,
    borderRadius: radii.sm,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyCheckboxChecked: {
    backgroundColor: colors.primary,
  },
  privacyNoticeText: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: spacing.xs,
  },
  privacy: {
    ...typography.caption,
    color: colors.text,
  },
  privacyLink: {
    ...typography.caption,
    color: colors.primary,
    textDecorationLine: 'underline',
  },
  modalBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    backgroundColor: colors.overlay,
  },
  modalCard: {
    width: '100%',
    padding: spacing.xxl,
    gap: spacing.xl,
    borderRadius: radii.xl,
    backgroundColor: colors.background,
    ...shadow,
  },
  modalIcon: {
    width: 64,
    height: 64,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.lg,
    backgroundColor: colors.softAccent,
    transform: [{ rotate: '-5deg' }],
  },
  modalCopy: {
    alignItems: 'center',
    gap: spacing.md,
  },
  modalTitle: {
    ...typography.sectionTitle,
    color: colors.text,
    textAlign: 'center',
  },
  modalText: {
    ...typography.body,
    color: colors.muted,
    textAlign: 'center',
  },
  modalEmail: {
    fontWeight: '600',
    color: colors.secondary,
  },
  modalStatus: {
    ...typography.label,
    color: colors.success,
    textAlign: 'center',
  },
  modalActions: {
    gap: spacing.sm,
  },
});
