import { t, translatePair } from '@/i18n';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, AppState, StyleSheet, Text, View } from 'react-native';
import { AppScreen } from '@/components/AppScreen';
import { AppButton } from '@/components/AppButton';
import { BackButton } from '@/components/BackButton';
import { QuestionCard } from '@/components/QuestionCard';
import { useApp } from '@/context/AppContext';
import { useDialog } from '@/context/DialogContext';
import { useLocale } from '@/context/LocaleContext';
import { DailyQuestion, loadDailyQuestionDetail } from '@/services/dailyQuestions';
import { colors, createThemedStyles, spacing, typography } from '@/theme/tokens';

export default function QuestionDetailScreen() {
  const { language } = useLocale();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { user, couple } = useApp();
  const { showDialog } = useDialog();
  const [question, setQuestion] = useState<DailyQuestion | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const generation = useRef(0);
  const load = useCallback(async () => {
    const request = generation.current;
    try {
      if (!id || !couple?.id) throw new Error(translatePair("Не указан вопрос", "No question selected"));
      const result = await loadDailyQuestionDetail(couple.id, id);
      if (request !== generation.current) return;
      setQuestion(result); setError(result ? '' : translatePair("Вопрос недоступен.", "Question unavailable."));
    } catch { if (request === generation.current) setError(t("Не удалось загрузить вопрос. Попробуйте ещё раз.")); }
    finally { if (request === generation.current) setLoading(false); }
  }, [id, user?.id, couple?.id, language]);
  useFocusEffect(useCallback(() => {
    generation.current++; setQuestion(null); setLoading(true); setError('');
    void load();
    const timer = setInterval(() => { if (AppState.currentState === 'active') void load(); }, 20000);
    const listener = AppState.addEventListener('change', state => { if (state === 'active') void load(); });
    return () => { generation.current++; clearInterval(timer); listener.remove(); };
  }, [load]));
  const perform = async (action: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    try { await action(); await load(); }
    catch (cause) { showDialog({ title: translatePair("Не удалось сохранить", "Could not save"), message: cause instanceof Error ? cause.message : translatePair("Попробуйте ещё раз.", "Please try again.") }); }
    finally { setBusy(false); }
  };
  return <AppScreen contentContainerStyle={styles.screen}>
    <View style={styles.header}>
      <BackButton accessibilityLabel={t("Назад к вопросам")}
        onPress={() => router.canGoBack() ? router.back() : router.replace('/daily-question')} />
      <Text style={styles.title}>{translatePair("Вопрос и ответы", "Question and answers")}</Text>
    </View>
    {loading && <ActivityIndicator color={colors.primary} />}
    {!!error && <><Text style={styles.copy}>{error}</Text><AppButton label={t("Повторить")} variant="secondary" onPress={() => void load()} /></>}
    {question && <QuestionCard key={`${user?.id}:${question.id}`} question={question} userId={user?.id ?? ''} busy={busy} perform={perform} />}
  </AppScreen>;
}
const styles = createThemedStyles({
  screen: { gap: spacing.lg }, header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { ...typography.sectionTitle, color: colors.text }, copy: { ...typography.body, color: colors.muted },
});
