import { questionSettingsDescription, questionScheduleLabel, missingQuestionMessage, historyToggleLabel, historyAnswerStatus } from '@/i18n/questionCopy';
import { t, translatePair } from '@/i18n';
import { AppIcon } from '@/components/AppIcon';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Animated, AppState, Easing, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { AppScreen } from '@/components/AppScreen';
import { AppButton } from '@/components/AppButton';
import { BackButton } from '@/components/BackButton';
import { InvitePartnerCallout } from '@/components/InvitePartnerCallout';
import { QuestionCard } from '@/components/QuestionCard';
import { AppTimePicker } from '@/components/AppTimePicker';
import { IntimateQuestionSettings } from '@/components/IntimateQuestionSettings';
import { useApp } from '@/context/AppContext';
import { useDialog } from '@/context/DialogContext';
import { useLocale } from '@/context/LocaleContext';
import { DailyQuestion, DailyQuestionState, loadDailyQuestions, loadQuestionHistory, questionRequest, questionText } from '@/services/dailyQuestions';
import { colors, createThemedStyles, radii, spacing, typography } from '@/theme/tokens';

export default function DailyQuestionScreen() {
  const { language } = useLocale();
  const { user, couple } = useApp();
  const { showDialog } = useDialog();
  const params = useLocalSearchParams<{ id?: string }>();
  const [state, setState] = useState<DailyQuestionState | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [timeVisible, setTimeVisible] = useState(false);
  const [older, setOlder] = useState<DailyQuestion[]>([]);
  const [more, setMore] = useState(false);
  const [historyBusy, setHistoryBusy] = useState(false);
  const historyLock = useRef(false);
  const cursors = useRef<string[]>([]);
  const [selected, setSelected] = useState<string | null>(params.id ?? null);
  useEffect(() => { setSelected(params.id ?? null); }, [params.id]);
  const scope = useRef(0);
  const loadedWorkspace = useRef('');
  const introShown = useRef(false);
  const refresh = useCallback(async () => {
    if (!couple?.id) throw new Error(t("Пара не найдена"));
    const request = scope.current;
    const requestedCursors = [...cursors.current];
    const next = await loadDailyQuestions(couple.id);
    if (request === scope.current) {
      setState(next); setError('');
      if (!requestedCursors.length) setMore(next.has_more);
    }
    if (requestedCursors.length) {
      const pages = await Promise.all(requestedCursors.map((before) =>
        loadQuestionHistory(couple.id, before)));
      if (request === scope.current && cursors.current.length === requestedCursors.length) {
        setOlder(pages.flatMap(page => page.questions));
        setMore(pages[pages.length - 1].has_more);
      }
    }
    return next;
  }, [couple?.id]);
  const perform = async (action: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    try { await action(); await refresh(); }
    catch (cause) { showDialog({ title: translatePair("Не удалось сохранить", "Could not save"), message: cause instanceof Error ? cause.message : translatePair("Попробуйте ещё раз.", "Please try again.") }); }
    finally { setBusy(false); }
  };
  useFocusEffect(useCallback(() => {
    scope.current++; introShown.current = false;
    const workspace = `${user?.id}:${couple?.id}`;
    if (loadedWorkspace.current !== workspace) {
      loadedWorkspace.current = workspace;
      setState(null); cursors.current = []; setOlder([]); setMore(false);
    }
    setError('');
    const current = scope.current;
    const load = () => { void refresh().then(next => {
      if (current !== scope.current || next.preferences.introduced || introShown.current) return;
      introShown.current = true;
      showDialog({ title: t("Один вопрос — два взгляда"), dismissible: false,
        message: translatePair("Каждый день — общий вопрос об отношениях. Ответы откроются, когда ответите оба. Время уведомления одно для пары. Можно поставить раздел на паузу. Личные вопросы каждый включает для себя отдельно; они доступны только по согласию обоих совершеннолетних партнёров.", "Every day, you both get the same relationship question. Your answers appear after you both reply. You share a notification time and can pause questions. Each of you enables intimate questions separately; they require consent from both adult partners."),
        actions: [{ label: t("Начать"), onPress: async () => {
          try { await questionRequest('set_question_preferences', { p_patch: { introduced: true, enabled: true } }); await refresh(); }
          catch { introShown.current = false; setError(translatePair("Не удалось включить вопросы. Попробуйте снова.", "Could not enable questions. Please try again.")); }
        } }, { label: translatePair("Пока не включать", "Not now"), variant: 'ghost', onPress: async () => {
          try { await questionRequest('set_question_preferences', { p_patch: { introduced: true } }); await refresh(); }
          catch { introShown.current = false; setError(translatePair("Не удалось сохранить настройку.", "Could not save this setting.")); }
        } }],
      });
    }).catch(() => { if (current === scope.current) setError(translatePair("Не удалось загрузить вопросы. Проверьте подключение и применение миграции.", "Could not load questions. Check your connection.")); }); };
    load();
    const timer = setInterval(() => { if (AppState.currentState === 'active') load(); }, 20000);
    const foreground = AppState.addEventListener('change', value => { if (value === 'active') load(); });
    return () => { scope.current++; clearInterval(timer); foreground.remove(); };
  }, [couple?.id, user?.id, refresh, showDialog, language]));
  const history = [...new Map([...older, ...(state?.questions ?? [])].map(item => [item.id, item])).values()].sort((a,b) => b.day.localeCompare(a.day));
  const loadMore = async () => {
    const before = history[history.length - 1]?.day;
    if (!before || historyLock.current) return;
    historyLock.current = true; setHistoryBusy(true);
    const request = scope.current;
    try {
      if (!couple?.id) return;
      const page = await loadQuestionHistory(couple.id, before);
      if (request !== scope.current) return;
      cursors.current.push(before);
      setOlder(current => [...current, ...page.questions]); setMore(page.has_more);
    } catch { showDialog({ title: translatePair("Не удалось загрузить историю", "Could not load history"), message: t("Нажмите «Ещё», чтобы повторить.") }); }
    finally { historyLock.current = false; setHistoryBusy(false); }
  };
  const question = selected ? history.find(item => item.id === selected)
    : state?.questions.find(item => item.day === state.today);
  return <AppScreen contentContainerStyle={styles.screen}>
    <View style={styles.row}>
      <BackButton onPress={() => router.canGoBack() ? router.back() : router.replace('/more')} />
      <Text style={styles.heading}>{t("Вопрос дня")}</Text>
    </View>
    {error ? <View style={styles.card}><Text style={styles.copy}>{error}</Text><AppButton label={t("Повторить")} onPress={() => void perform(refresh)} /></View> : null}
    {!state && !error && <ActivityIndicator color={colors.primary} />}
    {!couple?.partnerName && (
      <InvitePartnerCallout
        description={translatePair("Пригласите партнёра, чтобы отвечать на общие вопросы вместе.", "Invite your partner to answer questions together.")}
        onPress={() => router.push('/pair')}
      />
    )}
    {state && <>
      <View style={styles.card}>
        <View style={styles.row}><Text style={styles.flexTitle}>{translatePair("Ежедневные вопросы", "Daily questions")}</Text><Switch accessibilityLabel={translatePair("Ежедневные вопросы", "Daily questions")} disabled={busy}
          value={state.preferences.enabled} trackColor={{ false: colors.border, true: colors.soft }}
          thumbColor={state.preferences.enabled ? colors.primary : colors.white} ios_backgroundColor={colors.border}
          onValueChange={enabled => void perform(() => questionRequest('set_question_preferences', { p_patch: { enabled } }))} /></View>
        <Text style={styles.copy}>{questionSettingsDescription(state)}</Text>
        <AppButton label={questionScheduleLabel(state)} variant="secondary" disabled={busy} onPress={() => setTimeVisible(true)} />
      </View>
      {question ? <QuestionCard key={`${couple?.id}:${question.id}`} question={question} userId={user?.id ?? ''} busy={busy} perform={perform} />
        : <View style={styles.card}><Text style={styles.copy}>{missingQuestionMessage(state, selected)}</Text></View>}
      {selected && <AppButton label={translatePair("К вопросу на сегодня", "Today's question")} variant="ghost" onPress={() => setSelected(null)} />}
      <IntimateQuestionSettings state={state} onRefresh={refresh} />
      <QuestionHistory questions={history} onSelect={id => router.push({ pathname: '/question-detail', params: { id } })} hasMore={more} loading={historyBusy} onMore={() => void loadMore()} />
      <AppTimePicker visible={timeVisible} value={state.time} onClose={() => setTimeVisible(false)}
        onSelect={time => void perform(() => questionRequest('set_question_schedule', { p_time: time, p_timezone: state.timezone }))} />
    </>}
  </AppScreen>;
}

