import { Href, Stack, router } from 'expo-router';
import { Image, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { BackButton } from '@/components/BackButton';
import { AppScreen } from '@/components/AppScreen';
import { appName, quotedAppName } from '@/config/app';
import { supportEmail } from '@/config/support';
import { useLocale } from '@/context/LocaleContext';
import { privacySectionsEn } from '@/data/privacyEn';
import { useThemeImage } from '@/theme/images';
import { colors, createThemedStyles, radii, shadow, spacing, typography } from '@/theme/tokens';

const privacySections = [
  {
    title: '1. Оператор и область действия',
    paragraphs: [
      `Настоящая политика конфиденциальности относится к мобильному приложению ${quotedAppName} и его публичным веб-страницам. ${quotedAppName} — закрытое пространство двух партнёров для общих дат, заметок, желаний, фотографий и вопросов дня.`,
      `Оператором персональных данных и разработчиком приложения ${quotedAppName} является физическое лицо, применяющее налог на профессиональный доход (самозанятый). Связаться с оператором по вопросам конфиденциальности можно по email, указанному в разделе «Контакты».`,
    ],
  },
  {
    title: '2. Какие данные обрабатываются',
    bullets: [
      'данные аккаунта: адрес электронной почты, имя профиля, идентификатор пользователя и данные сессии;',
      'данные пары: состав пары, дата начала отношений, код приглашения и технические сведения об объединении пространств;',
      'созданное содержимое: важные даты и категории, отметки выполнения, заметки и списки, желания, описания, комментарии и выбранные фотографии;',
      'вопросы дня: настройки, подтверждение совершеннолетия для категории вопросов об интимной стороне отношений, выбранное время, часовой пояс, вопросы и ответы пользователей;',
      'уведомления: Expo push-токен и сведения, необходимые поставщикам уведомлений для доставки сообщения;',
      'служебные письма: адрес получателя, содержимое письма для подтверждения регистрации, восстановления доступа или изменения email и технические сведения о доставке;',
      'локальные данные: защищённая сессия, настройки напоминаний и временные черновики заметок;',
      'технические сведения: поставщики инфраструктуры могут обрабатывать IP-адрес, сведения о браузере или устройстве, время и результат запроса, идентификатор установки и журналы ошибок для безопасности и работоспособности сервиса.',
    ],
  },
  {
    title: '3. Пароль, разрешения и чувствительные сведения',
    paragraphs: [
      `Пароль передаётся непосредственно в Supabase Auth по защищённому соединению и обрабатывается сервисом авторизации. ${quotedAppName} и его разработчик не получают пароль в открытом виде.`,
      `При добавлении фотографии ${quotedAppName} открывает системный выбор файлов и получает только выбранное пользователем изображение. Приложение не запрашивает доступ к камере, микрофону, контактам, точному или примерному местоположению.`,
      `В настройках приложения ${quotedAppName} есть необязательная категория вопросов для пары об интимной стороне отношений. Она доступна только совершеннолетним пользователям после отдельного подтверждения и согласия обоих партнёров. Категорию можно отключить; ещё не раскрытые личные вопросы при этом отменяются.`,
      `Пользователь сам решает, что написать в свободном поле ответа. Вопросы в приложении ${quotedAppName} не требуют сообщать сведения о здоровье, политических или религиозных взглядах, национальности и другие специальные категории персональных данных. Просим не указывать в ответах избыточные персональные данные — свои или третьих лиц.`,
    ],
  },
  {
    title: '4. Для чего используются данные',
    bullets: [
      'создание аккаунта, вход, восстановление доступа и защита сессии;',
      'отправка служебных писем для подтверждения регистрации, восстановления доступа и изменения email;',
      'синхронизация закрытого пространства пары между устройствами;',
      'хранение и показ созданных дат, заметок, желаний, фотографий, комментариев и ответов;',
      'доставка локальных напоминаний и push-уведомлений, выбранных пользователем;',
      'ответы на обращения в поддержку, обеспечение безопасности, предотвращение злоупотреблений и устранение ошибок.',
    ],
  },
  {
    title: '5. Кто видит данные и кому они передаются',
    paragraphs: [
      'Содержимое общего пространства доступно пользователю и связанному с ним партнёру. Ответ на вопрос дня до раскрытия доступен только его автору и открывается партнёру после ответа обоих. Не передавайте код приглашения посторонним.',
      'Пользователь сохраняет права на добавленные им материалы. Условия использования приложения определяют разрешение на техническую обработку материалов и их показ связанному партнёру. Материалы не публикуются для всех пользователей и не используются в рекламе без отдельного разрешения.',
      `Supabase используется для авторизации, базы данных, серверных функций и хранения фотографий. Resend используется как SMTP-поставщик для отправки служебных писем Supabase Auth; для этого он получает адрес получателя, содержимое письма со служебной ссылкой и технические сведения о результате доставки. Expo и Google Firebase Cloud Messaging используются для выдачи push-токена и доставки уведомлений на Android; на iOS в доставке может участвовать Apple Push Notification service. Cloudflare обслуживает публичные веб-страницы ${quotedAppName}.`,
      'Эти организации выступают поставщиками услуг и получают только сведения, необходимые для соответствующей функции. Оператор также может раскрыть данные, если этого требует применимый закон или действительный запрос уполномоченного органа.',
      'Оператор технически имеет административный доступ к облачному проекту. Он используется только для поддержки, безопасности, устранения ошибок, исполнения запроса пользователя или требования закона.',
    ],
  },
  {
    title: '6. Продажа данных, реклама и аналитика',
    paragraphs: [
      `${quotedAppName} не продаёт и не сдаёт персональные данные в аренду, не использует их для сторонней рекламы и не передаёт рекламным сетям. В текущей версии приложения отсутствуют сторонние SDK рекламы, аналитики поведения и автоматического сбора отчётов о сбоях.`,
      'Отслеживание открытий писем и переходов по ссылкам в Resend не используется. Сохраняются только сведения, необходимые для отправки, защиты от злоупотреблений и контроля результата доставки.',
      `${quotedAppName} не собирает IMEI, IMSI, серийный номер SIM-карты, Android Advertising ID или перечень установленных на устройстве приложений.`,
    ],
  },
  {
    title: '7. Хранение и трансграничная обработка',
    paragraphs: [
      `Основные данные хранятся в настроенном для проекта регионе Supabase. Инфраструктура Supabase, Resend, Expo, Google, Apple и их поставщиков может находиться за пределами страны пользователя, поэтому при использовании приложения ${quotedAppName} возможна трансграничная обработка данных. Resend отправляет письма через выбранный европейский регион, но хранит данные сервиса, включая содержимое писем и журналы доставки, в США.`,
      'Данные в активной базе и файловом хранилище сохраняются, пока существует аккаунт либо пока они необходимы для соответствующей функции. Отдельные записи пользователь может удалять непосредственно в приложении.',
      'После удаления данных остаточные записи могут сохраняться в автоматических резервных копиях базы Supabase до 7 дней, а в технических журналах Supabase — до 1 дня, после чего удаляются автоматически. Загруженные фотографии не входят в резервные копии базы данных. При текущем тарифе Resend сведения о служебных письмах и их доставке хранятся до 30 дней.',
    ],
  },
  {
    title: '8. Как защищаются данные',
    paragraphs: [
      'Передача данных между приложением и облачными сервисами выполняется по HTTPS с использованием современного шифрования. Доступ к данным пары ограничивается авторизацией, политиками доступа базы данных и проверками на сервере.',
      'Фотографии хранятся в закрытом хранилище и выдаются авторизованным участникам пространства по временным ссылкам. Сессия на поддерживаемых мобильных устройствах сохраняется в защищённом хранилище. Доступ администратора к инфраструктуре ограничивается необходимыми рабочими задачами.',
      'Ни один способ хранения не исключает риск полностью. При обнаружении инцидента оператор принимает разумные меры для ограничения последствий и выполняет обязанности по уведомлению, предусмотренные применимым законодательством.',
    ],
  },
  {
    title: '9. Удаление аккаунта и данных',
    paragraphs: [
      'Удалить аккаунт можно в приложении: «Ещё → Профиль → Удалить аккаунт и данные». Внешняя инструкция и способ направить запрос доступны по адресу https://duet.by/delete-account.',
      'После завершения удаления удаляются аккаунт авторизации, профиль, участие в паре, push-токены, ответы, созданные даты, желания, комментарии и загруженные пользователем фотографии. Серверные сессии аккаунта прекращаются. При удалении внутри приложения локальная сессия, черновики и настройки очищаются на текущем устройстве.',
      'Если пространство использовалось вместе с партнёром, данные партнёра не удаляются. Совместные элементы без однозначно определённого автора могут оставаться у партнёра до удаления соответствующего материала или аккаунта партнёра, но связь с удалённым аккаунтом удаляется. Если партнёра нет, личное пространство удаляется целиком.',
      'Запрос через поддержку выполняется не позднее 30 календарных дней после подтверждения владения аккаунтом. Переписка по запросу хранится ещё 30 дней после его выполнения, затем удаляется. Локальные черновики на других устройствах не могут быть удалены удалённо; их можно удалить, очистив данные приложения или удалив приложение с соответствующего устройства.',
      'Остаточные записи в резервных копиях базы и технических журналах удаляются в сроки, указанные в разделе 7. Если применимый закон требует сохранить отдельные сведения для безопасности, предотвращения мошенничества или исполнения юридической обязанности, они хранятся только в течение установленного законом срока; оператор сообщит об этом пользователю.',
    ],
  },
  {
    title: '10. Платежи',
    paragraphs: [
      `Текущая версия приложения ${quotedAppName} не принимает платежи и не собирает номера банковских карт, банковских счетов или историю покупок.`,
    ],
  },
  {
    title: '11. Ваши права и выбор',
    bullets: [
      'получить сведения об обработке своих данных и запросить доступ к ним;',
      'исправлять имя и созданное содержимое или удалять отдельные записи;',
      'отозвать разрешения устройства и отключить уведомления или категорию вопросов об интимной стороне отношений;',
      'если вход в приложение недоступен, запросить через email поддержки удаление аккаунта и связанных с ним данных;',
      'отозвать согласие путём отключения необязательной функции или удаления аккаунта;',
      'обратиться в уполномоченный орган по защите персональных данных своей страны.',
    ],
  },
  {
    title: '12. Возрастные ограничения и изменения политики',
    paragraphs: [
      `${quotedAppName} предназначен для пользователей старше 18 лет. Если вы считаете, что несовершеннолетний передал приложению ${quotedAppName} персональные данные, сообщите об этом оператору — сведения будут проверены и удалены при наличии оснований.`,
      'Политика может обновляться при изменении функций, поставщиков или требований законодательства. Новая редакция публикуется на этой странице с новой датой. О существенных изменениях пользователям может быть сообщено внутри приложения.',
    ],
  },
] as const;

export default function PrivacyScreen() {
  const { language } = useLocale();
  const en = language === 'en';
  const sections = en ? privacySectionsEn : privacySections;
  const duetLogo = useThemeImage('birds');
  return (
    <AppScreen contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: `${en ? 'Privacy Policy' : 'Политика конфиденциальности'} ${quotedAppName}` }} />

      {Platform.OS !== 'web' ? (
        <BackButton onPress={() => router.canGoBack() ? router.back() : router.replace('/auth')} />
      ) : null}

      <View style={styles.header}>
        <Image source={duetLogo} resizeMode="contain" style={styles.logo} accessible={false} />
        <Text style={styles.brand}>{appName}</Text>
        <Text style={styles.title}>{en ? 'Privacy Policy' : 'Политика конфиденциальности'}</Text>
        <Text style={styles.updatedAt}>{en ? 'Updated November 29, 2026' : 'Обновлено 29 ноября 2026 года'}</Text>
      </View>

      <View style={styles.introCard}>
        <View style={styles.introAccent} />
        <Text style={styles.introLabel}>{en ? 'In brief' : 'Коротко'}</Text>
        <Text style={styles.intro}>
          {en ? `This policy explains what data ${quotedAppName} receives, how it uses and protects it, who receives it and how you can delete your data.` : `Эта политика объясняет, какие данные ${quotedAppName} получает, как использует и защищает их, кому передаёт и как вы можете удалить свои данные.`}
        </Text>
        <Pressable accessibilityRole="link" onPress={() => router.push('/terms' as Href)}>
          <Text style={styles.termsLink}>{en ? 'Terms of Use and rights to your content' : 'Условия использования и права на ваши материалы'}</Text>
        </Pressable>
      </View>

      {sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          {'paragraphs' in section
            ? section.paragraphs.map((paragraph) => <Text key={paragraph} style={styles.body}>{paragraph}</Text>)
            : section.bullets.map((bullet) => (
              <View key={bullet} style={styles.bulletRow}>
                <Text style={styles.bullet}>•</Text>
                <Text style={styles.bulletText}>{bullet}</Text>
              </View>
            ))}
        </View>
      ))}

      <Pressable
        accessibilityRole="link"
        accessibilityLabel={en ? 'Open account deletion page' : 'Открыть страницу удаления аккаунта'}
        onPress={() => router.push('/delete-account' as Href)}
        style={({ pressed }) => [styles.deletionLink, pressed && styles.pressed]}
      >
        <View style={styles.deletionLinkCopy}>
          <Text style={styles.deletionLinkLabel}>{en ? 'Manage data' : 'Управление данными'}</Text>
          <Text style={styles.deletionLinkText}>{en ? 'Delete account and data' : 'Удаление аккаунта и данных'}</Text>
        </View>
        <Text style={styles.linkArrow}>→</Text>
      </Pressable>

      <View style={styles.contactCard}>
        <Text style={styles.sectionTitle}>{en ? '13. Contact' : '13. Контакты'}</Text>
        <Text style={styles.body}>
          {en ? `For questions about privacy, data processing or deletion, contact the developer of ${quotedAppName}.` : `По вопросам конфиденциальности, обработки или удаления данных напишите разработчику приложения ${quotedAppName}.`}
        </Text>
        {supportEmail ? (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={en ? `Email ${supportEmail}` : `Написать на ${supportEmail}`}
            onPress={() => void Linking.openURL(`mailto:${supportEmail}`)}
            style={({ pressed }) => [styles.emailButton, pressed && styles.pressed]}
          >
            <Text selectable style={styles.email}>{en ? 'Email' : 'Написать'}: {supportEmail}</Text>
            <Text style={styles.emailArrow}>→</Text>
          </Pressable>
        ) : (
          <Text style={styles.missingContact}>
            {en ? 'A support email address will be added before the app is published.' : 'Email поддержки будет указан до публикации приложения.'}
          </Text>
        )}
      </View>
    </AppScreen>
  );
}

