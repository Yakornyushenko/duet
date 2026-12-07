import { Href, Stack, router } from 'expo-router';
import { Platform, Pressable, Text, View } from 'react-native';

import { AppScreen } from '@/components/AppScreen';
import { BackButton } from '@/components/BackButton';
import { appName } from '@/config/app';
import { supportEmail } from '@/config/support';
import { TERMS_VERSION } from '@/config/legal';
import { useLocale } from '@/context/LocaleContext';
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

const sectionsEn = [
  {
    title: '1. About the app',
    text: `${appName} lets two connected users store dates, notes, wishes, answers and photos. By creating an account, you accept these Terms of Use. The Privacy Policy separately explains how personal data is processed.`,
  },
  {
    title: '2. Your content and rights',
    text: 'You retain the rights to the photos, text and other content you upload. You confirm that you created the content or have permission to post it and share it with your partner. If necessary, obtain consent from the people pictured and permission from other rights holders. Do not post content that infringes the rights of others.',
  },
  {
    title: '3. Permission to process content',
    text: `When you upload or send content, you give the operator of ${appName} a nonexclusive, free permission to use that content during its storage solely to operate the app: store and display it on servers and devices, create technical and backup copies, resize images for app features, transmit it for storage and technical processing, and display it to your partner in the ${appName} interface. This permission lasts while the content remains available in your account or shared space. After deletion, it lasts only for temporary technical and backup copies within the periods stated in the Privacy Policy. Ownership of your content does not transfer to us.`,
  },
  {
    title: '4. How we do not use your content',
    text: `Without your permission, we do not publish your content for other users, use it in ${appName} advertising or social media, or transfer it outside the app for publication. We ask for separate permission for such uses. How your partner can access your content is described in the Privacy Policy.`,
  },
  {
    title: '5. Deletion and contact',
    text: `You can delete content available in the app using its deletion features. Shared content may remain available to your partner after you leave, within the periods stated in the Privacy Policy. For questions about content rights or account deletion, contact ${supportEmail || 'the support address shown in the app'}.`,
  },
] as const;

export default function TermsScreen() {
  const { language } = useLocale();
  const en = language === 'en';
  return (
    <AppScreen contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: en ? 'Terms of Use' : 'Условия использования' }} />
      {Platform.OS !== 'web' ? (
        <BackButton onPress={() => router.canGoBack() ? router.back() : router.replace('/auth')} />
      ) : null}
      <Text style={styles.title}>{en ? 'Terms of Use' : 'Условия использования'} {appName}</Text>
      <Text style={styles.version}>{en ? 'Updated November 29, 2026' : 'Редакция от 29 ноября 2026 года'} · {TERMS_VERSION}</Text>
      {(en ? sectionsEn : sections).map((section) => (
        <View key={section.title} style={styles.section}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          <Text style={styles.body}>{section.text}</Text>
        </View>
      ))}
      <Pressable accessibilityRole="link" onPress={() => router.push('/privacy' as Href)}>
        <Text style={styles.link}>{en ? 'Privacy Policy' : 'Политика конфиденциальности'}</Text>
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
