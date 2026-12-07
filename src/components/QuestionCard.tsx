import { answerButtonLabel } from '@/i18n/questionCopy';
import { t, translatePair } from '@/i18n';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppInput } from '@/components/AppInput';
import { AppButton } from '@/components/AppButton';
import { DailyQuestion, questionRequest, questionText } from '@/services/dailyQuestions';
import { useLocale } from '@/context/LocaleContext';
import { colors, createThemedStyles, radii, spacing, typography } from '@/theme/tokens';

export function QuestionCard({ question, userId, busy, perform }: {
  question: DailyQuestion; userId: string; busy: boolean; perform: (action: () => Promise<unknown>) => Promise<void>;
}) {
  const { language } = useLocale();
  const own = question.answers.find(item => item.user_id === userId);
  const [answer, setAnswer] = useState(own?.body ?? '');
  const [savedAnswer, setSavedAnswer] = useState<string | null>(own?.body ?? null);
  useEffect(() => { if (own) setSavedAnswer(own.body); }, [own?.body]);
  const unchanged = savedAnswer !== null && answer === savedAnswer;
  return <View style={styles.card}>
    <Text style={styles.copy}>{question.day}{question.intimate ? translatePair(" · Личный вопрос", " · Intimate question") : ''}</Text>
    <Text style={styles.heading}>{questionText(question, language)}</Text>
    {question.cancelled || question.skipped ? <Text style={styles.copy}>{question.cancelled ? t("Согласие на личные вопросы отозвано. Новые вопросы будут обычными.") : t("Вопрос пропущен для пары. Ответы не раскрываются.")}</Text>
      : question.revealed ? question.answers.map(item => <View key={item.user_id} style={styles.answer}><Text style={styles.title}>{item.name}</Text><Text selectable style={styles.copy}>{item.body}</Text></View>)
        : <>
          {own && <Text style={styles.copy}>{t("Твой ответ сохранён. Ждём ответ партнёра. До раскрытия его можно изменить.")}</Text>}
          <AppInput label={t("Твой ответ")} placeholder={translatePair("Поделись тем, что чувствуешь", "Share how you feel")} value={answer} onChangeText={setAnswer} multiline maxLength={4000} editable={!busy} />
          <AppButton label={answerButtonLabel(unchanged, savedAnswer)}
            disabled={!answer.trim() || busy || unchanged} loading={busy}
            onPress={() => void perform(async () => {
              const value = answer.trim();
              await questionRequest('answer_daily_question', { p_id: question.id, p_body: value });
              setSavedAnswer(value);
              setAnswer(value);
            })} />
        </>}
  </View>;
}
const styles = createThemedStyles({
  heading: { ...typography.sectionTitle, color: colors.text }, title: { ...typography.cardTitle, color: colors.text },
  copy: { ...typography.body, color: colors.muted },
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: spacing.xl, gap: spacing.md },
  answer: { backgroundColor: colors.softAccent, borderRadius: radii.md, padding: spacing.lg, gap: spacing.sm },
});