const styles = createThemedStyles({
  content: {
    maxWidth: 720,
    gap: spacing.xl,
  },
  header: {
    alignItems: 'center',
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  logo: {
    width: 148,
    height: 96,
    marginBottom: -spacing.md,
  },
  brand: {
    ...typography.cardTitle,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.title,
    color: colors.text,
    textAlign: 'center',
  },
  updatedAt: {
    ...typography.caption,
    color: colors.muted,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  introCard: {
    position: 'relative',
    gap: spacing.sm,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.softAccent,
    overflow: 'hidden',
  },
  introAccent: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 5,
    backgroundColor: colors.primary,
  },
  introLabel: {
    ...typography.label,
    color: colors.primary,
    fontWeight: '700',
  },
  intro: {
    ...typography.body,
    color: colors.secondary,
  },
  termsLink: {
    ...typography.body,
    color: colors.primary,
    textDecorationLine: 'underline',
  },
  section: {
    gap: spacing.md,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
  },
  sectionTitle: {
    ...typography.cardTitle,
    color: colors.text,
  },
  body: {
    ...typography.body,
    color: colors.muted,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  bullet: {
    ...typography.body,
    color: colors.primary,
  },
  bulletText: {
    ...typography.body,
    flex: 1,
    color: colors.muted,
  },
  contactCard: {
    gap: spacing.md,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    ...shadow,
  },
  deletionLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 76,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    ...shadow,
  },
  deletionLinkCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  deletionLinkLabel: {
    ...typography.caption,
    color: colors.muted,
  },
  deletionLinkText: {
    ...typography.cardTitle,
    color: colors.danger,
  },
  linkArrow: {
    fontSize: 26,
    lineHeight: 30,
    color: colors.danger,
  },
  emailButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.sm,
    minHeight: 44,
  },
  email: {
    ...typography.body,
    color: colors.primary,
  },
  emailArrow: {
    fontSize: 20,
    lineHeight: 24,
    color: colors.primary,
  },
  missingContact: {
    ...typography.caption,
    color: colors.danger,
  },
  pressed: {
    opacity: 0.68,
  },
});