function QuestionHistory({ questions, onSelect, hasMore, loading, onMore }: {
  questions: DailyQuestion[]; onSelect: (id: string) => void; hasMore: boolean; loading: boolean; onMore: () => void;
}) {
  const { language } = useLocale();
  const [expanded, setExpanded] = useState(false);
  const [height, setHeight] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (active) setReduceMotion(value); }).catch(() => undefined);
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => { active = false; listener.remove(); };
  }, []);
  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: expanded ? 1 : 0, duration: reduceMotion ? 0 : 280,
      easing: Easing.inOut(Easing.cubic), useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [expanded, progress, reduceMotion]);
  return <View>
    <Pressable accessibilityRole="button" accessibilityLabel={historyToggleLabel(expanded)}
      accessibilityState={{ expanded }} onPress={() => setExpanded(value => !value)}
      style={({ pressed }) => [styles.historyToggle, pressed && { opacity: 0.7 }]}>
      <Text style={styles.flexTitle}>{t("История")}</Text>
      <Animated.View style={{ transform: [{ rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}>
        <AppIcon name="chevron-down" size={22} color={colors.primary} />
      </Animated.View>
    </Pressable>
    <Animated.View pointerEvents={expanded ? 'auto' : 'none'} accessibilityElementsHidden={!expanded}
      importantForAccessibility={expanded ? 'auto' : 'no-hide-descendants'}
      style={{ overflow: 'hidden', height: progress.interpolate({ inputRange: [0, 1], outputRange: [0, height] }) }}>
      <Animated.View onLayout={event => setHeight(event.nativeEvent.layout.height)}
        style={[styles.historyContent, { opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] }) }],
        }]}>
        {!questions.length && <Text style={styles.copy}>{t("Здесь появятся ваши вопросы.")}</Text>}
        {questions.map(item => <Pressable key={item.id} style={styles.card} onPress={() => onSelect(item.id)} accessibilityRole="button">
          <Text style={styles.copy}>{item.day} · {historyAnswerStatus(item)}</Text>
          <Text style={styles.title}>{questionText(item, language)}</Text>
        </Pressable>)}
        {hasMore && <AppButton label={t("Ещё")} variant="secondary" loading={loading} disabled={loading} onPress={onMore} />}
      </Animated.View>
    </Animated.View>
  </View>;
}

const styles = createThemedStyles({
  historyToggle: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: spacing.lg, borderRadius: radii.md, backgroundColor: colors.surface },
  historyContent: { position: 'absolute', top: 0, left: 0, right: 0, paddingTop: spacing.md, gap: spacing.lg },
  screen: { gap: spacing.lg }, row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  heading: { ...typography.sectionTitle, color: colors.text }, title: { ...typography.cardTitle, color: colors.text },
  flexTitle: { ...typography.cardTitle, color: colors.text, flex: 1 }, copy: { ...typography.body, color: colors.muted },
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: spacing.xl, gap: spacing.md },
  answer: { backgroundColor: colors.softAccent, borderRadius: radii.md, padding: spacing.lg, gap: spacing.sm },
});
