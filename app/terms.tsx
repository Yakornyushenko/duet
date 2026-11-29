import { Href, Stack, router } from 'expo-router';
import { Platform, Pressable, Text, View } from 'react-native';

import { AppScreen } from '@/components/AppScreen';
import { BackButton } from '@/components/BackButton';
import { appName } from '@/config/app';
import { supportEmail } from '@/config/support';
import { TERMS_VERSION } from '@/config/legal';
import { colors, createThemedStyles, radii, spacing, typography } from '@/theme/tokens';

const sections = [
  {
    title: '1. О приложении',
    text: `${appName} помогает двум связанным пользователям сохранять даты, заметки, желания, ответы и фотографии. Создавая аккаунт, вы принимаете эти условия использования. Политика конфиденциальности отдельно объясняет, как обрабатываются персональные данные.`,
  },
  {
    title: '2. Ваши материалы и права на них',
    text: 'Вы сохраняете права на добавленные вами фотографии, тексты и другие материалы. Вы подтверждаете, что создали их сами либо вправе размещать их в приложении и показывать связанному с вами партнёру. Если это необходимо, вы получаете согласие изображённых людей и разрешения других правообладателей. Не размещайте материалы, нарушающие права других лиц или закон.',
  },
  {
    title: '3. Разрешение на работу с материалами',
    text: `Загружая или добавляя материалы, вы предоставляете оператору ${appName} безвозмездную неисключительную лицензию на использование этих материалов на территории всех стран исключительно для работы приложения: сохранять и воспроизводить их на серверах и устройствах, создавать технические и резервные копии, изменять формат или размер без изменения содержания, передавать для хранения и обработки техническим подрядчикам и показывать вам и вашему связанному партнёру в интерфейсе ${appName}. Разрешение действует, пока материалы доступны в вашем аккаунте или общем пространстве, а после удаления — только на время удаления технических и резервных копий в сроки, указанные в Политике конфиденциальности. Право собственности на материалы к оператору не переходит.`,
  },
  {
    title: '4. Где материалы не используются',
    text: `Это разрешение не включает публикацию ваших материалов для всех пользователей, использование в рекламе ${appName}, социальных сетях или на странице приложения в магазине. Для такого использования мы отдельно запросим разрешение. Доступ связанного партнёра к общим материалам описан в Политике конфиденциальности.`,
  },
  {
    title: '5. Удаление и обращения',
    text: `Вы можете удалять материалы доступными в приложении способами или удалить аккаунт. Общие материалы могут оставаться доступными связанному партнёру в случаях и на сроки, указанные в Политике конфиденциальности. По вопросам прав на материалы и удаления напишите на ${supportEmail || 'адрес поддержки, указанный в приложении'}.`,
  },
] as const;

export default function TermsScreen() {
  return (
    <AppScreen contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Условия использования' }} />
      {Platform.OS !== 'web' ? (
        <BackButton onPress={() => router.canGoBack() ? router.back() : router.replace('/auth')} />
      ) : null}
      <Text style={styles.title}>Условия использования {appName}</Text>
      <Text style={styles.version}>Редакция от 29 ноября 2026 года · {TERMS_VERSION}</Text>
      {sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          <Text style={styles.body}>{section.text}</Text>
        </View>
      ))}
      <Pressable accessibilityRole="link" onPress={() => router.push('/privacy' as Href)}>
        <Text style={styles.link}>Политика конфиденциальности</Text>
      </Pressable>
    </AppScreen>
  );
}

const styles = createThemedStyles({
  content: { maxWidth: 720, gap: spacing.xl },
  title: { ...typography.title, color: colors.text },
  version: { ...typography.caption, color: colors.muted },
  section: {
    gap: spacing.md,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
  },
  sectionTitle: { ...typography.cardTitle, color: colors.text },
  body: { ...typography.body, color: colors.muted },
  link: { ...typography.body, color: colors.primary, textDecorationLine: 'underline' },
});
